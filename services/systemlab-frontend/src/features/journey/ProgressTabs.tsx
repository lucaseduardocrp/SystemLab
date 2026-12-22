import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Medal } from 'lucide-react';
import { BADGES, type BadgeKind } from '@shared/journey/badges';
import { dayMet, type Day } from '@shared/journey/rules';
import type { JourneyState } from '@shared/journey/types';
import { ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { journeyApi } from './api';
import { messages } from './messages';
import { nodeById } from './nodes';

const KINDS: BadgeKind[] = ['days', 'streak', 'nodes', 'level'];
const pad = (value: number) => String(value).padStart(2, '0');

/** The days of the learner, by date. The history is read again whenever XP or study time changes. */
function useDays(version: string) {
  return useAsync(() => journeyApi.history(366), [version]);
}

function MonthCalendar({ days, today }: { days: Record<string, Day>; today: string }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [cursor, setCursor] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 }));
  const first = new Date(Date.UTC(cursor.year, cursor.month, 1));
  const length = new Date(Date.UTC(cursor.year, cursor.month + 1, 0)).getUTCDate();
  const cells = [...Array<null>(first.getUTCDay()).fill(null), ...Array.from({ length }, (_, index) => index + 1)];
  const shift = (by: number) => setCursor(({ year, month }) => { const next = new Date(Date.UTC(year, month + by, 1)); return { year: next.getUTCFullYear(), month: next.getUTCMonth() }; });
  const prefix = `${cursor.year}-${pad(cursor.month + 1)}`;
  const met = Object.values(days).filter((day) => day.date.startsWith(prefix) && dayMet(day)).length;
  return (
    <div className="panel calendar" data-testid="calendar">
      <header>
        <button type="button" className="icon-btn" aria-label={m.calendarPrev} onClick={() => shift(-1)}><ChevronLeft size={14} /></button>
        <strong>{new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first)}</strong>
        <button type="button" className="icon-btn" aria-label={m.calendarNext} onClick={() => shift(1)}><ChevronRight size={14} /></button>
      </header>
      <div className="calendar-grid">
        {m.weekdays.map((name, index) => <span key={index} className="calendar-weekday">{name}</span>)}
        {cells.map((value, index) => {
          if (value === null) return <span key={`blank-${index}`} />;
          const date = `${prefix}-${pad(value)}`;
          const day = days[date];
          const done = dayMet(day);
          const title = m.dayTitle(date, Math.floor((day?.studySeconds ?? 0) / 60), Math.round((day?.goalSeconds ?? 0) / 60), done);
          return <span key={date} title={title} className={`calendar-day${done ? ' met' : day?.studySeconds ? ' some' : ''}${date === today ? ' today' : ''}`}>{pad(value)}</span>;
        })}
      </div>
      <footer className="mono-dim">{m.monthProgress}: {met}</footer>
    </div>
  );
}

export function ProgressTab({ state }: { state: JourneyState }) {
  const m = useMessages(messages);
  const days = useDays(`${state.stats.days}:${state.today.studySeconds}`);
  const map = useMemo(() => Object.fromEntries((days.data?.days ?? []).map((day) => [day.date, day])), [days.data]);
  const earned = new Set(state.badges.map((badge) => badge.code));
  const week = state.week;
  const maxSeconds = Math.max(1, ...week.map((day) => Math.max(day.studySeconds, day.goalSeconds)));
  return (
    <div className="journey-progress">
      <div className="progress-top">
        <div>
          <p className="muted">{m.frequency}</p>
          <p className="streak-big" data-testid="streak-big">{state.streak.current} <span>{m.daysUnit(state.streak.current)}</span></p>
          <div className="week-bars" aria-label={m.history.last7}>
            {week.map((day) => (
              <span key={day.date} className={`week-bar${dayMet(day) ? ' met' : ''}`} title={m.dayTitle(day.date, Math.floor(day.studySeconds / 60), Math.round(day.goalSeconds / 60), dayMet(day))}>
                <i style={{ height: `${Math.round((day.studySeconds / maxSeconds) * 100)}%` }} />
              </span>
            ))}
          </div>
        </div>
        {days.error ? <ErrorState message={days.error} onRetry={days.reload} /> : days.loading && !days.data ? <PageLoading /> : <MonthCalendar days={map} today={state.today.date} />}
      </div>

      <h2 className="section-title"><Medal size={17} />{m.badges}</h2>
      <p className="muted small">{m.badgesCount(state.badges.length, BADGES.length)}</p>
      <div className="badge-groups">
        {KINDS.map((kind) => (
          <section key={kind}>
            <h3 className="badge-group-title">{m.badgeGroups[kind].title}</h3>
            <p className="mono-dim">{m.badgeGroups[kind].hint}</p>
            <ul className="badge-grid">
              {BADGES.filter((badge) => badge.kind === kind).map((badge) => (
                <li key={badge.code} className={`badge${earned.has(badge.code) ? ' earned' : ''}`} data-testid={`badge-${badge.code}`} title={m.badgeLabel(kind, badge.threshold)}>
                  <span className="badge-disc"><Medal size={20} /></span>
                  <span className="badge-name">{m.badgeLabel(kind, badge.threshold)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function HistoryTab() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const history = useAsync(() => journeyApi.history(30), []);
  if (history.error) return <ErrorState message={history.error} onRetry={history.reload} />;
  if (history.loading || !history.data) return <PageLoading />;
  if (!history.data.events.length) return <p className="muted">{m.history.empty}</p>;
  const groups = history.data.events.reduce<Record<string, typeof history.data.events>>((acc, event) => { (acc[event.date] ??= []).push(event); return acc; }, {});
  const studied = Object.fromEntries(history.data.days.map((day) => [day.date, Math.floor(day.studySeconds / 60)]));
  return (
    <div className="journey-history" data-testid="history">
      <h2 className="section-title">{m.history.title}</h2>
      {Object.entries(groups).map(([date, events]) => (
        <section key={date} className="panel history-day">
          <header><strong>{date}</strong><span className="mono-dim">{m.history.studied(studied[date] ?? 0)} · +{events.reduce((sum, event) => sum + event.xp, 0)} XP</span></header>
          <ul>
            {events.map((event) => (
              <li key={event.id}>
                <span>{event.source === 'node' ? `${m.history.node}: ${nodeById(event.sourceId)?.title[locale] ?? event.sourceId}` : event.source === 'time' ? m.history.time : m.history.goal}</span>
                <span className="mono-dim">+{event.xp} XP</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
