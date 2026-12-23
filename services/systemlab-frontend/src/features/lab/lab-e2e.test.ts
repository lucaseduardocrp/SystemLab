/// <reference types="node" />
// Boots every lab on real machines: each check must fail on the untouched lab and pass after the mission
// solutions. Skipped when the guest image was not built. LAB=<slug> runs a single lab.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { instantiate, labs, runChecks, score, type CheckResult, type LabRuntime } from '@shared/lab';
import { createWasmRuntime } from './runtime';

const image = fileURLToPath(new URL('../../../../systemlab-desktop/lab-image/', import.meta.url));
const wasm = fileURLToPath(new URL('../../../../../node_modules/v86/build/v86.wasm', import.meta.url));
const buffer = (name: string) => {
  const data = readFileSync(`${image}${name}`);
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
};
const assets = async () => ({ wasm, bios: buffer('seabios.bin'), vgaBios: buffer('vgabios.bin'), kernel: buffer('vmlinuz'), initrd: buffer('initramfs.gz') });
const only = process.env.LAB;
const failing = (results: CheckResult[]) => results.filter((item) => !item.passed).map((item) => `${item.checkId}:\n${item.evidence}`);

describe.skipIf(!existsSync(`${image}initramfs.gz`))('labs on real machines', () => {
  let runtime: LabRuntime;
  let id = '';
  afterEach(async () => { if (id) await runtime.destroy(id); id = ''; }, 60_000);

  // A lab that varies also runs as one of its other variants.
  const variants = labs.filter((item) => item.driver === 'wasm' && (!only || item.slug === only))
    .flatMap((item) => (item.vary ? [{ lab: item, name: item.slug }, { lab: instantiate(item, 'e2e'), name: `${item.slug} (variant)` }] : [{ lab: item, name: item.slug }]));

  for (const { lab, name } of variants) {
    it(`${name}: checks fail untouched and pass once solved`, async () => {
      runtime = createWasmRuntime(assets);
      id = await runtime.create({ networks: lab.networks, nodes: lab.nodes });
      const checks = lab.missions.flatMap((mission) => mission.checks);

      const before = await runChecks(runtime, id, lab, checks);
      expect(before.filter((item) => item.passed).map((item) => item.checkId), 'passed on the untouched lab').toEqual([]);
      expect(before.filter((item) => item.error).map((item) => `${item.checkId}: ${item.evidence}`), 'could not run').toEqual([]);

      for (const mission of lab.missions) {
        for (const step of mission.solution) {
          const result = await runtime.exec(id, step.node, step.run, { timeoutMs: 30_000 });
          expect(result.exitCode, `${mission.id} on ${step.node}: ${step.run}\n${result.output}`).toBe(0);
        }
        expect(failing(await runChecks(runtime, id, lab, mission.checks)), mission.id).toEqual([]);
      }

      // Later missions must not undo earlier ones.
      const after = await runChecks(runtime, id, lab, checks);
      expect(failing(after)).toEqual([]);
      expect(score(after, lab)).toBe(100);
    }, 500_000);
  }
});
