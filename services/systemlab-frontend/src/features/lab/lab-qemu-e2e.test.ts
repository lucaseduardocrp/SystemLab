/// <reference types="node" />
// The QEMU labs on real machines. Runs only with LAB_QEMU_DIR pointing at an installed SystemLab-labs folder
// (node services/systemlab-desktop/src/lab-qemu/install.cjs <folder>): each boot takes minutes.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { labs, runChecks, score, type CheckResult, type LabRuntime } from '@shared/lab';
import { createQemuRuntime } from './runtime/qemuHost';

const dir = process.env.LAB_QEMU_DIR;
const desktop = fileURLToPath(new URL('../../../../systemlab-desktop/', import.meta.url));
const failing = (results: CheckResult[]) => results.filter((item) => !item.passed).map((item) => `${item.checkId}:\n${item.evidence}`);

describe.skipIf(!dir)('labs on QEMU machines', () => {
  let runtime: LabRuntime;
  let id = '';
  afterEach(async () => { if (id) await runtime.destroy(id); id = ''; }, 60_000);

  for (const lab of labs.filter((item) => item.driver === 'qemu' && (!process.env.LAB || item.slug === process.env.LAB))) {
    it(`${lab.slug}: checks fail untouched and pass once solved`, async () => {
      const require = createRequire(import.meta.url);
      const qemu = require(`${desktop}src/lab-qemu/machine.cjs`);
      const installer = require(`${desktop}src/lab-qemu/install.cjs`).createInstaller({ dir, overlayDir: `${desktop}scripts/lab-guest` });
      const state = installer.installed();
      expect(state, 'the folder has no up to date install').toBeTruthy();
      const files = { ...installer.paths, imagesBytes: state.imagesBytes };
      const accel = await qemu.detectAccel(files);
      runtime = createQemuRuntime(qemu.createMachineFactory(files, accel), { snapshots: accel === 'tcg' });
      id = await runtime.create({ networks: lab.networks, nodes: lab.nodes });
      const checks = lab.missions.flatMap((mission) => mission.checks);

      const before = await runChecks(runtime, id, lab, checks);
      expect(before.filter((item) => item.passed).map((item) => item.checkId), 'passed on the untouched lab').toEqual([]);

      for (const mission of lab.missions) {
        for (const step of mission.solution) {
          const result = await runtime.exec(id, step.node, step.run, { timeoutMs: 120_000 });
          expect(result.exitCode, `${mission.id}: ${step.run}\n${result.output}`).toBe(0);
        }
        expect(failing(await runChecks(runtime, id, lab, mission.checks)), mission.id).toEqual([]);
      }
      const after = await runChecks(runtime, id, lab, checks);
      expect(failing(after)).toEqual([]);
      expect(score(after, lab)).toBe(100);
    }, 900_000);
  }
});
