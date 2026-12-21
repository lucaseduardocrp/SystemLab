import type { Machine, MachineFactory } from './machine';
import type { FromWorker, ToWorker } from './workerProtocol';

export const createWorkerMachine: MachineFactory = (config) => {
  const worker = new Worker(new URL('./machine.worker.ts', import.meta.url), { type: 'module' });
  const post = (message: ToWorker) => worker.postMessage(message);
  let serial: Parameters<Machine['onSerial']>[0] = () => {};
  let frames: Parameters<Machine['onFrame']>[0] = () => {};
  const calls = new Map<number, { resolve(value?: ArrayBuffer): void; reject(error: Error): void }>();
  let next = 0;
  let dead: Error | null = null;

  const fail = (reason: string) => {
    dead = new Error(reason);
    for (const call of calls.values()) call.reject(dead);
    calls.clear();
  };
  worker.onerror = (event) => fail(event.message || 'The machine stopped unexpectedly.');
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'serial') serial(data.port, data.data);
    else if (data.type === 'frame') frames(data.frame);
    else if (data.type === 'crash') fail(data.error);
    else {
      const call = calls.get(data.id);
      calls.delete(data.id);
      if (data.error) call?.reject(new Error(data.error));
      else call?.resolve(data.value);
    }
  };
  const call = (method: 'pause' | 'resume' | 'save' | 'destroy' | 'restore', state?: ArrayBuffer) =>
    new Promise<ArrayBuffer | undefined>((resolve, reject) => {
      if (dead) return reject(dead);
      const id = ++next;
      calls.set(id, { resolve, reject });
      if (method === 'restore') post({ type: 'call', id, method, state: state! });
      else post({ type: 'call', id, method });
    });

  post({ type: 'boot', config });
  return {
    write: (port, data) => post({ type: 'write', port, data }),
    onSerial: (listener) => { serial = listener; },
    onFrame: (listener) => { frames = listener; },
    receive: (frame) => post({ type: 'receive', frame }),
    pause: async () => { await call('pause'); },
    resume: async () => { await call('resume'); },
    save: async () => (await call('save'))!,
    restore: async (state) => { await call('restore', state); },
    destroy: async () => {
      // A hung emulator must not keep the environment alive: the thread is killed either way.
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([call('destroy').catch(() => {}), new Promise((resolve) => { timer = setTimeout(resolve, 3000); })]);
      clearTimeout(timer);
      worker.terminate();
      fail('The machine was destroyed.');
    },
  };
};
