// Page side of driver B: a LabRuntime that forwards to the QEMU runtime of the Electron main process, and the
// router that picks a driver per lab.
import type { ExecResult, Frame, LabRuntime, LabSpec } from '@shared/lab/runtime';

interface LabBridge {
  invoke(action: string, ...args: unknown[]): Promise<unknown>;
  on(event: string, listener: (payload: never) => void): () => void;
}
const bridge = (): LabBridge | undefined => (globalThis as { systemlabDesktop?: { lab?: LabBridge } }).systemlabDesktop?.lab;

const SCROLLBACK_CHUNKS = 4000;

interface Remote {
  consoles: Map<string, { backlog: Uint8Array[]; listeners: Set<(data: Uint8Array) => void> }>;
  frames: Set<(frame: Frame) => void>;
  unsubscribe: (() => void)[];
}

/** Errors crossing IPC carry Electron's prefix in front of the message. */
async function call<T>(action: string, ...args: unknown[]): Promise<T> {
  const desktop = bridge();
  if (!desktop) throw new Error('This lab needs the SystemLab desktop app. / Este laboratório precisa do app SystemLab.');
  try {
    return await desktop.invoke(action, ...args) as T;
  } catch (error) {
    throw new Error(String(error instanceof Error ? error.message : error).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''));
  }
}

function createRemoteRuntime(): LabRuntime {
  const environments = new Map<string, Remote>();
  const remote = (id: string) => {
    const found = environments.get(id);
    if (!found) throw new Error(`Unknown environment: ${id}`);
    return found;
  };

  return {
    capabilities: () => ({ driver: 'qemu', snapshots: false, maxNodes: 4, maxRamMb: 6144 }),

    async create(spec, onProgress) {
      const state: Remote = { consoles: new Map(), frames: new Set(), unsubscribe: [] };
      for (const node of spec.nodes) state.consoles.set(node.name, { backlog: [], listeners: new Set() });
      const desktop = bridge();
      // Subscribed before creating: machines print while they boot.
      if (desktop) {
        state.unsubscribe.push(
          desktop.on('progress', (step: Parameters<NonNullable<typeof onProgress>>[0]) => onProgress?.(step)),
          desktop.on('data', ({ node, data }: { node: string; data: Uint8Array }) => {
            const console = state.consoles.get(node);
            if (!console) return;
            console.backlog.push(data);
            if (console.backlog.length > SCROLLBACK_CHUNKS) console.backlog.shift();
            for (const listener of console.listeners) listener(data);
          }),
          desktop.on('frame', ({ frame }: { frame: Frame }) => { for (const listener of state.frames) listener(frame); }),
        );
      }
      try {
        const { id } = await call<{ id: string }>('create', spec);
        environments.set(id, state);
        return id;
      } catch (error) {
        state.unsubscribe.forEach((off) => off());
        throw error;
      }
    },

    exec: (id, node, command, options) => call<ExecResult>('exec', id, node, command, options?.timeoutMs),

    attachTerminal(id, node) {
      const console = remote(id).consoles.get(node);
      if (!console) throw new Error(`Unknown machine: ${node}`);
      return {
        write: (data) => { void call('write', id, node, data).catch(() => undefined); },
        onData: (listener) => {
          for (const chunk of console.backlog) listener(chunk);
          console.listeners.add(listener);
          return () => console.listeners.delete(listener);
        },
      };
    },

    snapshot: (id, name) => call<void>('snapshot', id, name),
    restore: (id, name) => call<void>('restore', id, name),
    onFrame(id, listener) {
      const frames = remote(id).frames;
      frames.add(listener);
      return () => frames.delete(listener);
    },
    stats: (id, node) => call('stats', id, node),

    async destroy(id) {
      const state = environments.get(id);
      if (!state) return;
      environments.delete(id);
      state.unsubscribe.forEach((off) => off());
      await call('destroy', id);
    },
  };
}

/** Sends each lab to the driver it asks for; later calls follow the environment they belong to. */
export function withQemu(builtIn: LabRuntime): LabRuntime {
  const qemu = createRemoteRuntime();
  const owned = new Set<string>();
  const of = (id: string) => (owned.has(id) ? qemu : builtIn);
  return {
    capabilities: () => builtIn.capabilities(),
    async create(spec: LabSpec, onProgress) {
      if (spec.driver !== 'qemu') return builtIn.create(spec, onProgress);
      const id = await qemu.create(spec, onProgress);
      owned.add(id);
      return id;
    },
    exec: (id, ...rest) => of(id).exec(id, ...rest),
    attachTerminal: (id, node) => of(id).attachTerminal(id, node),
    snapshot: (id, name) => of(id).snapshot(id, name),
    restore: (id, name) => of(id).restore(id, name),
    onFrame: (id, listener) => of(id).onFrame(id, listener),
    stats: (id, node) => of(id).stats(id, node),
    async destroy(id) {
      await of(id).destroy(id);
      owned.delete(id);
    },
  };
}
