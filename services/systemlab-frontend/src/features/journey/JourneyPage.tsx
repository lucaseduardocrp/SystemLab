import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, History, Map as MapIcon, Settings2, Timer, TrendingUp, Trophy } from 'lucide-react';
import { nextBadge } from '@shared/journey/badges';
import { nodeXp } from '@shared/journey/rules';
import { goalDef, TRANSITION_GOAL } from '@shared/journey/goals';
import type { Locale } from '@shared/i18n/locale';
import { ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { messages as careerMessages } from '../career/messages';
import { buildPlan } from '../career/plan';
import { loadTransition } from '../career/records';
import { NextSteps } from '../study/NextSteps';
import { useJourney } from './JourneyProvider';
import { HistoryTab, ProgressTab } from './ProgressTabs';
import { TrailMap, trailItems, kindColors, kindIcons } from './TrailMap';
import { messages } from './messages';
import { buildTrail, nodeProgress, type TrailNode } from './nodes';

type Tab = 'trail' | 'progress' | 'history';

export const levelTitle = (titles: string[], tier: number): string => titles[Math.min(tier, titles.length - 1)];

export function JourneyPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const { state, history, error } = useJourney();
  const [tab, setTab] = useState<Tab>('trail');

  const goalsKey = state?.profile.goals.join(',') ?? '';
  const hasTransition = goalsKey.split(',').includes(TRANSITION_GOAL);
  const transition = useAsync(async () => (hasTransition ? loadTransition() : null), [hasTransition]);
  const steps = useMemo(() => (transition.data ? buildPlan(transition.data, transition.data.baseline).phases.flatMap((phase) => phase.steps.map((step) => step.node)) : []), [transition.data]);
  const planned = useMemo(() => buildTrail(goalsKey ? goalsKey.split(',') : [], steps), [goalsKey, steps]);
  const titleOf = (id: string) => (id === TRANSITION_GOAL ? careerMessages[locale].goalTitle : goalDef(id)?.title[locale]);
  const earned = useMemo(() => new Set(state?.badges.map((badge) => badge.code)), [state?.badges]);

  if (!state) return <div className="container page">{error ? <ErrorState message={error} /> : <PageLoading />}</div>;

  const progressOf = (node: TrailNode) => (history ? nodeProgress(node, history) : state.completed.includes(node.id) ? 1 : 0);
  // What is finished comes first, so the path reads: done, you are here, what is ahead (each part keeps its order).
  const trail = [...planned.filter((node) => progressOf(node) >= 1), ...planned.filter((node) => progressOf(node) < 1)];
  const items = trailItems(trail, progressOf, earned);
  const finished = trail.filter((node) => progressOf(node) >= 1).length;
  const { today, streak, level } = state;
  const minutes = Math.floor(today.studySeconds / 60);
  const goalMinutes = Math.round(today.goalSeconds / 60);
  const left = Math.max(0, goalMinutes - minutes);
  const dayBadge = nextBadge('days', state.stats.days);
  const recommendations = recommend(trail, progressOf, state.profile.goals, left, steps);

  const tabs: { id: Tab; label: string; icon: typeof MapIcon }[] = [{ id: 'trail', label: m.tabs.trail, icon: MapIcon }, { id: 'progress', label: m.tabs.progress, icon: TrendingUp }, { id: 'history', label: m.tabs.history, icon: History }];

  return (
    <div className="container page journey" data-testid="journey">
      <header className="page-header journey-head">
        <div>
          <p className="eyebrow">{m.eyebrow}</p>
          <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
          <p className="hero-lead">{m.lead}</p>
        </div>
        <Link to="/journey/setup" className="btn btn-ghost btn-sm"><Settings2 size={14} />{m.adjust}</Link>
      </header>

      <div className="stat-cards">
        <div className="panel stat-card" data-testid="stat-streak">
          <Flame size={20} className={streak.current > 0 ? 'stat-hot' : ''} />
          <strong>{streak.current}</strong><span>{m.stats.streak}</span>
          {streak.freezes > 0 && <small title={m.freezeHint}>{m.freezes(streak.freezes)}</small>}
        </div>
        <div className="panel stat-card" data-testid="stat-today">
          <Timer size={20} />
          <strong>{m.stats.todayValue(minutes, goalMinutes)}</strong><span>{m.stats.today}</span>
          <span className="meter"><i style={{ width: `${Math.min(100, Math.round((today.studySeconds / today.goalSeconds) * 100))}%` }} /></span>
        </div>
        <div className="panel stat-card" data-testid="stat-level">
          <Trophy size={20} />
          <strong>{m.levelName(level.level, levelTitle(m.levelTitles, level.titleTier))}</strong><span>{m.stats.xp(level.xpIntoLevel, level.xpForNext)}</span>
          <span className="meter"><i style={{ width: `${Math.round((level.xpIntoLevel / level.xpForNext) * 100)}%` }} /></span>
        </div>
      </div>

      <div className={`panel journey-banner${today.met ? ' met' : streak.atRisk ? ' risk' : ''}`} data-testid="journey-banner">
        <Trophy size={18} />
        <div>
          <strong>{today.met ? m.goalMet : streak.atRisk ? m.atRisk(left) : m.nextBadge}</strong>
          {!today.met && !streak.atRisk && <p className="muted small">{dayBadge ? m.nextBadgeDays(dayBadge.threshold - state.stats.days, dayBadge.threshold) : m.allBadges}</p>}
        </div>
      </div>

      <div className="segmented journey-tabs" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={14} />{label}</button>
        ))}
      </div>

      {tab === 'trail' && (
        <>
          {hasTransition && <Link to="/journey/transition" className="btn btn-primary btn-sm" data-testid="open-transition">{careerMessages[locale].title}</Link>}
          <NextSteps />
          {trail.length === 0 && <p className="muted">{m.trailEmpty}</p>}
          {recommendations.length > 0 && (
            <section aria-label={m.recommended}>
              <h2 className="section-title">{m.recommended}</h2>
              <div className="card-grid">
                {recommendations.map(({ node, reason }) => {
                  const Icon = kindIcons[node.kind];
                  return (
                    <Link key={node.id} to={node.route} className="panel card-link" data-testid="recommendation">
                      <header><h3>{node.title[locale]}</h3><Icon size={20} style={{ color: kindColors[node.kind] }} /></header>
                      <p className="muted small">{reason(m, locale)}</p>
                      <footer><span className="mono-dim">{m.kinds[node.kind]} · {m.reward(nodeXp(node.kind, node.tier))} · {m.minutes(node.minutes)}</span></footer>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
          {trail.length > 0 && (
            <>
              <h2 className="section-title">{state.profile.goals.map(titleOf).filter(Boolean).join(' · ')} <span className="mono-dim">{m.progressOf(finished, trail.length)}</span></h2>
              {finished === trail.length && <p className="muted">{m.trailDone}</p>}
              <TrailMap items={items} />
            </>
          )}
        </>
      )}
      {tab === 'progress' && <ProgressTab state={state} />}
      {tab === 'history' && <HistoryTab />}
    </div>
  );
}

type Copy = (typeof messages)['pt-BR'];
type Reason = (copy: Copy, locale: Locale) => string;

/** Up to three suggestions: what was started, the next step of each goal, and something short if little time is left today. */
function recommend(trail: TrailNode[], progress: (node: TrailNode) => number, goals: string[], minutesLeft: number, transition: TrailNode[]): { node: TrailNode; reason: Reason }[] {
  const picks: { node: TrailNode; reason: Reason }[] = [];
  const add = (node: TrailNode | undefined, reason: Reason) => { if (node && picks.length < 3 && !picks.some((pick) => pick.node.id === node.id)) picks.push({ node, reason }); };
  add(trail.find((node) => progress(node) > 0 && progress(node) < 1), (copy) => copy.recReasons.inProgress);
  for (const goal of goals) {
    if (goal === TRANSITION_GOAL) {
      add(transition.find((node) => progress(node) < 1), (copy, locale) => copy.recReasons.next(careerMessages[locale].goalTitle));
      continue;
    }
    const category = goalDef(goal)?.categories;
    add(trail.find((node) => progress(node) < 1 && category?.includes(node.category)), (copy, locale) => copy.recReasons.next(goalDef(goal)?.title[locale] ?? goal));
  }
  if (minutesLeft > 0) add(trail.filter((node) => progress(node) < 1 && node.minutes <= Math.max(minutesLeft, 20)).sort((a, b) => a.minutes - b.minutes)[0], (copy) => copy.recReasons.quick);
  return picks;
}
