import { describe, expect, it } from 'vitest';
import { dsaProblems } from '@shared/dsa';
import { applyHubItems, assessHubData, hasErrors, hubItemId, hubKinds, hubSlug, hubTemplate, normalizeAi, personalPack, type HubItem, type HubKind } from '@shared/hub';
import { labs } from '@shared/lab';
import { projectScenarios } from '@shared/projects';
import { trackModules } from '@shared/tracks';
import { verifyHubData } from './verify';

const context = { projectIds: ['rate-limiter'], designIds: ['url-shortener'] };
const item = (kind: HubKind): HubItem => {
  const data = hubTemplate(kind, 'en');
  return { id: hubItemId(kind, hubSlug(kind, data)), updatedAt: '', createdAt: '', kind, category: 'system-design', title: kind, origin: 'manual', data };
};

describe('hub templates', () => {
  for (const kind of hubKinds) {
    it(`${kind}: the template passes every check`, async () => {
      const data = hubTemplate(kind, 'en');
      const issues = [...assessHubData(kind, data, context), ...await verifyHubData(kind, data)];
      expect(issues.filter((entry) => entry.level === 'error')).toEqual([]);
      expect(hasErrors(issues)).toBe(false);
    });
  }

  it('rejects broken content with a reason', async () => {
    const track = structuredClone(hubTemplate('track', 'en')) as { challenges: { solution: string }[]; lessons: { quiz: { wrong: string[] }[] }[] };
    track.challenges[0].solution = 'function clampPageSize() { return 0; }';
    const issues = await verifyHubData('track', track);
    expect(issues.some((entry) => entry.level === 'error')).toBe(true);
    track.lessons[0].quiz[0].wrong = ['a'];
    expect(hasErrors(assessHubData('track', track, context))).toBe(true);
  });

  it('adds custom tracks, labs, projects and algorithms next to the built-in ones, and removes them again', () => {
    const before = [trackModules.length, labs.length, projectScenarios.length, dsaProblems.length];
    const items = (['track', 'lab', 'project', 'dsa'] as HubKind[]).map(item);
    const applied = applyHubItems(items);
    expect(applied.skipped).toEqual([]);
    expect([trackModules.length, labs.length, projectScenarios.length, dsaProblems.length]).toEqual(before.map((value) => value + 1));
    expect(applyHubItems(items).skipped).toEqual([]);
    expect(trackModules.length).toBe(before[0] + 1);
    applyHubItems([]);
    expect([trackModules.length, labs.length, projectScenarios.length, dsaProblems.length]).toEqual(before);
  });

  it('builds the personal pack from designs and articles', () => {
    expect(personalPack([item('design'), item('article')])?.problems).toHaveLength(1);
    expect(personalPack([item('track')])).toBeNull();
  });

  it('reads the flat answer of the model back into the authoring format', () => {
    const labData = hubTemplate('lab', 'en') as { missions: { checks: Record<string, unknown>[] }[] };
    const flat = {
      ...labData,
      missions: labData.missions.map((mission) => ({ ...mission, checks: mission.checks.map((check) => ({ node: null, run: null, exitCode: null, outputMatches: null, outputExcludes: null, path: null, exists: null, contains: null, mode: null, host: null, port: null, reachable: null, network: null, protocol: null, srcIp: null, dstIp: null, dstPort: null, stimulusNode: null, stimulusRun: null, expect: null, ...check })) })),
    };
    expect(normalizeAi('lab', flat)).toEqual(labData);
    const dsa = hubTemplate('dsa', 'en') as { cases: { args: unknown[]; expected: unknown }[] };
    const raw = { ...dsa, cases: dsa.cases.map((entry) => ({ argsJson: JSON.stringify(entry.args), expectedJson: JSON.stringify(entry.expected) })), unordered: false };
    expect(normalizeAi('dsa', raw)).toEqual(dsa);
  });
});
