// Labs that change on every attempt. A lab declares `vary`, which rebuilds its machines and missions from a seed;
// ids of missions and checks must not change between variants, because stored results are keyed by them.
import type { LabDefinition } from './types';

export interface Random {
  /** Integer from min to max, both included. */
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  /** `count` different items, in random order. */
  sample<T>(items: readonly T[], count: number): T[];
}

/** The same seed always gives the same sequence. */
export function seeded(seed: string): Random {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const sample = <T>(items: readonly T[], count: number) => {
    const rest = [...items];
    return Array.from({ length: Math.min(count, rest.length) }, () => rest.splice(int(0, rest.length - 1), 1)[0]);
  };
  return { int, sample, pick: (items) => items[int(0, items.length - 1)] };
}

/** The lab of one attempt. Labs without variation are returned as they are. */
export function instantiate(lab: LabDefinition, seed: string): LabDefinition {
  return lab.vary ? { ...lab, ...lab.vary(seeded(`${lab.slug}:${seed}`)) } : lab;
}
