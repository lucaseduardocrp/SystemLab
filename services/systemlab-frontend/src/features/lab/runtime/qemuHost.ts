// Driver B, as it runs in the Electron main process (bundled into app/lab-qemu.cjs): the same runtime,
// switch and guest agent as driver A, with QEMU processes as machines.
import type { LabRuntime } from '@shared/lab/runtime';
import type { LabAssets, MachineFactory } from './machine';
import { createRuntime } from './wasmRuntime';

export function createQemuRuntime(createMachine: MachineFactory, { snapshots }: { snapshots: boolean }): LabRuntime {
  // QEMU reads its own files, so the machines need no in-memory assets.
  return createRuntime(async () => ({}) as LabAssets, createMachine, {
    driver: 'qemu', maxNodes: 4, maxRamMb: 6144, bootTimeoutMs: 300_000, setupTimeoutMs: 600_000, snapshots,
  });
}
