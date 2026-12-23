// The pieces of content a learner can finish ("nodes"), where each one is, whether it is done, and the order in
// which a goal walks through them. Everything here is derived from the catalogs and the stored progress.
import { coreCatalog } from '@shared/catalog/catalog';
import { realChallenges } from '@shared/challenges';
import { GOALS, goalDef, TRANSITION_GOAL } from '@shared/journey/goals';
import type { CompletedNode } from '@shared/journey/types';
import type { NodeKind } from '@shared/journey/rules';
import type { Localized } from '@shared/i18n/locale';
import { localized as l } from '@shared/i18n/locale';
import { PASS_SCORE, trackLevels, trackModules } from '@shared/tracks';
import { projectScenarios } from '@shared/projects';
import { categories, categoryDsa, categoryLabs, categoryPath, type Category } from '../categories/catalog';
import type { History } from '../categories/progress';
import { completion } from '../tracks/progress';

export interface TrailNode {
  /** "track:networks-http": unique, and what the API stores. */
  id: string;
  kind: NodeKind;
  title: Localized;
  /** 0 easy, 1 medium, 2 hard. */
  tier: number;
  category: string;
  /** Where the content is. */
  route: string;
  /** Rough minutes, to fit the daily time goal. */
  minutes: number;
}

const difficultyTier = { Easy: 0, Medium: 1, Hard: 2 } as const;
const labTier = { beginner: 0, intermediate: 1, advanced: 2 } as const;
const KIND_ORDER: Record<NodeKind, number> = { track: 0, lab: 1, project: 2, design: 3, dsa: 4, challenge: 5 };

/** Every piece of content of one subject, in the order the library lists it. */
function nodesOf(item: Category): TrailNode[] {
  const tracks = item.tracks.flatMap((id) => {
    const module = trackModules.find((entry) => entry.id === id);
    return module ? [{ id: `track:${id}`, kind: 'track' as const, title: module.title, tier: trackLevels.indexOf(module.level), category: item.id, route: `/tracks/${id}`, minutes: 15 * (module.lessons.length + 1) }] : [];
  });
  const labNodes = categoryLabs(item).map((lab) => ({ id: `lab:${lab.slug}`, kind: 'lab' as const, title: lab.title, tier: labTier[lab.difficulty], category: item.id, route: `/labs/${lab.slug}`, minutes: lab.minutes }));
  const projects = item.projects.flatMap((id) => {
    const scenario = projectScenarios.find((entry) => entry.id === id);
    return scenario ? [{ id: `project:${id}`, kind: 'project' as const, title: scenario.title, tier: difficultyTier[scenario.difficulty], category: item.id, route: categoryPath('projects', id), minutes: Object.values(scenario.minutes).reduce((sum, minutes) => sum + minutes, 0) }] : [];
  });
  const design = item.design.flatMap((id) => {
    const problem = coreCatalog.problems.find((entry) => entry.id === id);
    return problem ? [{ id: `design:${id}`, kind: 'design' as const, title: l(problem.title, problem.title), tier: difficultyTier[problem.difficulty], category: item.id, route: `/problems/${id}`, minutes: problem.estimatedMinutes }] : [];
  });
  const dsa = categoryDsa(item).map((problem) => ({ id: `dsa:${problem.id}`, kind: 'dsa' as const, title: problem.title, tier: difficultyTier[problem.difficulty], category: item.id, route: `/dsa/${problem.id}`, minutes: 20 }));
  const challenges = realChallenges.filter((entry) => entry.category === item.id).map((entry) => ({ id: `challenge:${entry.id}`, kind: 'challenge' as const, title: entry.title, tier: entry.tier, category: item.id, route: `/challenges/${entry.id}`, minutes: entry.hours * 60 }));
  return [...tracks, ...labNodes, ...projects, ...design, ...dsa, ...challenges];
}

/** Every node of the library, once. */
export const allNodes: TrailNode[] = (() => {
  const seen = new Set<string>();
  return categories.flatMap(nodesOf).filter((node) => !seen.has(node.id) && seen.add(node.id));
})();

export const nodeById = (id: string): TrailNode | undefined => allNodes.find((node) => node.id === id);

// ── Progress ──────────────────────────────────────────────────────────────

/** How much of a node is done, 0 to 1. */
export function nodeProgress(node: TrailNode, history: History): number {
  const ref = node.id.slice(node.id.indexOf(':') + 1);
  switch (node.kind) {
    case 'track': {
      const module = trackModules.find((entry) => entry.id === ref);
      return module ? completion(module, history.tracks.find((entry) => entry.id === ref)) / 100 : 0;
    }
    case 'lab': return Number(history.labs.some((attempt) => attempt.labSlug === ref && attempt.score >= PASS_SCORE));
    case 'design': return Number(history.sessions.some((session) => session.problemId === ref && (session.bestScore ?? 0) >= PASS_SCORE));
    case 'project': return Number(history.projects.some((round) => round.scenarioId === ref && round.report));
    case 'challenge': return Number((history.challenges ?? []).some((run) => run.challengeId === ref && run.assessment));
    case 'dsa': return Number(history.dsa.some((entry) => entry.id === ref && entry.solved));
  }
}

/** Everything finished, to be paid once by the server. */
export function completedNodes(history: History): CompletedNode[] {
  return allNodes.filter((node) => nodeProgress(node, history) >= 1).map((node) => ({ id: node.id, kind: node.kind, tier: node.tier }));
}

// ── The trail ─────────────────────────────────────────────────────────────

/** The nodes a goal walks through: easier first, and within a level tracks, labs, projects, design and algorithms. */
function goalNodes(goalId: string): TrailNode[] {
  const goal = goalDef(goalId);
  if (!goal) return [];
  const wanted = new Set(goal.categories);
  const certified = new Set(trackModules.filter((module) => module.certifications?.length).map((module) => `track:${module.id}`));
  return allNodes
    .filter((node) => wanted.has(node.category) && (!goal.certificationsOnly || certified.has(node.id)))
    .map((node, index) => ({ node, index }))
    .sort((a, b) => a.node.tier - b.node.tier || KIND_ORDER[a.node.kind] - KIND_ORDER[b.node.kind] || a.index - b.index)
    .map((entry) => entry.node);
}

/**
 * One path for all the goals chosen: the first goal (the main one) gets two steps for every one of the others,
 * and a piece of content that serves two goals appears once. A career transition brings its own steps.
 */
export function buildTrail(goalIds: string[], transition: TrailNode[] = []): TrailNode[] {
  const lists = goalIds.map((id, index) => ({ nodes: id === TRANSITION_GOAL ? transition : goalNodes(id), weight: index === 0 ? 2 : 1 }));
  const seen = new Set<string>();
  const trail: TrailNode[] = [];
  const cursors = lists.map(() => 0);
  let remaining = true;
  while (remaining) {
    remaining = false;
    lists.forEach((list, index) => {
      for (let taken = 0; taken < list.weight; ) {
        const node = list.nodes[cursors[index]++];
        if (!node) break;
        remaining = true;
        if (seen.has(node.id)) continue;
        seen.add(node.id);
        trail.push(node);
        taken++;
      }
      if (cursors[index] < list.nodes.length) remaining = true;
    });
  }
  return trail;
}

export const goalTitleOf = (id: string): Localized => goalDef(id)?.title ?? l(id, id);
export const goalCount = GOALS.length;
