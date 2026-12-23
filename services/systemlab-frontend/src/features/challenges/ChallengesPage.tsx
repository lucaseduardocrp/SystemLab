import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Play, Trash2 } from 'lucide-react';
import { ownProject, realChallenge, realChallenges } from '@shared/challenges';
import type { Localized } from '@shared/i18n/locale';
import { Button, buttonClass, ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { relativeTime } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { StudyPage } from '../study/StudyPage';
import { messages } from './messages';
import { challengeRecords, createChallengeRun, runTitle, type ChallengeRecord } from './records';

const statusOf = (run: ChallengeRecord) => (run.assessment ? 'done' : run.finishedAt ? 'ended' : run.submittedAt ? 'defending' : 'writing');

export function ChallengesPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const runs = useAsync(() => challengeRecords.list(), []);
  return (
    <StudyPage title={m.title} lead={m.lead}>
      <Link to={`/challenges/${ownProject.id}`} className="panel card-link challenge-own" data-testid="challenge-own-project">
        <header><h3>{ownProject.title[locale]}</h3></header>
        <p className="muted small">{ownProject.summary[locale]}</p>
        <footer><span className="card-state">{m.chooseProject}<ArrowRight size={13} /></span></footer>
      </Link>
      <h2 className="section-title">{m.briefs}</h2>
      <div className="card-grid">
        {realChallenges.map((item) => (
          <Link key={item.id} to={`/challenges/${item.id}`} className="panel card-link" data-testid={`challenge-${item.id}`}>
            <header><h3>{item.title[locale]}</h3><span className={`difficulty difficulty-${['easy', 'medium', 'hard'][item.tier]}`}>{m.tiers[item.tier]}</span></header>
            <p className="muted small">{item.summary[locale]}</p>
            <footer><span className="mono-dim">{m.hours(item.hours)}</span><span className="card-state">{m.open}<ArrowRight size={13} /></span></footer>
          </Link>
        ))}
      </div>
      <h2 className="section-title">{m.mine}</h2>
      {runs.loading ? <PageLoading /> : runs.error ? <ErrorState message={runs.error} onRetry={runs.reload} /> : !runs.data?.length ? <p className="hint-box">{m.none}</p> : (
        <ul className="history-list">
          {runs.data.map((run) => (
            <li key={run.id} className="panel">
              <strong>{runTitle(run, locale)}</strong>
              <span className="mono-dim">{relativeTime(run.startedAt)}</span>
              <span className="history-score">{run.assessment ? m.levels[run.assessment.level] : m.status[statusOf(run)]}</span>
              <Link to={`/challenges/runs/${run.id}`} className={buttonClass({ size: 'sm' })}>{run.assessment ? m.result : m.resume}</Link>
              <button type="button" className="icon-btn" aria-label={m.remove} title={m.remove} onClick={() => { if (window.confirm(m.removeConfirm)) void challengeRecords.remove(run.id).then(runs.reload); }}><Trash2 size={13} /></button>
            </li>
          ))}
        </ul>
      )}
    </StudyPage>
  );
}

export function ChallengeBriefPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const challenge = realChallenge(useParams().challengeId ?? '');
  if (!challenge) return <div className="container page"><ErrorState message={m.notFound} /><Link to="/challenges">{m.back}</Link></div>;
  const block = (title: string, items: Localized[]) => items.length > 0 && <section className="panel"><h2 className="panel-title">{title}</h2><ul>{items.map((item) => <li key={item.en}>{item[locale]}</li>)}</ul></section>;
  const start = () => createChallengeRun(challenge.id, locale).then((run) => navigate(`/challenges/runs/${run.id}`), (reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)));
  return (
    <div className="container page">
      <Link to="/challenges" className="back-link"><ArrowLeft size={14} />{m.back}</Link>
      <header className="page-header">
        {challenge.hours > 0 && <p className="eyebrow">{m.tiers[challenge.tier]} · {m.hours(challenge.hours)}</p>}
        <h1>{challenge.title[locale]}</h1>
        <p className="hero-lead">{challenge.context[locale]}</p>
        <p className="muted">{m.how}</p>
        <Button variant="primary" onClick={() => void start()}><Play size={15} />{challenge.id === ownProject.id ? m.chooseProject : m.start}</Button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </header>
      <div className="two-col">{block(m.requirements, challenge.requirements)}{block(m.constraints, challenge.constraints)}{block(m.deliverables, challenge.deliverables)}</div>
    </div>
  );
}
