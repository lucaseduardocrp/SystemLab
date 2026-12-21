import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Play, Trash2, Waypoints } from 'lucide-react';
import { getLab, labPaths, labs } from '@shared/lab';
import type { LabCategory, LabDifficulty } from '@shared/lab/types';
import { Button, buttonClass, EmptyState, ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { relativeTime, scoreTone } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { labApi } from './api';
import { messages } from './messages';
import { RemoteHostPanel } from './RemoteHostPanel';
import { destroyLab, labRamMb, SANDBOX_SLUG, useLabSession } from './store';
import './lab.css';

const levels: LabDifficulty[] = ['beginner', 'intermediate', 'advanced'];
const categories: LabCategory[] = ['linux', 'network', 'devsecops', 'offensive', 'defensive'];

export function LabsPage({ only }: { only?: LabCategory[] }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const session = useLabSession();
  const attempts = useAsync(() => labApi.listAttempts(), []);
  const [pathId, setPathId] = useState('');
  const [category, setCategory] = useState<'' | LabCategory>('');
  const [level, setLevel] = useState<'' | LabDifficulty>('');

  const path = labPaths.find((item) => item.id === pathId);
  const inScope = (slug: string) => !only || only.includes(getLab(slug)?.category as LabCategory);
  const paths = labPaths.filter((item) => item.labs.some(inScope));
  const shownCategories = only ?? categories;
  // A path is an ordered list: it also sets the order of the cards.
  const visible = (path ? path.labs.flatMap((slug) => getLab(slug) ?? []) : labs)
    .filter((lab) => inScope(lab.slug))
    .filter((lab) => (!category || lab.category === category) && (!level || lab.difficulty === level));
  const best = new Map<string, number>();
  for (const attempt of attempts.data ?? []) best.set(attempt.labSlug, Math.max(best.get(attempt.labSlug) ?? 0, attempt.score));
  const history = [...attempts.data ?? []].filter((attempt) => inScope(attempt.labSlug)).sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));

  return (
    <div className={only ? undefined : 'container page'}>
      {!only && (
        <header className="page-header">
          <p className="eyebrow">{m.eyebrow}</p>
          <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
          <p className="hero-lead">{m.lead}</p>
        </header>
      )}

      {session && session.phase !== 'failed' && (
        <div className="state-box lab-other" data-testid="lab-live">
          <p>{m.liveBanner(session.lab.title[locale])}</p>
          <Link to={`/labs/${session.lab.slug}`} className={buttonClass({ variant: 'primary', size: 'sm' })}><Play size={13} />{m.resume}</Link>
          <Button size="sm" variant="danger" disabled={session.busy === 'destroy'} onClick={() => void destroyLab()}><Trash2 size={13} />{m.destroy}</Button>
        </div>
      )}

      <div className="toolbar lab-filters">
        <label>{m.path}
          <select value={pathId} onChange={(event) => setPathId(event.target.value)}>
            <option value="">{m.all}</option>
            {paths.map((item) => <option key={item.id} value={item.id}>{item.title[locale]}</option>)}
          </select>
        </label>
        <label>{m.category}
          <select value={category} onChange={(event) => setCategory(event.target.value as '' | LabCategory)}>
            <option value="">{m.all}</option>
            {shownCategories.map((item) => <option key={item} value={item}>{m.categories[item]}</option>)}
          </select>
        </label>
        <label>{m.level}
          <select value={level} onChange={(event) => setLevel(event.target.value as '' | LabDifficulty)}>
            <option value="">{m.all}</option>
            {levels.map((item) => <option key={item} value={item}>{m.difficulty[item]}</option>)}
          </select>
        </label>
      </div>
      {path && <p className="muted">{path.summary[locale]}</p>}

      {!visible.length ? <EmptyState icon={<FlaskConical size={22} />} title={m.empty} body="" /> : (
        <div className="card-grid">
          {visible.map((lab) => (
            <Link key={lab.slug} to={`/labs/${lab.slug}`} className="panel card-link" data-testid={`lab-${lab.slug}`}>
              <header><h3>{lab.title[locale]}</h3><span className={`difficulty difficulty-${{ beginner: 'easy', intermediate: 'medium', advanced: 'hard' }[lab.difficulty]}`}>{m.difficulty[lab.difficulty]}</span></header>
              <p className="muted small">{lab.summary[locale]}</p>
              <footer>
                <span className="tag">{m.categories[lab.category]}</span>
                <span className="mono-dim">{m.minutes(lab.minutes)} · {m.machines(lab.nodes.length)} · {m.ram(labRamMb(lab))}</span>
                {best.has(lab.slug) && <span className={`card-state${best.get(lab.slug)! >= 70 ? ' ok' : ''}`}>{m.best(best.get(lab.slug)!)}</span>}
              </footer>
            </Link>
          ))}
          {(!only || only.includes('network')) && <Link to={`/labs/${SANDBOX_SLUG}`} className="panel card-link lab-card-sandbox" data-testid="lab-sandbox-card">
            <header><h3>{m.sandboxTitle}</h3><Waypoints size={18} /></header>
            <p className="muted small">{m.sandboxSummary}</p>
            <footer><span className="mono-dim">{m.openSandbox}</span></footer>
          </Link>}
        </div>
      )}

      <RemoteHostPanel />

      <h2 className="section-title">{m.history}</h2>
      {attempts.loading ? <PageLoading /> : attempts.error ? <ErrorState message={attempts.error} onRetry={attempts.reload} /> : !history.length ? <p className="muted small">{m.historyEmpty}</p> : (
        <ul className="lab-history" data-testid="lab-history">
          {history.map((attempt) => (
            <li key={attempt.id} className="panel">
              <div>
                <Link to={`/labs/${attempt.labSlug}`}>{getLab(attempt.labSlug)?.title[locale] ?? attempt.labSlug}</Link>
                <small className="mono-dim">{relativeTime(attempt.finishedAt)} · {m.checksPassed(attempt.results.filter((item) => item.passed).length, attempt.results.length)}</small>
              </div>
              <strong className={`tone-${scoreTone(attempt.score)}`}>{attempt.score}</strong>
              {attempt.report && <details><summary>{m.report}</summary><pre>{attempt.report}</pre></details>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
