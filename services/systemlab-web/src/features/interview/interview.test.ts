import { describe, expect, it } from 'vitest';
import { createStageFilter, interviewerMessages, interviewerSystem, interviewGradingRequest, interviewReport, opening } from '@shared/interview';
import { computeSkills, summarise } from '@shared/interview/compute';
import { designSkillIds } from '@shared/interview/skills';

const problem = { title: 'URL shortener', statement: 'Shorten links.', functionalRequirements: ['create'], nonFunctionalRequirements: ['fast'], scale: [{ label: 'Reads', value: '10k/s' }] };

describe('interviewer', () => {
  it('is told the board, the style and the time left', () => {
    const system = interviewerSystem({ problem, style: 'real', minutes: 30, elapsedMinutes: 29, stage: 4, board: 'flowchart LR\n  Api', locale: 'pt-BR' });
    expect(system).toContain('[[stage:1]]');
    expect(system).toContain('never give away the answer');
    expect(system).toContain('Brazilian Portuguese');
    expect(system).toContain('about 1 left');
    expect(system).toContain('Wrap up now');
    expect(system).toContain('flowchart LR');
  });

  it('always starts the conversation with the candidate', () => {
    expect(interviewerMessages([])).toEqual([{ role: 'user', content: opening }]);
    expect(interviewerMessages([{ role: 'assistant', content: 'Hi' }]).map((message) => message.role)).toEqual(['user', 'assistant', 'user']);
  });

  it('removes the stage tag even when it arrives in pieces', () => {
    const filter = createStageFilter();
    const text = ['What about [a] shard? ', '[', '[sta', 'ge:4]', ']'].map((piece) => filter.push(piece)).join('') + filter.flush();
    expect(text.trim()).toBe('What about [a] shard?');
    expect(filter.stage).toBe(4);
  });
});

describe('grading', () => {
  it('asks for every stage and keeps the answer within bounds', () => {
    expect(interviewGradingRequest({ problem, turns: [], board: '', minutes: 15, locale: 'en' }).user).toContain('(nothing was said)');
    const report = interviewReport({ stages: { requirements: { score: 14, feedback: 'ok' } }, skills: [{ id: designSkillIds[0], score: 300 }, { id: 'juggling', score: 1 }] });
    expect(report.stages.requirements.score).toBe(10);
    expect(report.total).toBe(20);
    expect(report.recommendation).toBe('no-hire');
    expect(report.skills).toEqual([{ id: 'scoping', score: 100, note: '' }]);
  });
});

describe('skills', () => {
  const round = (at: string, score: number) => ({ at, source: 'interview' as const, title: 't', scores: [{ id: 'caching', score }] });

  it('weighs recent rounds more and marks what is slipping or hidden', () => {
    expect(computeSkills([round('1', 90)]).caching).toMatchObject({ score: 90, delta: null, status: 'hidden' });
    expect(computeSkills([round('1', 80), round('2', 80)]).caching.status).toBe('strong');
    const slipping = computeSkills([round('2', 40), round('1', 90)]).caching;
    expect(slipping.status).toBe('slipping');
    expect(slipping.score).toBeLessThan(65);
    expect(slipping.delta).toBeLessThan(-5);
    expect(computeSkills([]).caching.status).toBe('untested');
    expect(summarise(Object.values(computeSkills([round('1', 60)])))).toEqual({ score: 60, delta: null, tested: 1 });
  });
});
