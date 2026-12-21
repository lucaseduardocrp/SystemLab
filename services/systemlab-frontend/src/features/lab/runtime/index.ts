import type { LabRuntime } from '@shared/lab/runtime';
import { createDirectMachine, type LabAssets, type MachineFactory } from './machine';
import { createWorkerMachine } from './workerMachine';
import { createRuntime } from './wasmRuntime';

/** One Web Worker per machine in the app; on the current thread where there are no workers (Node). */
export function createWasmRuntime(
  loadAssets: () => Promise<LabAssets>,
  createMachine: MachineFactory = typeof Worker === 'undefined' ? createDirectMachine : createWorkerMachine,
): LabRuntime {
  return createRuntime(loadAssets, createMachine);
}

export { loadBrowserAssets } from './assets';
export { decodeFrame, describeFrame, framesToPcap, type DecodedFrame } from './frames';
export type { LabAssets, Machine, MachineConfig, MachineFactory } from './machine';
