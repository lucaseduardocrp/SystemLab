import { describe, expect, it } from 'vitest';
import { BADGES, earnedBadges, nextBadge } from '@shared/journey/badges';
import { GOALS } from '@shared/journey/goals';
import { addDays, computeStreak, dayMet, levelFor, levelThreshold, localDate, nodeXp, timeXp, type Day } from '@shared/journey/rules';
import { allNodes, buildTrail, completedNodes, nodeProgress } from './nodes';

const day = (date: string, minutes: number, goal = 10): Day => ({ date, studySeconds: minutes * 60, goalSeconds: goal * 60, xp: 0 });
const days = (...entries: Day[]) => Object.fromEntries(entries.map((entry) => [entry.date, entry]));

describe('levels and XP', () => {
  it('grows level by level', () => {
    expect(levelFor(0).level).toBe(1);
    expect(levelFor(levelThreshold(2) - 1).level).toBe(1);
    expect(levelFor(levelThreshold(2)).level).toBe(2);
    expect(levelFor(levelThreshold(11)).titleTier).toBe(2);
    const progress = levelFor(100);
    expect(progress.xpIntoLevel + (levelThreshold(progress.level)) ).toBe(100);
  });
  it('pays more for harder content and caps study-time XP', () => {
    expect(nodeXp('track')).toBe(120);
    expect(nodeXp('dsa', 2)).toBe(70);
    expect(nodeXp('dsa', 9)).toBe(70);
    expect(timeXp(59)).toBe(0);
    expect(timeXp(61)).toBe(1);
    expect(timeXp(10 * 3600)).toBe(180);
  });
});

describe('streak', () => {
  it('counts consecutive days with the goal met and today when met', () => {
    const view = computeStreak(days(day('2026-12-19', 12), day('2026-12-20', 10), day('2026-12-21', 30)), '2026-12-22');
    expect([view.current, view.goalMetToday, view.atRisk]).toEqual([3, false, true]);
    expect(computeStreak(days(day('2026-12-21', 10), day('2026-12-22', 10)), '2026-12-22').current).toBe(2);
  });
  it('breaks on a missed day, and a day short of the goal is not a day', () => {
    expect(dayMet(day('2026-12-20', 9))).toBe(false);
    const view = computeStreak(days(day('2026-12-18', 10), day('2026-12-19', 10), day('2026-12-20', 9)), '2026-12-22');
    expect([view.current, view.longest]).toEqual([0, 2]);
  });
  it('earns a freeze every 7 days and spends it on one missed day', () => {
    const week = Array.from({ length: 7 }, (_, index) => day(addDays('2026-12-01', index), 10));
    const kept = computeStreak(days(...week, day('2026-12-09', 10)), '2026-12-10');
    expect([kept.current, kept.freezes, kept.frozenDays]).toEqual([8, 0, ['2026-12-08']]); // a frozen day keeps the streak, it does not add to it
    const lost = computeStreak(days(...week), '2026-12-10');
    expect([lost.current, lost.longest, lost.freezes]).toEqual([0, 7, 0]); // day 8 frozen, day 9 missed with nothing left to spend
    expect(lost.frozenDays).toEqual(['2026-12-08']);
  });
  it('uses the goal each day had, not the current one', () => {
    expect(dayMet({ studySeconds: 600, goalSeconds: 600 })).toBe(true);
    expect(dayMet({ studySeconds: 600, goalSeconds: 1800 })).toBe(false);
  });
});

describe('dates', () => {
  it('finds the local date in a time zone', () => {
    const instant = new Date('2026-12-22T01:30:00Z');
    expect(localDate(instant, 'UTC')).toBe('2026-12-22');
    expect(localDate(instant, 'America/Sao_Paulo')).toBe('2026-12-21');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('badges', () => {
  it('unlocks by thresholds and points at the next one', () => {
    expect(earnedBadges({ days: 3, streak: 0, nodes: 0, level: 1 }).map((badge) => badge.code)).toEqual(['days:1', 'days:3']);
    expect(nextBadge('days', 3)?.threshold).toBe(5);
    expect(nextBadge('days', 1000)).toBeUndefined();
    expect(new Set(BADGES.map((badge) => badge.code)).size).toBe(BADGES.length);
  });
});

describe('the trail', () => {
  it('has unique nodes, each with a place to open', () => {
    expect(new Set(allNodes.map((node) => node.id)).size).toBe(allNodes.length);
    for (const node of allNodes) {
      expect(node.route.startsWith('/')).toBe(true);
      expect(node.tier).toBeGreaterThanOrEqual(0);
      expect(node.tier).toBeLessThanOrEqual(2);
      expect(node.id).toMatch(/^[a-z]+:[A-Za-z0-9._-]+$/);
    }
  });
  it('every goal has a path, easier steps first, and goals do not repeat content', () => {
    for (const goal of GOALS) {
      const trail = buildTrail([goal.id]);
      expect(trail.length, goal.id).toBeGreaterThan(0);
      const tiers = trail.map((node) => node.tier);
      expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    }
    const both = buildTrail(['cybersecurity', 'certifications']);
    expect(new Set(both.map((node) => node.id)).size).toBe(both.length);
  });
  it('certifications only lists exam prep modules', () => {
    for (const node of buildTrail(['certifications'])) expect(node.kind).toBe('track');
  });
  it('the main goal gets two steps for each one of the others', () => {
    const trail = buildTrail(['algorithms', 'networking']);
    const firstSix = trail.slice(0, 6).map((node) => node.category);
    expect(firstSix.filter((category) => category === 'programming').length).toBe(4);
  });
  it('reads what is done from the stored progress', () => {
    const dsa = allNodes.find((node) => node.kind === 'dsa')!;
    const history = { tracks: [], labs: [], sessions: [], projects: [], dsa: [{ id: dsa.id.slice(4), solved: true }] } as never;
    expect(nodeProgress(dsa, history)).toBe(1);
    expect(completedNodes(history).map((node) => node.id)).toEqual([dsa.id]);
    expect(nodeProgress(allNodes.find((node) => node.kind === 'lab')!, { tracks: [], labs: [], sessions: [], projects: [], dsa: [] })).toBe(0);
  });
});
