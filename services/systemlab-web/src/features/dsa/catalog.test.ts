import { describe, expect, it } from 'vitest';
import { codeLanguages } from '@shared/code/languages';
import { dsaProblems, starterCode, VISIBLE_CASES } from '@shared/dsa';
import { canonical, execute, type CasesResponse } from '../../runner/sandbox';

const run = async (code: string, functionName: string, cases: { args: unknown[]; expected: unknown }[], unordered?: boolean) =>
  await execute({ type: 'cases', code, functionName, cases, unordered }) as CasesResponse;

describe('algorithm catalog', () => {
  it('has at least twelve problems with unique ids', () => {
    expect(dsaProblems.length).toBeGreaterThanOrEqual(12);
    expect(new Set(dsaProblems.map((problem) => problem.id)).size).toBe(dsaProblems.length);
  });

  for (const problem of dsaProblems) {
    it(`${problem.id}: the reference solution passes and the starter does not`, async () => {
      expect(problem.cases.length).toBeGreaterThan(VISIBLE_CASES);
      const solved = await run(problem.solution, problem.functionName, problem.cases, problem.unordered);
      expect(solved.results.filter((result) => !result.passed)).toEqual([]);
      for (const language of ['javascript', 'typescript'] as const) {
        const empty = await run(starterCode(problem, language), problem.functionName, problem.cases, problem.unordered);
        expect(empty.error).toBeUndefined();
        expect(empty.results.every((result) => result.passed)).toBe(false);
      }
    });

    it(`${problem.id}: the visualisation ends with the answer of the solution`, async () => {
      for (const input of problem.inputs) {
        const steps = problem.trace(input.args);
        const [solved] = (await run(problem.solution, problem.functionName, [{ args: input.args, expected: null }])).results;
        const shown = JSON.parse(steps.at(-1)!.result!);
        const normalise = (value: unknown) => (problem.unordered ? canonical(value) : value);
        expect(normalise(shown)).toEqual(normalise(solved.actual));
      }
    });
  }
});

describe('starter code in every language', () => {
  it('names the function and its parameters', () => {
    for (const problem of dsaProblems) {
      for (const { id } of codeLanguages) {
        const starter = starterCode(problem, id);
        expect(starter.toLowerCase().replace(/_/g, '')).toContain(problem.functionName.toLowerCase());
        for (const param of problem.params) expect(starter.toLowerCase().replace(/_/g, '')).toContain(param.name.toLowerCase());
      }
    }
  });
});
