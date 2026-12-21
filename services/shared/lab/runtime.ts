// The only surface the platform uses to drive machines. Nothing outside a driver knows about the emulator.
import type { LabDriver, LabNetwork, LabNode } from './types';

/** `driver` picks who runs the machines; the built-in one when absent. */
export interface LabSpec { networks: LabNetwork[]; nodes: LabNode[]; driver?: LabDriver }
export interface ExecResult { exitCode: number; output: string }
export interface Frame { time: number; network: string; /** Sending node. */ node: string; bytes: Uint8Array }
export interface TerminalSession {
  write(data: string): void;
  /** Delivers what was already printed, then everything new. Returns the unsubscribe function. */
  onData(listener: (data: Uint8Array) => void): () => void;
}
export interface RuntimeCaps { driver: LabDriver; snapshots: boolean; maxNodes: number; maxRamMb: number }

export interface LabRuntime {
  capabilities(): RuntimeCaps;
  /**
   * Boots every node, wires the networks, applies interface addresses and runs each node's setup, then saves the
   * "baseline" snapshot. On failure everything created is destroyed before the promise rejects.
   */
  create(spec: LabSpec, onProgress?: (step: { node: string; phase: 'boot' | 'setup' | 'ready' }) => void): Promise<string>;
  exec(environmentId: string, node: string, command: string, options?: { timeoutMs?: number }): Promise<ExecResult>;
  attachTerminal(environmentId: string, node: string): TerminalSession;
  snapshot(environmentId: string, name: string): Promise<void>;
  restore(environmentId: string, name: string): Promise<void>;
  onFrame(environmentId: string, listener: (frame: Frame) => void): () => void;
  stats(environmentId: string, node: string): Promise<{ ramMb: number; usedMb: number; uptimeSeconds: number }>;
  /** Idempotent. */
  destroy(environmentId: string): Promise<void>;
}
