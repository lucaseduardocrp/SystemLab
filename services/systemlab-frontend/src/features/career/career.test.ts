import { describe, expect, it } from 'vitest';
import { careerRoles, targetRoles } from '@shared/career/roles';
import { computeSkills } from '@shared/interview/compute';
import { skillAreas } from '@shared/interview/skills';
import { trackModule } from '@shared/tracks';
import { buildTrail } from '../journey/nodes';
import { buildPlan, currentSkills, readiness, weeksFor, type TransitionChoice } from './plan';

const plan = (choice: TransitionChoice) => buildPlan(choice, currentSkills(choice, {}));
const steps = (choice: TransitionChoice) => plan(choice).phases.flatMap((phase) => phase.steps);

describe('career roles', () => {
  it('only name skills and modules that exist', () => {
    const skills = new Set(skillAreas.flatMap((area) => area.skills.map((skill) => skill.id)));
    for (const role of careerRoles) {
      for (const id of Object.keys(role.skills)) expect(skills.has(id) && Boolean(trackModule(id)), `${role.id}: ${id}`).toBe(true);
      for (const id of role.target?.certifications ?? []) expect(trackModule(id), id).toBeDefined();
    }
  });
});

describe('transition plan', () => {
  it('exists for every pair, without repeating a step, and ends with real projects', () => {
    for (const from of careerRoles) for (const to of targetRoles) {
      if (from.id === to.id) continue;
      const ids = steps({ from: from.id, level: 'mid', to: to.id }).map((step) => step.node.id);
      expect(new Set(ids).size, `${from.id} to ${to.id}`).toBe(ids.length);
      expect(ids.some((id) => id.startsWith('challenge:')), `${from.id} to ${to.id}`).toBe(true);
    }
  });

  it('takes less time for whoever is closer to the role', () => {
    const hours = (from: string, level: TransitionChoice['level']) => plan({ from, level, to: 'appsec' }).hours;
    expect(hours('backend', 'senior')).toBeLessThan(hours('backend', 'junior'));
    expect(hours('backend', 'mid')).toBeLessThan(hours('non-tech', 'mid'));
  });

  it('skips what transfers and asks only for proof of what is half known', () => {
    const result = plan({ from: 'backend', level: 'mid', to: 'appsec' });
    expect(result.transfers.map((item) => item.id)).toContain('networks-http');
    const all = result.phases.flatMap((phase) => phase.steps);
    expect(all.some((step) => step.node.id === 'track:networks-http')).toBe(false);
    expect(all.find((step) => step.node.id === 'track:web-app-security')?.mode).toBe('full');
    expect(buildPlan({ from: 'backend', level: 'mid', to: 'appsec' }, { ...currentSkills({ from: 'backend', level: 'mid', to: 'appsec' }, {}), 'web-app-security': 60 }).phases.flatMap((phase) => phase.steps).find((step) => step.node.id === 'track:web-app-security')?.mode).toBe('prove');
  });

  it('believes evidence over the stated role', () => {
    const choice: TransitionChoice = { from: 'backend', level: 'senior', to: 'appsec' };
    const states = computeSkills([{ at: '2026-01-01', source: 'track', title: 't', scores: [{ id: 'networks-http', score: 10 }] }]);
    expect(currentSkills(choice, states)['networks-http']).toBe(10);
    expect(readiness('appsec', currentSkills(choice, states))).toBeLessThan(readiness('appsec', currentSkills(choice, {})));
  });

  it('feeds the trail and turns hours into weeks', () => {
    const nodes = steps({ from: 'backend', level: 'mid', to: 'soc' }).map((step) => step.node);
    expect(buildTrail(['transition'], nodes).map((node) => node.id)).toEqual(nodes.map((node) => node.id));
    expect(buildTrail(['transition'])).toEqual([]);
    expect(weeksFor(30, 60)).toBe(5);
    expect(weeksFor(30, 30)).toBe(10);
  });
});
