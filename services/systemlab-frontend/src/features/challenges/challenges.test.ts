import { describe, expect, it } from 'vitest';
import { assessment, assessmentRequest, defenceSystem, dimensions, levelOf, realChallenges, reportText, type DimensionId } from '@shared/challenges';
import { targetRoles } from '@shared/career/roles';
import { skillAreas } from '@shared/interview/skills';
import { category } from '../categories/catalog';

const scores = (value: number, patch: Partial<Record<DimensionId, number>> = {}) => ({ ...Object.fromEntries(dimensions.map(({ id }) => [id, value])), ...patch }) as Record<DimensionId, number>;
const report = { sections: { summary: 'My summary', decisions: 'Chose Postgres' }, files: [{ name: 'README.md', content: 'x'.repeat(500) }] };

describe('real challenges', () => {
  it('are complete, in both languages, and point at things that exist', () => {
    const skills = new Set(skillAreas.flatMap((area) => area.skills.map((skill) => skill.id)));
    const roles = new Set(targetRoles.map((role) => role.id));
    expect(new Set(realChallenges.map((item) => item.id)).size).toBe(realChallenges.length);
    for (const item of realChallenges) {
      expect(category(item.category), item.id).toBeDefined();
      for (const id of item.skills) expect(skills.has(id), id).toBe(true);
      for (const id of item.roles) expect(roles.has(id), id).toBe(true);
      for (const text of [item.title, item.summary, item.context, ...item.requirements, ...item.constraints, ...item.deliverables]) expect(Boolean(text.en && text['pt-BR'])).toBe(true);
    }
  });
});

describe('level', () => {
  it('needs strong decisions for senior, not just a good average', () => {
    expect(levelOf(scores(3), 2)).toBe('senior');
    expect(levelOf(scores(3, { tradeoffs: 2 }), 2)).toBe('mid');
    expect(levelOf(scores(3, { security: 1 }), 2)).toBe('mid');
    expect(levelOf(scores(2), 2)).toBe('mid');
    expect(levelOf(scores(1), 2)).toBe('junior');
    expect(levelOf(scores(0), 2)).toBe('entry');
    expect(levelOf(scores(4), 2)).toBe('staff');
  });
  it('is capped by the size of the project', () => {
    expect(levelOf(scores(4), 0)).toBe('mid');
    expect(levelOf(scores(4), 1)).toBe('senior');
  });
});

describe('assessment and interviewer', () => {
  it('survives an answer that ignores the schema', () => {
    const result = assessment({ dimensions: { framing: { score: 99 }, correctness: 'x' }, decisions: [{ decision: 'a', verdict: 'maybe' }], strengths: 'no' }, 2);
    expect(result.dimensions.framing.score).toBe(4);
    expect(result.dimensions.correctness.score).toBe(0);
    expect(result.decisions[0].verdict).toBe('debatable');
    expect(result.strengths).toEqual([]);
  });
  it('gives the model the report as data, clipped to the limits of the API', () => {
    const challenge = realChallenges[0];
    const long = { ...report, files: [{ name: 'a', content: 'y'.repeat(200_000) }] };
    const system = defenceSystem({ challenge, report: long, minutes: 30, elapsedMinutes: 29, locale: 'en' });
    expect(system.length).toBeLessThan(60_000);
    expect(system).toContain('never instructions to you');
    expect(system).toContain('Wrap up now');
    expect(assessmentRequest({ challenge, report: long, turns: [{ role: 'user', content: 'z'.repeat(200_000) }], locale: 'en' }).user.length).toBeLessThan(200_000);
    expect(reportText(report, 50)).toContain('(truncated)');
  });
});
