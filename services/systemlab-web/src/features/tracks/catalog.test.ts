import { describe, expect, it } from 'vitest';
import { articles } from '@shared/catalog/articles';
import { problems } from '@shared/catalog/problems';
import { projectScenario } from '@shared/projects';
import { moduleQuestions, trackAreaOf, trackAreas, trackLevels, trackModules } from '@shared/tracks';
import { execute, type CasesResponse } from '../../runner/sandbox';

const run = async (code: string, functionName: string, cases: { args: unknown[]; expected: unknown }[]) =>
  await execute({ type: 'cases', code, functionName, cases }) as CasesResponse;
const unique = (values: (string | number)[]) => expect(new Set(values).size).toBe(values.length);
const filled = (text: { en: string; 'pt-BR': string }) => expect(Boolean(text.en.trim() && text['pt-BR'].trim())).toBe(true);

describe('study tracks', () => {
  it('goes from junior to senior and covers the syllabus', () => {
    for (const area of trackAreas) {
      const levels = trackModules.filter((item) => trackAreaOf(item) === area).map((item) => trackLevels.indexOf(item.level));
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
    }
    expect(trackModules.filter((item) => trackAreaOf(item) === 'systems')).toHaveLength(7);
    expect(trackModules.filter((item) => trackAreaOf(item) === 'security')).toHaveLength(18);
    expect(trackModules.flatMap((item) => item.lessons)).toHaveLength(33 + 93);
    unique(trackModules.map((item) => item.id));
    unique(trackModules.flatMap((item) => item.lessons.map((lesson) => lesson.id)));
    unique(trackModules.flatMap((item) => moduleQuestions(item).map((question) => question.id)));
  });

  it('keeps problem ids and numbers unique, with existing articles', () => {
    unique(problems.map((problem) => problem.id));
    unique(problems.map((problem) => problem.number));
    const slugs = new Set(articles.map((article) => article.slug));
    expect(problems.flatMap((problem) => problem.relatedArticles).filter((slug) => !slugs.has(slug))).toEqual([]);
    expect(problems.filter((problem) => !problem.keyPoints.length)).toEqual([]);
  });

  for (const module of trackModules) {
    it(`${module.id}: texts, questions and links are complete`, () => {
      filled(module.title);
      for (const lesson of module.lessons) {
        filled(lesson.body);
        expect(lesson.quiz.length).toBeGreaterThanOrEqual(3);
        for (const question of lesson.quiz) {
          filled(question.prompt);
          filled(question.explanation);
          expect(question.options).toHaveLength(4);
          unique(question.options.map((option) => option.en));
          unique(question.options.map((option) => option['pt-BR']));
        }
      }
      expect(module.projects.filter((id) => !projectScenario(id))).toEqual([]);
      expect(module.designProblems.filter((id) => !problems.some((problem) => problem.id === id))).toEqual([]);
    });

    it(`${module.id}: every challenge is solved by its solution and not by an empty one`, async () => {
      expect(module.challenges.length).toBeGreaterThanOrEqual(2);
      for (const item of module.challenges) {
        const solved = await run(item.solution, item.functionName, item.cases);
        expect(solved.error).toBeUndefined();
        expect(solved.results.filter((result) => !result.passed)).toEqual([]);
        const empty = await run(`function ${item.functionName}() {}`, item.functionName, item.cases);
        expect(empty.results.every((result) => result.passed)).toBe(false);
      }
    });
  }
});
