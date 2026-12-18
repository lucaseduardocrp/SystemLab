import { describe, expect, it } from 'vitest';
import { problems } from '@shared/catalog/problems';
import { referenceSolution } from '@shared/catalog/solutions';
import { analyzeDesign } from '@shared/engine/rubric';
import { designSchema } from '@shared/schemas/validation';

describe('reference solutions', () => {
  it.each(problems.map((problem) => [problem.id, problem] as const))('%s passes its own pre-check', (_, problem) => {
    const solution = referenceSolution(problem.id);
    expect(solution).not.toBeNull();
    const design = { ...solution!.design, notes: solution!.decisions.join('\n').padEnd(200, '.'), mermaid: '' };
    expect(designSchema.safeParse(design).success).toBe(true);
    const ids = new Set(design.nodes.map((node) => node.id));
    expect(design.edges.filter((edge) => !ids.has(edge.source) || !ids.has(edge.target))).toEqual([]);
    const { rubric } = analyzeDesign(design, problem);
    expect(rubric.checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`)).toEqual([]);
  });
});
