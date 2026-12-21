// One emulated computer. This implementation runs v86 on the current thread (Node tests and, inside
// machine.worker.ts, a Web Worker); workerMachine.ts is the proxy the app uses.
import { V86 } from 'v86';

export interface LabAssets {
  /** URL (browser) or file path (Node) of v86.wasm. */
  wasm: string;
  bios: ArrayBuffer;
  vgaBios: ArrayBuffer;
  kernel: ArrayBuffer;
  initrd: ArrayBuffer;
}
export interface MachineConfig { name: string; ramMb: number; assets: LabAssets }

export interface Machine {
  /** Port 0 is the student's console, port 1 the platform agent. */
  write(port: 0 | 1, data: Uint8Array): void;
  onSerial(listener: (port: 0 | 1, data: Uint8Array) => void): void;
  onFrame(listener: (frame: Uint8Array) => void): void;
  receive(frame: Uint8Array): void;
  pause(): Promise<void>;
  resume(): Promise<void>;
  save(): Promise<ArrayBuffer>;
  restore(state: ArrayBuffer): Promise<void>;
  destroy(): Promise<void>;
}
export type MachineFactory = (config: MachineConfig) => Machine;

export function createDirectMachine({ name, ramMb, assets }: MachineConfig): Machine {
  const emulator = new V86({
    wasm_path: assets.wasm,
    memory_size: ramMb * 1024 * 1024,
    vga_memory_size: 2 * 1024 * 1024,
    bios: { buffer: assets.bios.slice(0) },
    vga_bios: { buffer: assets.vgaBios.slice(0) },
    bzimage: { buffer: assets.kernel.slice(0) },
    initrd: { buffer: assets.initrd.slice(0) },
    cmdline: `console=ttyS0 quiet lab.host=${name} tsc=reliable mitigations=off random.trust_cpu=on`,
    autostart: true,
    uart1: true,
    net_device: { type: 'ne2k' },
    disable_keyboard: true,
    disable_mouse: true,
  });
  let serial: (port: 0 | 1, data: Uint8Array) => void = () => {};
  let frames: (frame: Uint8Array) => void = () => {};
  // Bytes arrive one per event; they are delivered in batches so a worker does not post each one.
  const pending: number[][] = [[], []];
  let scheduled = false;
  const flush = () => {
    scheduled = false;
    for (const port of [0, 1] as const) {
      if (pending[port].length) serial(port, Uint8Array.from(pending[port].splice(0)));
    }
  };
  for (const port of [0, 1] as const) {
    emulator.add_listener(`serial${port}-output-byte`, (byte: number) => {
      pending[port].push(byte);
      if (!scheduled) {
        scheduled = true;
        setTimeout(flush, 8);
      }
    });
  }
  emulator.add_listener('net0-send', (frame: Uint8Array) => frames(frame.slice()));

  // The network bus is how frames enter a machine; the published types leave it out.
  const { bus } = emulator as unknown as { bus: { send(event: string, data: Uint8Array): void } };
  let destroyed = false;
  const loaded = new Promise<void>((resolve) => emulator.add_listener('emulator-loaded', () => resolve()));
  return {
    write: (port, data) => { if (!destroyed) emulator.serial_send_bytes(port, data); },
    onSerial: (listener) => { serial = listener; },
    onFrame: (listener) => { frames = listener; },
    receive: (frame) => { if (!destroyed) bus.send('net0-receive', frame); },
    pause: async () => { await loaded; await emulator.stop(); },
    resume: async () => { await loaded; await emulator.run(); },
    save: async () => { await loaded; return emulator.save_state(); },
    restore: async (state) => { await loaded; await emulator.restore_state(state.slice(0)); },
    destroy: async () => {
      if (destroyed) return;
      destroyed = true;
      serial = frames = () => {};
      // Destroying before the machine finished loading would leave its main loop running.
      await loaded;
      await emulator.destroy();
    },
  };
}
