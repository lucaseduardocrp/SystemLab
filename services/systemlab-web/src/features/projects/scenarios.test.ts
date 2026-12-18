import { describe, expect, it } from 'vitest';
import { projectReport, projectScenarios, visibleTests } from '@shared/projects';
import { execute, type TestsResponse } from '../../runner/sandbox';

const run = async (files: Record<string, string>, tests: string[]) => await execute({ type: 'tests', files, tests }) as TestsResponse;
const failures = (response: TestsResponse) => response.results.filter((result) => !result.passed).map((result) => `${result.name}: ${result.error}`);

describe('project scenarios', () => {
  for (const scenario of projectScenarios) {
    const everything = { ...scenario.files, ...scenario.added.extend, ...scenario.added.twist, ...scenario.hiddenTests };

    it(`${scenario.id}: the repository as handed over has a failing test`, async () => {
      const response = await run(scenario.files, visibleTests(scenario.files));
      expect(response.results.length).toBeGreaterThan(2);
      expect(failures(response).length).toBeGreaterThan(0);
    });

    it(`${scenario.id}: the reference solution passes every test, hidden ones included`, async () => {
      const files = { ...everything, ...scenario.reference };
      const response = await run(files, visibleTests(files));
      expect(failures(response)).toEqual([]);
    });

    it(`${scenario.id}: hidden tests fail on the untouched code`, async () => {
      const response = await run({ ...scenario.files, ...scenario.hiddenTests }, Object.keys(scenario.hiddenTests));
      expect(failures(response).length).toBeGreaterThan(0);
    });
  }

  it('scores only correctness without a grader, and the full rubric with one', () => {
    const hidden = [{ name: 'a', passed: true }, { name: 'b', passed: false }];
    expect(projectReport(hidden, null)).toMatchObject({ scores: { correctness: 18 }, total: null });
    const graded = projectReport(hidden, { verification: 99, understanding: 15, driving: 10, quality: 8, summary: 'ok', strengths: [], improvements: [] });
    expect(graded).toMatchObject({ total: 18 + 20 + 15 + 10 + 8, recommendation: 'hire' });
  });
});
