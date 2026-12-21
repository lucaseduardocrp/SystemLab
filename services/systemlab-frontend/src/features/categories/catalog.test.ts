import { describe, expect, it } from 'vitest';
import { problems } from '@shared/catalog/problems';
import { labs } from '@shared/lab';
import { projectScenarios } from '@shared/projects';
import { trackModules } from '@shared/tracks';
import { categories } from './catalog';

const listed = (pick: (item: (typeof categories)[number]) => string[]) => categories.flatMap(pick).sort();

describe('categories', () => {
  it('puts every track, project and design problem in exactly one category', () => {
    expect(listed((item) => item.tracks)).toEqual(trackModules.map((item) => item.id).sort());
    expect(listed((item) => item.projects)).toEqual(projectScenarios.map((item) => item.id).sort());
    expect(listed((item) => item.design)).toEqual(problems.map((item) => item.id).sort());
  });

  it('covers every kind of lab once', () => {
    const covered = listed((item) => item.labs);
    expect(new Set(covered).size).toBe(covered.length);
    for (const lab of labs) expect(covered).toContain(lab.category);
  });
});
