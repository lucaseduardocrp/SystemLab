// Driver A of LabRuntime: every node is a v86 machine on this computer, wired by a VirtualSwitch.
import type { ExecResult, LabRuntime, LabSpec, TerminalSession } from '@shared/lab/runtime';
import type { LabNode } from '@shared/lab/types';
import type { LabAssets, Machine, MachineFactory } from './machine';
import { VirtualSwitch, vlanOf } from './switch';

const MAX_NODES = 4;
const MAX_RAM_MB = 1024;
const BOOT_TIMEOUT_MS = 180_000;
const SETUP_TIMEOUT_MS = 90_000;
const EXEC_TIMEOUT_MS = 30_000;
const SCROLLBACK = 64 * 1024;

const encoder = new TextEncoder();
const toBase64 = (text: string) => {
  let binary = '';
  for (const byte of encoder.encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const fromBase64 = (text: string) => new TextDecoder().decode(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)));

/** Host side of one machine: the console, the agent protocol and a queue so commands never overlap. */
class Node {
  private console: Uint8Array[] = [];
  private consoleSize = 0;
  private consoleListeners = new Set<(data: Uint8Array) => void>();
  private agent = '';
  private waiting = new Map<string, (line: string[]) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private requests = 0;
  private abort!: (error: Error) => void;
  private aborted = new Promise<never>((_, reject) => { this.abort = reject; });
  readonly ready: Promise<void>;
  readonly spec: LabNode;
  readonly machine: Machine;

  constructor(spec: LabNode, machine: Machine) {
    this.spec = spec;
    this.machine = machine;
    this.aborted.catch(() => {});
    let booted!: () => void;
    this.ready = new Promise((resolve) => { booted = resolve; });
    const decoder = new TextDecoder();
    machine.onSerial((port, data) => {
      if (port === 0) {
        this.console.push(data);
        this.consoleSize += data.length;
        while (this.consoleSize > SCROLLBACK && this.console.length > 1) this.consoleSize -= this.console.shift()!.length;
        for (const listener of this.consoleListeners) listener(data);
        return;
      }
      this.agent += decoder.decode(data, { stream: true });
      let end: number;
      while ((end = this.agent.indexOf('\n')) >= 0) {
        const line = this.agent.slice(0, end).trim();
        this.agent = this.agent.slice(end + 1);
        const at = line.indexOf('@@');
        if (at < 0) continue;
        const [id, ...rest] = line.slice(at + 2).split(' ');
        if (id === 'ready') booted();
        else this.waiting.get(id)?.(rest);
      }
    });
  }

  terminal(): TerminalSession {
    return {
      write: (data) => this.machine.write(0, encoder.encode(data)),
      onData: (listener) => {
        for (const chunk of this.console) listener(chunk);
        this.consoleListeners.add(listener);
        return () => this.consoleListeners.delete(listener);
      },
    };
  }

  /** Runs `task` after everything already queued on this machine. */
  exclusive<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(() => Promise.race([task(), this.aborted]));
    this.queue = result.catch(() => {});
    return Promise.race([result, this.aborted]);
  }

  exec(command: string, timeoutMs = EXEC_TIMEOUT_MS): Promise<ExecResult> {
    return this.exclusive(async () => {
      const id = String(++this.requests);
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await new Promise<ExecResult>((resolve, reject) => {
          this.waiting.set(id, ([code, output = '']) => resolve({ exitCode: Number(code), output: fromBase64(output) }));
          // The guest enforces the limit; the margin only covers a machine that stopped answering.
          timer = setTimeout(() => reject(new Error(`Command timed out on ${this.spec.name}.`)), timeoutMs + 5000);
          this.machine.write(1, encoder.encode(`${id} ${Math.max(1, Math.ceil(timeoutMs / 1000))} ${toBase64(command)}\n`));
        });
      } finally {
        clearTimeout(timer);
        this.waiting.delete(id);
      }
    });
  }

  async destroy(): Promise<void> {
    this.abort(new Error('The environment was destroyed.'));
    this.consoleListeners.clear();
    this.console = [];
    await this.machine.destroy();
  }
}

interface Environment {
  nodes: Map<string, Node>;
  network: VirtualSwitch;
  snapshots: Map<string, Map<string, ArrayBuffer>>;
}

/** Another driver with the same Machine interface (QEMU) overrides these. */
export interface RuntimeLimits {
  driver: 'wasm' | 'qemu';
  maxNodes: number;
  maxRamMb: number;
  bootTimeoutMs: number;
  setupTimeoutMs: number;
  snapshots: boolean;
}
const WASM_LIMITS: RuntimeLimits = { driver: 'wasm', maxNodes: MAX_NODES, maxRamMb: MAX_RAM_MB, bootTimeoutMs: BOOT_TIMEOUT_MS, setupTimeoutMs: SETUP_TIMEOUT_MS, snapshots: true };

function validate(spec: LabSpec, { maxNodes, maxRamMb }: RuntimeLimits): void {
  const names = new Set(spec.nodes.map((node) => node.name));
  const networks = new Set(spec.networks.map((network) => network.id));
  if (!spec.nodes.length || spec.nodes.length > maxNodes) throw new Error(`A lab needs between 1 and ${maxNodes} machines.`);
  if (names.size !== spec.nodes.length) throw new Error('Machine names must be unique.');
  if (spec.nodes.reduce((total, node) => total + node.ramMb, 0) > maxRamMb) throw new Error(`The machines need more than ${maxRamMb} MB of memory.`);
  for (const node of spec.nodes) {
    // The name goes into the kernel command line.
    if (!/^[a-z0-9][a-z0-9-]{0,30}$/i.test(node.name)) throw new Error(`Invalid machine name: ${node.name}`);
    for (const { network, address } of node.interfaces) {
      if (!networks.has(network)) throw new Error(`${node.name} uses the unknown network ${network}.`);
      if (address && !/^[0-9a-f.:]+\/\d{1,3}$/i.test(address)) throw new Error(`Invalid address on ${node.name}: ${address}`);
    }
  }
}

/** Creates the interfaces (VLANs named eth0, eth1… when there is more than one) and applies the addresses. */
function interfaceCommands(node: LabNode): string {
  const commands: string[] = [];
  if (node.interfaces.length > 1) {
    commands.push('modprobe 8021q', 'ip link set eth0 down', 'ip link set eth0 name trunk', 'ip link set trunk up');
    node.interfaces.forEach((_, i) => commands.push(`ip link add link trunk name eth${i} type vlan id ${vlanOf(i)}`));
  }
  node.interfaces.forEach(({ address }, i) => {
    if (address) commands.push(`ip addr add ${address} dev eth${i}`, `ip link set eth${i} up`);
  });
  return commands.join(' && ');
}

export function createRuntime(loadAssets: () => Promise<LabAssets>, createMachine: MachineFactory, limits: RuntimeLimits = WASM_LIMITS): LabRuntime {
  const environments = new Map<string, Environment>();

  const environment = (id: string) => {
    const found = environments.get(id);
    if (!found) throw new Error(`Unknown environment: ${id}`);
    return found;
  };
  const node = (id: string, name: string) => {
    const found = environment(id).nodes.get(name);
    if (!found) throw new Error(`Unknown machine: ${name}`);
    return found;
  };
  const destroy = async (id: string) => {
    const env = environments.get(id);
    if (!env) return;
    environments.delete(id);
    env.network.close();
    env.snapshots.clear();
    await Promise.allSettled([...env.nodes.values()].map((item) => item.destroy()));
  };
  const run = async (target: Node, command: string, what: string) => {
    const result = await target.exec(command, limits.setupTimeoutMs);
    if (result.exitCode !== 0) throw new Error(`${what} failed on ${target.spec.name} (exit ${result.exitCode}): ${result.output.trim().slice(-500)}`);
  };
  /** Takes the queue of every machine and pauses them all while `task` runs, so their states are consistent. */
  const frozen = async (env: Environment, task: (name: string, item: Node) => Promise<void>) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const held = [...env.nodes].map(([name, item]) => {
      let entered!: () => void;
      const inside = new Promise<void>((resolve) => { entered = resolve; });
      const done = item.exclusive(async () => { entered(); await gate; await task(name, item); });
      done.catch(() => {});
      return { inside: Promise.race([inside, done]), done, item };
    });
    try {
      await Promise.all(held.map(({ inside }) => inside));
      await Promise.all(held.map(({ item }) => item.machine.pause()));
      release();
      await Promise.all(held.map(({ done }) => done));
    } finally {
      release();
      await Promise.allSettled(held.map(({ item }) => item.machine.resume()));
    }
  };
  const snapshot = async (env: Environment, name: string) => {
    const states = new Map<string, ArrayBuffer>();
    await frozen(env, async (nodeName, item) => { states.set(nodeName, await item.machine.save()); });
    env.snapshots.set(name, states);
  };

  return {
    capabilities: () => ({ driver: limits.driver, snapshots: limits.snapshots, maxNodes: limits.maxNodes, maxRamMb: limits.maxRamMb }),

    async create(spec, onProgress) {
      validate(spec, limits);
      const assets = await loadAssets();
      const id = `env-${crypto.randomUUID()}`;
      const env: Environment = { nodes: new Map(), network: new VirtualSwitch(), snapshots: new Map() };
      environments.set(id, env);
      try {
        for (const item of spec.nodes) {
          onProgress?.({ node: item.name, phase: 'boot' });
          const machine = createMachine({ name: item.name, ramMb: item.ramMb, assets });
          env.nodes.set(item.name, new Node(item, machine));
          env.network.attach({ node: item.name, networks: item.interfaces.map((i) => i.network), send: (frame) => machine.receive(frame) });
          machine.onFrame((frame) => env.network.receive(item.name, frame));
        }
        // Every machine is wired before any setup runs, so a setup script may reach its neighbours.
        await Promise.all([...env.nodes.values()].map(async (item) => {
          let timer: ReturnType<typeof setTimeout> | undefined;
          const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`${item.spec.name} did not boot in time.`)), limits.bootTimeoutMs); });
          try {
            await item.exclusive(() => Promise.race([item.ready, late]));
          } finally {
            clearTimeout(timer);
          }
          const commands = interfaceCommands(item.spec);
          if (commands) await run(item, commands, 'Network configuration');
        }));
        for (const item of env.nodes.values()) {
          onProgress?.({ node: item.spec.name, phase: 'setup' });
          for (const command of item.spec.setup) await run(item, command, 'Setup');
          onProgress?.({ node: item.spec.name, phase: 'ready' });
        }
        if (limits.snapshots) await snapshot(env, 'baseline');
        if (!environments.has(id)) throw new Error('The environment was destroyed.');
        return id;
      } catch (error) {
        await destroy(id);
        throw error;
      }
    },

    async exec(id, name, command, options) {
      return node(id, name).exec(command, options?.timeoutMs);
    },

    attachTerminal: (id, name) => node(id, name).terminal(),

    async snapshot(id, name) {
      if (!limits.snapshots) throw new Error('Snapshots are not available with this accelerator.');
      await snapshot(environment(id), name);
    },

    async restore(id, name) {
      const env = environment(id);
      const states = env.snapshots.get(name);
      if (!states) throw new Error(`Unknown snapshot: ${name}`);
      await frozen(env, async (nodeName, item) => { await item.machine.restore(states.get(nodeName)!); });
      env.network.flush();
    },

    onFrame: (id, listener) => environment(id).network.onFrame(listener),

    async stats(id, name) {
      const target = node(id, name);
      const { output } = await target.exec("awk '/^MemTotal/{t=$2} /^MemAvailable/{a=$2} END{print t-a}' /proc/meminfo; cut -d' ' -f1 /proc/uptime");
      const [used, uptime] = output.trim().split('\n').map(Number);
      return { ramMb: target.spec.ramMb, usedMb: Math.round(used / 1024), uptimeSeconds: Math.round(uptime) };
    },

    destroy,
  };
}
