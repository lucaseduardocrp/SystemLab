import { Injectable } from '@nestjs/common';
import { earnedBadges, type BadgeStats } from '../../../shared/journey/badges';
import { MAX_GOALS, isGoalId } from '../../../shared/journey/goals';
import {
  GOAL_MET_XP, HEARTBEAT_FIRST_SECONDS, HEARTBEAT_MAX_SECONDS, MAX_STUDY_SECONDS_PER_DAY,
  addDays, computeStreak, dayMet, isValidGoalMinutes, isValidTimeZone, levelFor, localDate, nodeXp, timeXp,
  type Day,
} from '../../../shared/journey/rules';
import type {
  Celebration, CompletedNode, JourneyEvent, JourneyHistory, JourneyProfile, JourneyState, JourneyUpdate,
} from '../../../shared/journey/types';
import { localized } from '../../../shared/i18n/locale';
import { AppError } from '../errors/app-error';
import { PostgresService } from '../persistence/postgres.service';

interface ProfileRow { onboarded: boolean; daily_goal_minutes: number; time_zone: string; last_heartbeat_at: Date | null }
interface DayRow { local_date: string; study_seconds: number; goal_seconds: number }

export interface ProfileUpdate { goals?: string[]; dailyGoalMinutes?: number; timeZone?: string }

const MIN_BEAT_GAP_SECONDS = 5;
const MAX_SYNC_NODES = 400;

const invalid = (pt: string, en: string) => new AppError(422, 'VALIDATION_ERROR', localized(pt, en));

/** The study journey of one user: goals, time on task, XP, levels, streak and badges. The server is the authority. */
@Injectable()
export class JourneyService {
  constructor(private readonly db: PostgresService) {}

  // ── Reading ─────────────────────────────────────────────────────────────

  private async profile(userId: string): Promise<ProfileRow> {
    await this.db.query('INSERT INTO journey_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [userId]);
    const { rows } = await this.db.query<ProfileRow>('SELECT onboarded, daily_goal_minutes, time_zone, last_heartbeat_at FROM journey_profiles WHERE user_id = $1', [userId]);
    return rows[0];
  }

  private async dayMap(userId: string, since?: string): Promise<Record<string, Day>> {
    const activity = await this.db.query<DayRow>('SELECT local_date, study_seconds, goal_seconds FROM journey_daily_activity WHERE user_id = $1 AND ($2::text IS NULL OR local_date >= $2)', [userId, since ?? null]);
    const xp = await this.db.query<{ local_date: string; xp: number }>('SELECT local_date, sum(xp)::int AS xp FROM journey_xp_events WHERE user_id = $1 AND ($2::text IS NULL OR local_date >= $2) GROUP BY local_date', [userId, since ?? null]);
    const days: Record<string, Day> = {};
    for (const row of activity.rows) days[row.local_date] = { date: row.local_date, studySeconds: row.study_seconds, goalSeconds: row.goal_seconds, xp: 0 };
    for (const row of xp.rows) {
      days[row.local_date] ??= { date: row.local_date, studySeconds: 0, goalSeconds: 0, xp: 0 };
      days[row.local_date].xp = row.xp;
    }
    return days;
  }

  private async snapshot(userId: string, profile?: ProfileRow): Promise<JourneyState> {
    const row = profile ?? await this.profile(userId);
    const timeZone = row.time_zone;
    const today = localDate(new Date(), timeZone);
    const goalSeconds = row.daily_goal_minutes * 60;

    const [days, goals, total, nodes, badges] = await Promise.all([
      this.dayMap(userId),
      this.db.query<{ goal_id: string }>('SELECT goal_id FROM journey_goals WHERE user_id = $1 ORDER BY position', [userId]),
      this.db.query<{ xp: number }>('SELECT coalesce(sum(xp), 0)::int AS xp FROM journey_xp_events WHERE user_id = $1', [userId]),
      this.db.query<{ source_id: string }>("SELECT source_id FROM journey_xp_events WHERE user_id = $1 AND source = 'node'", [userId]),
      this.db.query<{ code: string; unlocked_at: Date }>('SELECT code, unlocked_at FROM journey_badges WHERE user_id = $1 ORDER BY unlocked_at, code', [userId]),
    ]);

    const todayRow = days[today];
    const todayView = { date: today, studySeconds: todayRow?.studySeconds ?? 0, goalSeconds: todayRow?.goalSeconds || goalSeconds, xp: todayRow?.xp ?? 0 };
    const streak = computeStreak(days, today);
    const level = levelFor(total.rows[0].xp);
    const stats: BadgeStats = {
      days: Object.values(days).filter((day) => dayMet(day)).length,
      streak: streak.longest,
      nodes: nodes.rows.length,
      level: level.level,
    };
    const week = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6)).map((date): Day => ({ date, studySeconds: days[date]?.studySeconds ?? 0, xp: days[date]?.xp ?? 0, goalSeconds: days[date]?.goalSeconds || goalSeconds }));
    const profileView: JourneyProfile = { onboarded: row.onboarded, goals: goals.rows.map((goal) => goal.goal_id), dailyGoalMinutes: row.daily_goal_minutes, timeZone };
    return {
      profile: profileView,
      today: { ...todayView, met: dayMet(todayView) },
      level, streak, stats,
      badges: badges.rows.map((badge) => ({ code: badge.code, unlockedAt: badge.unlocked_at.toISOString() })),
      week,
      completed: nodes.rows.map((node) => node.source_id),
    };
  }

  async getState(userId: string): Promise<JourneyState> {
    return this.snapshot(userId);
  }

  async history(userId: string, days: number): Promise<JourneyHistory> {
    const profile = await this.profile(userId);
    const since = addDays(localDate(new Date(), profile.time_zone), -Math.max(1, Math.min(days, 366)) + 1);
    const map = await this.dayMap(userId, since);
    const events = await this.db.query<{ id: string; source: JourneyEvent['source']; source_id: string; xp: number; created_at: Date; local_date: string }>(
      'SELECT id::text, source, source_id, xp, created_at, local_date FROM journey_xp_events WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 60', [userId]);
    return {
      days: Object.values(map).sort((a, b) => a.date.localeCompare(b.date)),
      events: events.rows.map((event) => ({ id: event.id, source: event.source, sourceId: event.source_id, xp: event.xp, at: event.created_at.toISOString(), date: event.local_date })),
    };
  }

  // ── Changing ────────────────────────────────────────────────────────────

  async updateProfile(userId: string, input: ProfileUpdate): Promise<JourneyUpdate> {
    const current = await this.profile(userId);
    const before = await this.snapshot(userId, current);

    if (input.goals) {
      const goals = [...new Set(input.goals)];
      if (!goals.every(isGoalId)) throw invalid('Objetivo desconhecido.', 'Unknown goal.');
      if (goals.length < 1 || goals.length > MAX_GOALS) throw invalid(`Escolha de 1 a ${MAX_GOALS} objetivos.`, `Choose 1 to ${MAX_GOALS} goals.`);
      await this.db.query('DELETE FROM journey_goals WHERE user_id = $1', [userId]);
      for (const [position, goal] of goals.entries()) await this.db.query('INSERT INTO journey_goals (user_id, goal_id, position) VALUES ($1, $2, $3)', [userId, goal, position]);
    }
    if (input.dailyGoalMinutes !== undefined && !isValidGoalMinutes(input.dailyGoalMinutes)) throw invalid('Meta diária inválida.', 'Invalid daily goal.');
    if (input.timeZone !== undefined && !isValidTimeZone(input.timeZone)) throw invalid('Fuso horário desconhecido.', 'Unknown time zone.');

    const minutes = input.dailyGoalMinutes ?? current.daily_goal_minutes;
    const timeZone = input.timeZone ?? current.time_zone;
    await this.db.query(
      'UPDATE journey_profiles SET daily_goal_minutes = $2, time_zone = $3, onboarded = onboarded OR $4, updated_at = now() WHERE user_id = $1',
      [userId, minutes, timeZone, Boolean(input.goals)],
    );
    // Today follows the current choice; days that are over keep the goal they had.
    const today = localDate(new Date(), timeZone);
    await this.db.query('UPDATE journey_daily_activity SET goal_seconds = $3 WHERE user_id = $1 AND local_date = $2', [userId, today, minutes * 60]);
    await this.settleDay(userId, today);
    return this.finish(userId, before);
  }

  /** The page calls this every ~30 s while someone is studying. The server decides how much time that is worth. */
  async heartbeat(userId: string, timeZone?: string): Promise<JourneyUpdate> {
    let profile = await this.profile(userId);
    if (timeZone && timeZone !== profile.time_zone && isValidTimeZone(timeZone)) {
      await this.db.query('UPDATE journey_profiles SET time_zone = $2, updated_at = now() WHERE user_id = $1', [userId, timeZone]);
      profile = { ...profile, time_zone: timeZone };
    }
    const before = await this.snapshot(userId, profile);
    const now = new Date();
    const gap = profile.last_heartbeat_at ? (now.getTime() - profile.last_heartbeat_at.getTime()) / 1000 : Infinity;
    // A beat right after another adds nothing; after a pause it opens a new stretch worth a little; otherwise it adds the gap.
    const seconds = gap < MIN_BEAT_GAP_SECONDS ? 0 : gap > HEARTBEAT_MAX_SECONDS ? HEARTBEAT_FIRST_SECONDS : Math.round(gap);
    if (seconds > 0) {
      const date = localDate(now, profile.time_zone);
      await this.db.query('UPDATE journey_profiles SET last_heartbeat_at = $2 WHERE user_id = $1', [userId, now]);
      await this.db.query(
        `INSERT INTO journey_daily_activity (user_id, local_date, study_seconds, goal_seconds) VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, local_date) DO UPDATE SET study_seconds = LEAST(journey_daily_activity.study_seconds + EXCLUDED.study_seconds, $5)`,
        [userId, date, seconds, profile.daily_goal_minutes * 60, MAX_STUDY_SECONDS_PER_DAY],
      );
      await this.settleDay(userId, date);
    }
    return this.finish(userId, before);
  }

  /** Pays the XP of the study time of a day and, once, the bonus for reaching the goal. */
  private async settleDay(userId: string, date: string): Promise<void> {
    const { rows } = await this.db.query<DayRow>('SELECT local_date, study_seconds, goal_seconds FROM journey_daily_activity WHERE user_id = $1 AND local_date = $2', [userId, date]);
    const day = rows[0];
    if (!day) return;
    const minutesXp = timeXp(day.study_seconds);
    if (minutesXp > 0) {
      await this.db.query(
        `INSERT INTO journey_xp_events (user_id, source, source_id, xp, local_date) VALUES ($1, 'time', $2, $3, $2)
         ON CONFLICT (user_id, source, source_id) DO UPDATE SET xp = GREATEST(journey_xp_events.xp, EXCLUDED.xp)`,
        [userId, date, minutesXp],
      );
    }
    if (day.study_seconds >= day.goal_seconds) {
      await this.db.query("INSERT INTO journey_xp_events (user_id, source, source_id, xp, local_date) VALUES ($1, 'goal', $2, $3, $2) ON CONFLICT (user_id, source, source_id) DO NOTHING", [userId, date, GOAL_MET_XP]);
    }
  }

  /** Pays content the learner has finished. A piece of content pays once, ever. */
  async syncCompleted(userId: string, completed: CompletedNode[]): Promise<JourneyUpdate> {
    const profile = await this.profile(userId);
    const before = await this.snapshot(userId, profile);
    const today = localDate(new Date(), profile.time_zone);
    const celebrations: Celebration[] = [];
    const seen = new Set<string>();
    for (const node of completed.slice(0, MAX_SYNC_NODES)) {
      if (seen.has(node.id)) continue;
      seen.add(node.id);
      const xp = nodeXp(node.kind, node.tier);
      const inserted = await this.db.query("INSERT INTO journey_xp_events (user_id, source, source_id, xp, local_date) VALUES ($1, 'node', $2, $3, $4) ON CONFLICT (user_id, source, source_id) DO NOTHING RETURNING id", [userId, node.id, xp, today]);
      if (inserted.rows.length) celebrations.push({ type: 'node', id: node.id, xp });
    }
    return this.finish(userId, before, celebrations);
  }

  /** Compares with the state before, unlocks the badges just earned and lists what to celebrate. */
  private async finish(userId: string, before: JourneyState, extra: Celebration[] = []): Promise<JourneyUpdate> {
    const state = await this.snapshot(userId);
    const celebrations = [...extra];
    if (state.today.met && !before.today.met) celebrations.push({ type: 'goal-met', streak: state.streak.current });
    if (state.level.level > before.level.level) celebrations.push({ type: 'level-up', level: state.level.level });
    const have = new Set(state.badges.map((badge) => badge.code));
    for (const badge of earnedBadges(state.stats)) {
      if (have.has(badge.code)) continue;
      const inserted = await this.db.query<{ unlocked_at: Date }>('INSERT INTO journey_badges (user_id, code) VALUES ($1, $2) ON CONFLICT (user_id, code) DO NOTHING RETURNING unlocked_at', [userId, badge.code]);
      if (inserted.rows[0]) {
        state.badges.push({ code: badge.code, unlockedAt: inserted.rows[0].unlocked_at.toISOString() });
        celebrations.push({ type: 'badge', code: badge.code });
      }
    }
    return { state, celebrations };
  }
}
