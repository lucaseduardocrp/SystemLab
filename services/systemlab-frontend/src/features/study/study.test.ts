import { describe, expect, it } from 'vitest';
import { campaigns } from '@shared/study/campaigns';
import { computeSkills } from '@shared/interview/compute';
import { getLab } from '@shared/lab';
import type { LabAttempt } from '@shared/lab/types';
import { labSkillScore } from '../skills/rounds';
import { applyAnswers, buildDiagnostic, buildExam, dueQuestions, EXAM_QUESTIONS, examModules, gradeDiagnostic, gradeExam, nextSteps, portfolioMarkdown, REVIEW_INTERVALS } from './logic';

const attempt = (patch: Partial<LabAttempt>): LabAttempt => ({ id: 'a', environmentId: 'a', labSlug: 'offensive-recon', score: 100, results: [], report: '', startedAt: '2026-01-01T00:00:00.000Z', finishedAt: '2026-01-01T01:00:00.000Z', ...patch });
const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n));

describe('spaced review', () => {
  it('brings a miss back and lets it go after every interval', () => {
    let queue = applyAnswers({}, [{ questionId: 'q', correct: false }], day(0));
    expect(queue.q).toMatchObject({ box: 0, misses: 1 });
    // Right before it is due: nothing changes.
    expect(applyAnswers(queue, [{ questionId: 'q', correct: true }], day(0))).toEqual(queue);
    let now = 0;
    for (const interval of REVIEW_INTERVALS) {
      now += interval;
      queue = applyAnswers(queue, [{ questionId: 'q', correct: true }], day(now));
    }
    expect(queue).toEqual({});
  });

  it('ignores questions that are not due or no longer exist', () => {
    const id = buildExam('cert-security-plus', 's')[0].question.id;
    const queue = applyAnswers({}, [{ questionId: id, correct: false }, { questionId: 'gone', correct: false }], day(0));
    expect(dueQuestions(queue, day(0))).toEqual([]);
    expect(dueQuestions(queue, day(2)).map((question) => question.id)).toEqual([id]);
  });
});

describe('mock exams', () => {
  it('has unique questions, at most the exam size, for every certification module', () => {
    for (const module of examModules()) {
      const exam = buildExam(module.id, 'seed');
      expect(exam.length).toBeGreaterThan(20);
      expect(exam.length).toBeLessThanOrEqual(EXAM_QUESTIONS);
      expect(new Set(exam.map((item) => item.question.id)).size).toBe(exam.length);
    }
  });

  it('grades by domain and counts blanks as wrong', () => {
    const exam = buildExam('cert-pentest', 'seed');
    const all = Object.fromEntries(exam.map((item) => [item.question.id, 0]));
    expect(gradeExam(exam, all).score).toBe(100);
    expect(gradeExam(exam, {}).score).toBe(0);
    expect(gradeExam(exam, all).domains.reduce((sum, item) => sum + item.total, 0)).toBe(exam.length);
  });
});

describe('diagnostic', () => {
  it('asks two questions of each module of the area', () => {
    const questions = buildDiagnostic('security', 'seed');
    const scores = gradeDiagnostic(questions, {});
    expect(Object.keys(scores)).toContain('web-app-security');
    expect(Object.keys(scores).some((id) => id.startsWith('cert-'))).toBe(false);
    expect(questions.length).toBe(Object.keys(scores).length * 2);
  });
});

describe('next steps and portfolio', () => {
  const states = computeSkills([{ at: '2026-01-01', source: 'track', title: 't', scores: [{ id: 'offensive-security', score: 20 }, { id: 'web-app-security', score: 90 }] }]);

  it('sends weak skills to a lab that was not passed yet', () => {
    const [first] = nextSteps(states, [], 'en');
    expect(first).toMatchObject({ skillId: 'offensive-security', kind: 'lab' });
    expect(getLab(first.id)!.skills).toContain('offensive-security');
    expect(nextSteps(states, [attempt({ labSlug: first.id })], 'en')[0].id).not.toBe(first.id);
  });

  it('lowers the skill evidence of a helped attempt, not below 30', () => {
    expect(labSkillScore(attempt({}))).toBe(100);
    expect(labSkillScore(attempt({ hintsUsed: 2, solutionsRevealed: 1 }))).toBe(70);
    expect(labSkillScore(attempt({ solutionsRevealed: 9 }))).toBe(30);
    expect(labSkillScore(attempt({ score: 10, hintsUsed: 1 }))).toBe(10);
  });

  it('lists only passed labs and says how much help was taken', () => {
    const text = portfolioMarkdown({ attempts: [attempt({ hintsUsed: 3, report: 'line one\nline two' }), attempt({ id: 'b', labSlug: 'red-vs-blue', score: 10 })], states, exams: [], campaignReports: [] }, 'en', 'Ana');
    expect(text).toContain('# Study portfolio: Ana');
    expect(text).toContain('hints: 3');
    expect(text).toContain('> line two');
    expect(text).not.toContain(getLab('red-vs-blue')!.title.en);
    expect(text).toContain('not a certification');
  });
});

describe('campaigns', () => {
  it('is made of labs that exist, in both languages', () => {
    for (const campaign of campaigns) {
      for (const chapter of campaign.chapters) {
        expect(getLab(chapter.lab), chapter.lab).toBeDefined();
        expect(Boolean(chapter.title.en && chapter.story['pt-BR'] && chapter.story.en)).toBe(true);
      }
    }
  });
});
