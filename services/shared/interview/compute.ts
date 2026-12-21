// What the practice history says about each skill. Newer rounds weigh more than older ones.

import { skillAreas } from './skills';

export interface SkillScore { id: string; score: number; note?: string }
/** One finished piece of practice and what it showed. */
export interface SkillRound {
  at: string;
  source: 'interview' | 'project' | 'dsa' | 'track' | 'lab';
  title: string;
  scores: SkillScore[];
}

export type SkillStatus = 'strong' | 'slipping' | 'hidden' | 'developing' | 'untested';

export interface SkillState {
  /** 0 to 100, or null without evidence. */
  score: number | null;
  /** Change brought by the latest round that touched it. */
  delta: number | null;
  status: SkillStatus;
  note?: string;
  rounds: { at: string; source: SkillRound['source']; title: string; score: number }[];
}

export const STRONG = 70;
const SLIP = -5;
const DECAY = 0.7;

function weighted(scores: number[]): number {
  let total = 0;
  let weights = 0;
  scores.forEach((score, index) => {
    const weight = DECAY ** (scores.length - 1 - index);
    total += score * weight;
    weights += weight;
  });
  return Math.round(total / weights);
}

export function computeSkills(rounds: SkillRound[]): Record<string, SkillState> {
  const ordered = [...rounds].sort((a, b) => a.at.localeCompare(b.at));
  return Object.fromEntries(skillAreas.flatMap((area) => area.skills).map(({ id }) => {
    const seen = ordered.flatMap((round) => round.scores.filter((item) => item.id === id).map((item) => ({ ...item, at: round.at, source: round.source, title: round.title })));
    if (!seen.length) return [id, { score: null, delta: null, status: 'untested', rounds: [] } satisfies SkillState];
    const values = seen.map((item) => item.score);
    const score = weighted(values);
    const delta = values.length > 1 ? score - weighted(values.slice(0, -1)) : null;
    const status: SkillStatus = delta !== null && delta <= SLIP ? 'slipping' : score >= STRONG ? (values.length === 1 ? 'hidden' : 'strong') : 'developing';
    return [id, { score, delta, status, note: seen.at(-1)!.note, rounds: seen.map(({ at, source, title, score: value }) => ({ at, source, title, score: value })) } satisfies SkillState];
  }));
}

/** The average over the skills with evidence, with the average of their latest changes. */
export function summarise(states: SkillState[]): { score: number | null; delta: number | null; tested: number } {
  const tested = states.filter((state) => state.score !== null);
  if (!tested.length) return { score: null, delta: null, tested: 0 };
  const average = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  const deltas = tested.flatMap((state) => (state.delta === null ? [] : [state.delta]));
  return { score: average(tested.map((state) => state.score!)), delta: deltas.length ? average(deltas) : null, tested: tested.length };
}
