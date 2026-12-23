// The rules of the study journey: what study is worth in XP, how levels grow, and how the daily goal and the
// streak ("ofensiva") work. Pure functions, shared by the API (which is the authority) and the screens (which only
// display). Nothing here reads a clock or a database.

/** Daily study goals a learner can choose, in minutes. */
export const GOAL_MINUTES_OPTIONS = [10, 20, 30, 45, 60, 90] as const;
export const DEFAULT_GOAL_MINUTES = 30;
export const isValidGoalMinutes = (minutes: number): boolean => (GOAL_MINUTES_OPTIONS as readonly number[]).includes(minutes);

/** What finishing a piece of content is worth. A harder one (tier 1 or 2) adds a bonus. */
export type NodeKind = 'track' | 'lab' | 'project' | 'design' | 'dsa' | 'challenge';
export const NODE_KINDS: readonly NodeKind[] = ['track', 'lab', 'project', 'design', 'dsa', 'challenge'];
export const NODE_XP: Record<NodeKind, number> = { track: 120, lab: 100, project: 90, design: 80, dsa: 40, challenge: 250 };
export const TIER_BONUS_XP = 15;
export const MAX_TIER = 2;
export const nodeXp = (kind: NodeKind, tier = 0): number => NODE_XP[kind] + TIER_BONUS_XP * Math.max(0, Math.min(Math.trunc(tier), MAX_TIER));

/** Study time pays 1 XP per full minute, up to a limit per day; reaching the daily goal pays a bonus. */
export const XP_PER_STUDY_MINUTE = 1;
export const MAX_TIME_XP_PER_DAY = 180;
export const GOAL_MET_XP = 25;
export const timeXp = (studySeconds: number): number => Math.min(MAX_TIME_XP_PER_DAY, Math.floor(Math.max(0, studySeconds) / 60) * XP_PER_STUDY_MINUTE);

/** The longest stretch of study one heartbeat can add, and the most a day can hold (nobody studies 20 hours). */
export const HEARTBEAT_MAX_SECONDS = 75;
export const HEARTBEAT_FIRST_SECONDS = 15;
export const MAX_STUDY_SECONDS_PER_DAY = 10 * 3600;

// ── Levels ────────────────────────────────────────────────────────────────

/** XP needed in total to reach level n (level 1 needs none): round(40 * (n-1)^1.6). */
export function levelThreshold(n: number): number {
  return n <= 1 ? 0 : Math.round(40 * Math.pow(n - 1, 1.6));
}

export interface LevelProgress {
  level: number;
  xpTotal: number;
  xpIntoLevel: number;
  /** XP between this level and the next. */
  xpForNext: number;
  /** Levels are grouped five by five; each group has a title. */
  titleTier: number;
}

export function levelFor(xp: number): LevelProgress {
  const total = Math.max(0, Math.trunc(xp));
  let level = 1;
  while (levelThreshold(level + 1) <= total) level++;
  const base = levelThreshold(level);
  return { level, xpTotal: total, xpIntoLevel: total - base, xpForNext: levelThreshold(level + 1) - base, titleTier: Math.floor((level - 1) / 5) };
}

// ── Days and the streak ───────────────────────────────────────────────────

export const DATE_LAYOUT = /^\d{4}-\d{2}-\d{2}$/;

/** The calendar date ("2026-12-22") of an instant in a timezone. An unknown timezone falls back to UTC. */
export function localDate(at: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
  } catch {
    return at.toISOString().slice(0, 10);
  }
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || timeZone.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function addDays(date: string, n: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  parsed.setUTCDate(parsed.getUTCDate() + n);
  return parsed.toISOString().slice(0, 10);
}

/** What a learner did on one local date. `goalSeconds` is the goal that applied to that day. */
export interface Day {
  date: string;
  studySeconds: number;
  goalSeconds: number;
  xp: number;
}
export const dayMet = (day: Pick<Day, 'studySeconds' | 'goalSeconds'> | undefined): boolean => Boolean(day && day.goalSeconds > 0 && day.studySeconds >= day.goalSeconds);

/** A freeze is earned for every 7 days of streak (at most 2 held) and covers one missed day. */
export const FREEZE_CAP = 2;
export const FREEZE_EVERY = 7;

export interface StreakView {
  current: number;
  longest: number;
  freezes: number;
  goalMetToday: boolean;
  /** There is a streak to lose and today's goal is not met yet. */
  atRisk: boolean;
  /** Days a freeze kept the streak alive. */
  frozenDays: string[];
}

/** Replays the days up to yesterday, then adds today. A missed day spends a freeze if there is one, else breaks the streak. */
export function computeStreak(days: Record<string, Day>, today: string): StreakView {
  const met = (date: string) => dayMet(days[date]);
  const first = Object.keys(days).filter((date) => date < today && met(date)).sort()[0];
  let current = 0;
  let longest = 0;
  let freezes = 0;
  const frozenDays: string[] = [];
  const earn = () => { if (current % FREEZE_EVERY === 0) freezes = Math.min(freezes + 1, FREEZE_CAP); };

  if (first) {
    for (let date = first; date < today; date = addDays(date, 1)) {
      if (met(date)) {
        current++;
        longest = Math.max(longest, current);
        earn();
      } else if (current > 0 && freezes > 0) {
        freezes--;
        frozenDays.push(date);
      } else if (current > 0) {
        current = 0;
      }
    }
  }
  const goalMetToday = met(today);
  if (goalMetToday) {
    current++;
    longest = Math.max(longest, current);
    earn();
  }
  return { current, longest, freezes, goalMetToday, atRisk: !goalMetToday && current > 0, frozenDays };
}
