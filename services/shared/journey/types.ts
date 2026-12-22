import type { BadgeStats } from './badges';
import type { Day, LevelProgress, NodeKind, StreakView } from './rules';

// The shapes the journey API sends. Dates are local calendar dates ("2026-12-22") in the learner's timezone.

export interface JourneyProfile {
  /** Has chosen goals and a daily time goal. */
  onboarded: boolean;
  goals: string[];
  dailyGoalMinutes: number;
  timeZone: string;
}

export interface JourneyToday {
  date: string;
  studySeconds: number;
  goalSeconds: number;
  xp: number;
  met: boolean;
}

export interface JourneyBadge { code: string; unlockedAt: string }

export interface JourneyState {
  profile: JourneyProfile;
  today: JourneyToday;
  level: LevelProgress;
  streak: StreakView;
  stats: BadgeStats;
  badges: JourneyBadge[];
  /** The last seven days, oldest first, ending today. */
  week: Day[];
  /** Ids ("track:x") of the content already paid, so a screen can tell what is new. */
  completed: string[];
}

/** Something that just happened and deserves a celebration. */
export type Celebration =
  | { type: 'goal-met'; streak: number }
  | { type: 'level-up'; level: number }
  | { type: 'badge'; code: string }
  | { type: 'node'; id: string; xp: number };

export interface JourneyUpdate {
  state: JourneyState;
  celebrations: Celebration[];
}

export interface CompletedNode { id: string; kind: NodeKind; tier?: number }

export interface JourneyEvent { id: string; source: 'node' | 'time' | 'goal'; sourceId: string; xp: number; at: string; date: string }

export interface JourneyHistory {
  days: Day[];
  events: JourneyEvent[];
}
