import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Code2, Layers, Map as MapIcon, Mic, Sprout } from 'lucide-react';
import { computeSkills, summarise, type SkillState, type SkillStatus } from '@shared/interview/compute';
import { skillAreas } from '@shared/interview/skills';
import { buttonClass, ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { relativeTime } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { NextSteps } from '../study/NextSteps';
import { messages } from './messages';
import { loadSkillRounds } from './rounds';
import { SkillsGraph } from './SkillsGraph';

const statuses: SkillStatus[] = ['strong', 'slipping', 'hidden', 'developing', 'untested'];
type View = 'overview' | 'map';
type Filter = 'all' | SkillStatus;

export function SkillsPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [selected, setSelected] = useState('you');
  const [view, setView] = useState<View>('overview');
  const [filter, setFilter] = useState<Filter>('all');
  const rounds = useAsync(() => loadSkillRounds(locale), [locale]);

  if (rounds.loading) return <PageLoading />;
  if (!rounds.data) return <div className="container page"><ErrorState message={rounds.error ?? ''} onRetry={rounds.reload} /></div>;
  const states = computeSkills(rounds.data);
  const matches = (id: string) => filter === 'all' || states[id].status === filter;
  // Picking the selected item again goes back to the overall picture.
  const pick = (id: string) => setSelected((current) => (current === id ? 'you' : id));

  // The panel shows one skill, or the average of an area or of everything.
  const area = skillAreas.find((item) => item.id === selected);
  const skill = skillAreas.flatMap((item) => item.skills).find((item) => item.id === selected);
  const skillArea = skill ? skillAreas.find((item) => item.skills.some((entry) => entry.id === skill.id)) : undefined;
  const members = skill ? [skill] : (area ? [area] : skillAreas).flatMap((item) => item.skills);
  const state = skill ? states[skill.id] : undefined;
  const summary = summarise(members.map((item) => states[item.id]));
  const title = skill?.label[locale] ?? area?.label[locale] ?? m.overall;

  const everySkill = skillAreas.flatMap((item) => item.skills);
  const counts = Object.fromEntries(statuses.map((status) => [status, everySkill.filter((item) => states[item.id].status === status).length])) as Record<SkillStatus, number>;
  const rank = (status: SkillStatus) => (status === 'slipping' ? 0 : 1);
  const next = everySkill.filter((item) => ['slipping', 'developing'].includes(states[item.id].status))
    .sort((a, b) => rank(states[a.id].status) - rank(states[b.id].status) || (states[a.id].score ?? 0) - (states[b.id].score ?? 0)).slice(0, 4);
  const strongest = everySkill.filter((item) => states[item.id].status === 'strong').sort((a, b) => (states[b.id].score ?? 0) - (states[a.id].score ?? 0)).slice(0, 4);
  const blank = !rounds.data.length;

  const SkillChip = ({ id, label }: { id: string; label: string }) => (
    <button type="button" className={`skill-chip status-${states[id].status}`} onClick={() => setSelected(id)}>{label}<b>{states[id].score}</b></button>
  );

  return (
    <div className="container page skills-page">
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
        <p className="hero-lead">{m.lead}</p>
      </header>

      {blank ? (
        <section className="panel skills-empty">
          <Sprout size={28} />
          <div>
            <h2>{m.emptyTitle}</h2>
            <p className="muted">{m.emptyLead}</p>
          </div>
          <div className="skills-empty-actions">
            <Link to="/interview" className={buttonClass({ variant: 'primary', size: 'sm' })}><Mic size={14} />{m.start.interview}</Link>
            <Link to="/categories/programming?tab=dsa" className={buttonClass({ size: 'sm' })}><Code2 size={14} />{m.start.dsa}</Link>
            <Link to="/" className={buttonClass({ size: 'sm' })}><Layers size={14} />{m.start.tracks}</Link>
          </div>
        </section>
      ) : (
        <section className="skills-focus">
          <div className="panel">
            <h3 className="panel-label">{m.nextTitle}</h3>
            {next.length ? <div className="chip-row">{next.map((item) => <SkillChip key={item.id} id={item.id} label={item.label[locale]} />)}</div> : <p className="muted small">{m.nextNone}</p>}
          </div>
          <div className="panel">
            <h3 className="panel-label">{m.strongTitle}</h3>
            {strongest.length ? <div className="chip-row">{strongest.map((item) => <SkillChip key={item.id} id={item.id} label={item.label[locale]} />)}</div> : <p className="muted small">{m.strongNone}</p>}
          </div>
        </section>
      )}

      {!blank && <NextSteps />}

      <div className="skills-toolbar">
        <div className="segmented" role="group" aria-label={m.viewLabel}>
          <button type="button" className={view === 'overview' ? 'active' : ''} aria-pressed={view === 'overview'} onClick={() => setView('overview')}><Layers size={14} />{m.views.overview}</button>
          <button type="button" className={view === 'map' ? 'active' : ''} aria-pressed={view === 'map'} onClick={() => setView('map')}><MapIcon size={14} />{m.views.map}</button>
        </div>
        <ul className="skills-filter" aria-label={m.filterLabel}>
          <li><button type="button" className={filter === 'all' ? 'active' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>{m.all}<b>{everySkill.length}</b></button></li>
          {statuses.map((status) => (
            <li key={status}>
              <button type="button" className={filter === status ? 'active' : ''} aria-pressed={filter === status} disabled={!counts[status]} onClick={() => setFilter(filter === status ? 'all' : status)}>
                <i className={`status-${status}`} />{m.status[status]}<b>{counts[status]}</b>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="skills-layout">
        {view === 'map' ? (
          <div className="panel">
            <SkillsGraph states={states} locale={locale} selected={selected} onSelect={pick} matches={matches} you={m.you} title={m.graph} />
          </div>
        ) : (
          <div className="skills-areas">
            {skillAreas.map((item) => {
              const visible = item.skills.filter((entry) => matches(entry.id));
              if (!visible.length) return null;
              const areaSummary = summarise(item.skills.map((entry) => states[entry.id]));
              return (
                <section key={item.id} className={`panel skill-area${selected === item.id ? ' selected' : ''}`}>
                  <button type="button" className="skill-area-head" onClick={() => pick(item.id)} aria-pressed={selected === item.id}>
                    <h3>{item.label[locale]}</h3>
                    <span className="skill-area-score">{areaSummary.score ?? '—'}</span>
                  </button>
                  <span className="meter"><i style={{ width: `${areaSummary.score ?? 0}%` }} /></span>
                  <p className="skill-area-tested">{m.testedShort(areaSummary.tested, item.skills.length)}</p>
                  <ul className="skill-rows">
                    {visible.map((entry) => {
                      const entryState = states[entry.id];
                      return (
                        <li key={entry.id}>
                          <button type="button" className={`skill-row${selected === entry.id ? ' selected' : ''}`} aria-pressed={selected === entry.id} title={m.status[entryState.status]} onClick={() => pick(entry.id)}>
                            <i className={`skill-dot-chip status-${entryState.status}`} />
                            <span className="skill-row-name">{entry.label[locale]}</span>
                            <span className="skill-row-bar"><span className="meter"><i className={`status-${entryState.status}`} style={{ width: `${entryState.score ?? 0}%` }} /></span></span>
                            <strong>{entryState.score ?? '—'}</strong>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
            {!skillAreas.some((item) => item.skills.some((entry) => matches(entry.id))) && <p className="hint-box">{m.noMatch}</p>}
          </div>
        )}

        <aside className="panel skill-panel" data-testid="skill-panel">
          {selected !== 'you' && <button type="button" className="link-button skill-back" onClick={() => setSelected('you')}><ArrowLeft size={13} />{m.backToOverall}</button>}
          {skillArea && <p className="skill-crumb">{skillArea.label[locale]}</p>}
          <h2>{title}</h2>
          <p className="skill-score"><strong>{summary.score ?? '—'}</strong><span>/100</span>
            {summary.delta !== null && summary.delta !== 0 && <em className={summary.delta > 0 ? 'up' : 'down'}>{m.thisRound(summary.delta)}</em>}
          </p>
          <span className="meter"><i style={{ width: `${summary.score ?? 0}%` }} /></span>
          {state ? <SkillDetail state={state} m={m} /> : (
            <>
              <p className="muted small">{m.tested(summary.tested, members.length)}</p>
              <div className="chip-row">
                {members.filter((item) => states[item.id].score !== null).map((item) => <SkillChip key={item.id} id={item.id} label={item.label[locale]} />)}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function SkillDetail({ state, m }: { state: SkillState; m: (typeof messages)['en'] }) {
  return (
    <>
      <p className={`skill-status status-${state.status}`}><i />{m.status[state.status]}</p>
      <p className="muted small">{state.note || m.sentence[state.status]}</p>
      {state.rounds.length > 0 && (
        <>
          <h4 className="panel-label">{m.history}</h4>
          <ul className="skill-history">
            {[...state.rounds].reverse().slice(0, 6).map((round, index) => (
              <li key={index}><span>{m.sources[round.source]} · {round.title}<small>{relativeTime(round.at)}</small></span><strong>{round.score}</strong></li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
