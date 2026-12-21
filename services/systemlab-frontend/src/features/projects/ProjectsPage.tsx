import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FolderGit2, Play, Trash2 } from 'lucide-react';
import { projectPhases, projectScenario, projectScenarios, type ProjectScenario } from '@shared/projects';
import { Button, DifficultyBadge, ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { relativeTime } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { messages } from './messages';
import { createRound, projectRecords } from './records';

const totalMinutes = (scenario: ProjectScenario) => projectPhases.reduce((sum, phase) => sum + scenario.minutes[phase], 0);

export function ProjectsPage({ only }: { only?: string[] }) {
  const m = useMessages(messages);
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const rounds = useAsync(() => projectRecords.list(), []);
  const [error, setError] = useState<string | null>(null);

  async function start(scenario: ProjectScenario) {
    try {
      navigate(`/projects/${(await createRound(scenario, locale)).id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t.common.couldNotSave);
    }
  }

  const scenarios = only ? projectScenarios.filter((scenario) => only.includes(scenario.id)) : projectScenarios;
  const history = (rounds.data ?? []).filter((round) => !only || only.includes(round.scenarioId));

  return (
    <div className={only ? undefined : 'container page'}>
      {!only && (
        <header className="page-header">
          <p className="eyebrow">{m.eyebrow}</p>
          <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
          <p className="hero-lead">{m.lead}</p>
        </header>
      )}
      {error && <ErrorState message={error} />}
      <div className="card-grid">
        {scenarios.map((scenario) => (
          <article key={scenario.id} className="panel card-link" data-testid={`scenario-${scenario.id}`}>
            <header><h3>{scenario.title[locale]}</h3><DifficultyBadge difficulty={scenario.difficulty} /></header>
            <p className="mono-dim">{scenario.company} · {m.minutes(totalMinutes(scenario))} · TypeScript</p>
            <p className="muted small">{scenario.summary[locale]}</p>
            <footer><Button variant="primary" size="sm" onClick={() => void start(scenario)}><Play size={14} />{m.start}</Button></footer>
          </article>
        ))}
      </div>

      <h2 className="section-title"><FolderGit2 size={17} />{m.history}</h2>
      {rounds.loading ? <PageLoading /> : rounds.error ? <ErrorState message={rounds.error} onRetry={rounds.reload} /> : !history.length ? <p className="hint-box">{m.noHistory}</p> : (
        <ul className="history-list">
          {history.map((round) => {
            const scenario = projectScenario(round.scenarioId);
            if (!scenario) return null;
            return (
              <li key={round.id} className="panel">
                <strong>{scenario.title[locale]}</strong>
                <span className="mono-dim">{relativeTime(round.startedAt)}</span>
                <span className="history-score">{!round.report ? m.inProgress : round.report.total === null ? m.checked : `${round.report.total}/100 · ${m.recommendation[round.report.recommendation!]}`}</span>
                <Link to={`/projects/${round.id}`} className="btn btn-ghost btn-sm">{round.report ? m.report : m.resume}</Link>
                <button type="button" className="icon-btn" aria-label={m.remove} title={m.remove} onClick={() => void projectRecords.remove(round.id).then(rounds.reload)}><Trash2 size={13} /></button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
