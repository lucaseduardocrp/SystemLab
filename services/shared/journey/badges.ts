// Badges ("selos"). Each one is earned by reaching a number; the screens name them from `kind` and `threshold`.

export type BadgeKind = 'days' | 'streak' | 'nodes' | 'level';

export interface BadgeDef {
  code: string;
  kind: BadgeKind;
  threshold: number;
}

const series = (kind: BadgeKind, thresholds: number[]): BadgeDef[] => thresholds.map((threshold) => ({ code: `${kind}:${threshold}`, kind, threshold }));

export const BADGES: readonly BadgeDef[] = [
  ...series('days', [1, 3, 5, 7, 10, 14, 21, 30, 50, 75, 100, 150, 200, 365]),
  ...series('streak', [3, 7, 14, 30, 60, 100]),
  ...series('nodes', [1, 5, 10, 25, 50, 100]),
  ...series('level', [5, 10, 20]),
];

/** The numbers badges are earned by. */
export interface BadgeStats {
  /** Days on which the daily goal was met, in total. */
  days: number;
  /** The longest streak ever. */
  streak: number;
  /** Pieces of content finished. */
  nodes: number;
  level: number;
}

export const earnedBadges = (stats: BadgeStats): BadgeDef[] => BADGES.filter((badge) => stats[badge.kind] >= badge.threshold);

/** The closest badge of a kind that is not earned yet. */
export function nextBadge(kind: BadgeKind, value: number): BadgeDef | undefined {
  return BADGES.filter((badge) => badge.kind === kind && badge.threshold > value).sort((a, b) => a.threshold - b.threshold)[0];
}
