import { useState } from 'react';
import { Link } from 'react-router-dom';
import { computeSkills, summarise } from '@shared/interview/compute';
import { skillAreas } from '@shared/interview/skills';
import { ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { relativeTime } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { messages } from './messages';
import { loadSkillRounds } from './rounds';
import { SkillsGraph } from './SkillsGraph';

const statuses = ['strong', 'slipping', 'hidden', 'developing', 'untested'] as const;

export function SkillsPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [selected, setSelected] = useState('you');
  const rounds = useAsync(() => loadSkillRounds(locale), [locale]);

  if (rounds.loading) return <PageLoading />;
  if (!rounds.data) return <div className="container page"><ErrorState message={rounds.error ?? ''} onRetry={rounds.reload} /></div>;
  const states = computeSkills(rounds.data);

  // The panel shows one skill, or the average of an area or of everything.
  const area = skillAreas.find((item) => item.id === selected);
  const skill = skillAreas.flatMap((item) => item.skills).find((item) => item.id === selected);
  const members = skill ? [skill] : (area ? [area] : skillAreas).flatMap((item) => item.skills);
  const state = skill ? states[skill.id] : undefined;
  const summary = summarise(members.map((item) => states[item.id]));
  const title = skill?.label[locale] ?? area?.label[locale] ?? m.overall;

  return (
    <div className="container page skills-page">
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
        <p className="hero-lead">{m.lead}</p>
      </header>
      {!rounds.data.length && <p className="hint-box">{m.empty} <Link to="/interview">{m.interview}</Link></p>}
      <div className="skills-layout">
        <div className="panel">
          <SkillsGraph states={states} locale={locale} selected={selected} onSelect={setSelected} you={m.you} title={m.graph} />
          <ul className="skills-legend">
            {statuses.map((status) => <li key={status}><i className={`status-${status}`} />{m.status[status]}</li>)}
          </ul>
        </div>
        <aside className="panel skill-panel" data-testid="skill-panel">
          <h2>{title}</h2>
          <p className="skill-score"><strong>{summary.score ?? '—'}</strong><span>/100</span>
            {summary.delta !== null && summary.delta !== 0 && <em className={summary.delta > 0 ? 'up' : 'down'}>{m.thisRound(summary.delta)}</em>}
          </p>
          <span className="meter"><i style={{ width: `${summary.score ?? 0}%` }} /></span>
          {state ? (
            <>
              <p className={`skill-status status-${state.status}`}>{m.status[state.status]}</p>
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
          ) : (
            <>
              <p className="muted small">{m.tested(summary.tested, members.length)}</p>
              <div className="chip-row">
                {members.filter((item) => states[item.id].score !== null).map((item) => (
                  <button key={item.id} type="button" className={`skill-chip status-${states[item.id].status}`} onClick={() => setSelected(item.id)}>{item.label[locale]} {states[item.id].score}</button>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
