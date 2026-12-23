import { describe, expect, it } from 'vitest';
import { skillAreas } from '@shared/interview/skills';
import { getLab, instantiate, labPaths, labs } from '@shared/lab';

const unique = (values: string[]) => expect(new Set(values).size, values.join()).toBe(values.length);

/** Every object that looks like a translated string must be complete in both languages. */
function untranslated(value: unknown, where: string): string[] {
  if (!value || typeof value !== 'object') return [];
  const record = value as Record<string, unknown>;
  if ('pt-BR' in record || 'en' in record) {
    return ['pt-BR', 'en'].filter((locale) => !String(record[locale] ?? '').trim()).map((locale) => `${where}.${locale}`);
  }
  return Object.entries(record).flatMap(([key, item]) => untranslated(item, `${where}.${key}`));
}

describe('cyber lab catalog', () => {
  it('has every text in Portuguese and English', () => {
    expect(untranslated(labs, 'labs')).toEqual([]);
    expect(untranslated(labPaths, 'paths')).toEqual([]);
    for (const lab of labs) {
      for (const text of [lab.title, lab.summary, ...lab.objectives, ...lab.prerequisites, ...lab.nodes.map((node) => node.role)]) {
        expect(Object.keys(text).sort()).toEqual(['en', 'pt-BR']);
      }
      for (const mission of lab.missions) {
        expect(mission.hints.length, `${lab.slug}/${mission.id}`).toBeGreaterThan(0);
        for (const check of mission.checks) expect(Boolean(check.title.en && check.failure['pt-BR'])).toBe(true);
      }
    }
  });

  it('starts with the MVP and keeps ids unique', () => {
    expect(labs[0].slug).toBe('build-your-first-network');
    expect(getLab(labs[0].slug)).toBe(labs[0]);
    expect(getLab('nope')).toBeUndefined();
    unique(labs.map((lab) => lab.slug));
    for (const lab of labs) {
      unique(lab.nodes.map((node) => node.name));
      unique(lab.networks.map((network) => network.id));
      unique(lab.missions.map((mission) => mission.id));
      unique(lab.missions.flatMap((mission) => mission.checks.map((check) => check.id)));
    }
  });

  it('only references machines and networks that exist, within the driver limits', () => {
    for (const lab of labs) {
      const nodes = lab.nodes.map((node) => node.name);
      const networks = lab.networks.map((network) => network.id);
      expect(nodes.length).toBeLessThanOrEqual(4);
      expect(lab.nodes.reduce((total, node) => total + node.ramMb, 0)).toBeLessThanOrEqual(lab.driver === 'qemu' ? 6144 : 1024);
      // The 64-bit guest keeps its root file system in memory: below this it does not boot.
      if (lab.driver === 'qemu') for (const node of lab.nodes) expect(node.ramMb).toBeGreaterThanOrEqual(1536);
      for (const node of lab.nodes) for (const item of node.interfaces) expect(networks, lab.slug).toContain(item.network);
      for (const mission of lab.missions) {
        expect(mission.checks.length).toBeGreaterThan(0);
        expect(mission.solution.length).toBeGreaterThan(0);
        for (const step of mission.solution) expect(nodes, lab.slug).toContain(step.node);
        for (const check of mission.checks) {
          expect(check.weight, `${lab.slug}/${check.id}`).toBeGreaterThan(0);
          if (check.kind === 'traffic') {
            expect(networks).toContain(check.network);
            if (check.stimulus) expect(nodes).toContain(check.stimulus.node);
            continue;
          }
          expect(nodes, `${lab.slug}/${check.id}`).toContain(check.node);
          if (check.kind === 'exec') {
            for (const source of [check.outputMatches, check.outputExcludes]) if (source) expect(() => new RegExp(source, 'm')).not.toThrow();
          }
        }
      }
    }
  });

  it('varies between attempts without changing ids, and stays translated', () => {
    const ids = (lab: (typeof labs)[number]) => lab.missions.map((mission) => [mission.id, mission.checks.map((check) => check.id)]);
    for (const lab of labs.filter((item) => item.vary)) {
      const variants = ['a', 'b', 'c', 'd'].map((seed) => instantiate(lab, seed));
      for (const variant of variants) {
        expect(ids(variant), lab.slug).toEqual(ids(lab));
        expect(variant.nodes.map((node) => node.name)).toEqual(lab.nodes.map((node) => node.name));
        expect(untranslated(variant, lab.slug)).toEqual([]);
      }
      expect(new Set(variants.map((variant) => JSON.stringify([variant.nodes, variant.missions]))).size, lab.slug).toBeGreaterThan(1);
      expect(instantiate(lab, 'a'), lab.slug).toEqual(variants[0]);
    }
  });

  it('offers at least three paths over existing labs and skills', () => {
    expect(labPaths.length).toBeGreaterThanOrEqual(3);
    unique(labPaths.map((path) => path.id));
    for (const path of labPaths) for (const slug of path.labs) expect(getLab(slug), `${path.id}: ${slug}`).toBeDefined();
    const skills = skillAreas.flatMap((area) => area.skills.map((skill) => skill.id));
    for (const lab of labs) for (const skill of lab.skills) expect(skills, lab.slug).toContain(skill);
  });
});
