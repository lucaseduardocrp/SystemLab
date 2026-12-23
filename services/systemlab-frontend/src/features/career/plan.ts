// The shortest path from one role to another: what already transfers is skipped, what is half known only has to be
// proved, and the rest is studied in order of what the new role needs most. Pure functions.
import { assumedSkill, careerRole, type Seniority } from '@shared/career/roles';
import type { SkillState } from '@shared/interview/compute';
import { getLab } from '@shared/lab';
import { realChallenges } from '@shared/challenges';
import { trackLevels, trackModule } from '@shared/tracks';
import { allNodes, type TrailNode } from '../journey/nodes';

export interface TransitionChoice { from: string; level: Seniority; to: string }
export type PhaseId = 'foundation' | 'core' | 'proof' | 'market';
/** `prove`: a base exists, so the module test is enough; the lessons are there if it fails. */
export interface PlanStep { node: TrailNode; mode: 'full' | 'prove'; hours: number }
export interface PlanPhase { id: PhaseId; steps: PlanStep[]; hours: number }
export interface SkillGap { id: string; have: number; need: number }
export interface TransitionPlan {
  /** Skills the current background already covers. */
  transfers: SkillGap[];
  gaps: SkillGap[];
  phases: PlanPhase[];
  hours: number;
}

/** A difference this small is not worth a module. */
const NOISE = 10;
const PROVE_RATIO = 0.6;
const PROVE_HOURS = 0.5;
const LABS_PER_GAP = 2;
const CHALLENGES = 2;

export const nodesById = new Map(allNodes.map((node) => [node.id, node]));

/** What the learner has in each skill the target needs: evidence from the app when there is any, else the role's usual level. */
export function currentSkills(choice: TransitionChoice, states: Record<string, SkillState>): Record<string, number> {
  const from = careerRole(choice.from);
  const to = careerRole(choice.to);
  if (!from || !to) return {};
  return Object.fromEntries(Object.keys(to.skills).map((id) => [id, states[id]?.score ?? assumedSkill(from, choice.level, id)]));
}

/** 0 to 100: how much of what the role needs is covered, weighted by how much it needs it. */
export function readiness(to: string, skills: Record<string, number>): number {
  const needs = Object.entries(careerRole(to)?.skills ?? {});
  const total = needs.reduce((sum, [, need]) => sum + need, 0);
  return total ? Math.round((needs.reduce((sum, [id, need]) => sum + Math.min(skills[id] ?? 0, need), 0) / total) * 100) : 0;
}

/** `baseline` is the skills at the moment the plan was made, so steps do not vanish as they are done. */
export function buildPlan(choice: TransitionChoice, baseline: Record<string, number>): TransitionPlan {
  const to = careerRole(choice.to);
  if (!to?.target) return { transfers: [], gaps: [], phases: [], hours: 0 };
  const all = Object.entries(to.skills).map(([id, need]): SkillGap => ({ id, need, have: baseline[id] ?? 0 }));
  const gaps = all.filter((item) => item.need - item.have > NOISE);
  const tier = (id: string) => trackLevels.indexOf(trackModule(id)?.level ?? 'mid');
  const value = (item: SkillGap) => (item.need - item.have) * item.need;
  // Basics before what depends on them; within a level, what the role needs most comes first.
  gaps.sort((a, b) => tier(a.id) - tier(b.id) || value(b) - value(a));

  const used = new Set<string>();
  const step = (id: string, mode: PlanStep['mode'] = 'full'): PlanStep[] => {
    const node = nodesById.get(id);
    if (!node || used.has(id)) return [];
    used.add(id);
    return [{ node, mode, hours: mode === 'prove' ? PROVE_HOURS : node.minutes / 60 }];
  };
  const study = (gap: SkillGap): PlanStep[] => {
    const prove = gap.have >= gap.need * PROVE_RATIO;
    // Practice right after the theory, easiest first. The skill the lab lists first is what it is about.
    const labs = allNodes.filter((node) => node.kind === 'lab' && !used.has(node.id))
      .map((node) => ({ node, at: getLab(node.id.slice(4))!.skills.indexOf(gap.id) }))
      .filter((item) => item.at >= 0)
      .sort((a, b) => a.node.tier - b.node.tier || a.at - b.at)
      .slice(0, prove ? 1 : LABS_PER_GAP);
    return [...step(`track:${gap.id}`, prove ? 'prove' : 'full'), ...labs.flatMap(({ node }) => step(node.id))];
  };

  const foundation = gaps.filter((gap) => tier(gap.id) === 0).flatMap(study);
  const core = gaps.filter((gap) => tier(gap.id) > 0).flatMap(study);
  // Projects made for this role first (it is the first one they list), the smaller before the bigger.
  const proof = realChallenges.filter((item) => item.roles.includes(choice.to))
    .sort((a, b) => a.roles.indexOf(choice.to) - b.roles.indexOf(choice.to) || a.tier - b.tier)
    .slice(0, CHALLENGES).sort((a, b) => a.tier - b.tier).flatMap((item) => step(`challenge:${item.id}`));
  const market = to.target.certifications.slice(0, 1).flatMap((id) => step(`track:${id}`));
  const phases = ([['foundation', foundation], ['core', core], ['proof', proof], ['market', market]] as [PhaseId, PlanStep[]][])
    .map(([id, steps]) => ({ id, steps, hours: steps.reduce((sum, item) => sum + item.hours, 0) }))
    .filter((phase) => phase.steps.length || phase.id === 'market');
  return { transfers: all.filter((item) => item.need - item.have <= NOISE), gaps, phases, hours: phases.reduce((sum, phase) => sum + phase.hours, 0) };
}

/** Six study days a week: one day of rest keeps the pace realistic. */
export const weeksFor = (hours: number, minutesPerDay: number): number => Math.max(1, Math.ceil((hours * 60) / (minutesPerDay * 6)));
