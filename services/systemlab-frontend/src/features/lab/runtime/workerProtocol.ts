import type { MachineConfig } from './machine';

export type ToWorker =
  | { type: 'boot'; config: MachineConfig }
  | { type: 'write'; port: 0 | 1; data: Uint8Array }
  | { type: 'receive'; frame: Uint8Array }
  | { type: 'call'; id: number; method: 'pause' | 'resume' | 'save' | 'destroy' }
  | { type: 'call'; id: number; method: 'restore'; state: ArrayBuffer };

export type FromWorker =
  | { type: 'serial'; port: 0 | 1; data: Uint8Array }
  | { type: 'frame'; frame: Uint8Array }
  | { type: 'reply'; id: number; value?: ArrayBuffer; error?: string }
  | { type: 'crash'; error: string };
