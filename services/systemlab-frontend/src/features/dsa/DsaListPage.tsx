import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, CircleDashed, Search } from 'lucide-react';
import { dsaProblems } from '@shared/dsa';
import { Button, DifficultyBadge, ErrorState, PageLoading, TagChip } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { messages } from './messages';
import { dsaRecords } from './progress';

const difficulties = ['Easy', 'Medium'] as const;

export function DsaListPage({ embedded = false }: { embedded?: boolean }) {
  const m = useMessages(messages);
  const { locale, t } = useI18n();
  const progress = useAsync(() => dsaRecords.list(), []);
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<(typeof difficulties)[number] | null>(null);
  if (progress.loading) return <PageLoading />;
  if (progress.error || !progress.data) return <div className="container page"><ErrorState message={progress.error ?? t.common.couldNotLoad} onRetry={progress.reload} /></div>;

  const byId = new Map(progress.data.map((item) => [item.id, item]));
  const needle = query.trim().toLowerCase();
  const items = dsaProblems.filter((problem) => (!difficulty || problem.difficulty === difficulty)
    && (!needle || `${problem.title[locale]} ${problem.summary[locale]} ${problem.topics.join(' ')}`.toLowerCase().includes(needle)));
  const solved = dsaProblems.filter((problem) => byId.get(problem.id)?.solved).length;

  return (
    <div className={embedded ? undefined : 'container page'}>
      {!embedded && (
        <header className="page-header">
          <p className="eyebrow">{m.eyebrow}</p>
          <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
          <p className="hero-lead">{m.lead}</p>
        </header>
      )}
      <div className="toolbar">
        <div className="toolbar-group">
          <Button size="sm" variant="toggle" active={!difficulty} onClick={() => setDifficulty(null)}>{m.all}</Button>
          {difficulties.map((item) => <Button key={item} size="sm" variant="toggle" active={difficulty === item} onClick={() => setDifficulty(item)}>{t.difficulty[item]}</Button>)}
        </div>
        <div className="toolbar-group toolbar-end">
          <span className="mono-dim">{m.progress(solved, dsaProblems.length)}</span>
          <label className="search-field"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={m.search} aria-label={m.search} /></label>
        </div>
      </div>
      {items.length === 0 ? <p className="hint-box">{m.none}</p> : (
        <div className="card-grid">
          {items.map((problem) => {
            const state = byId.get(problem.id);
            return (
              <Link key={problem.id} to={`/dsa/${problem.id}`} className="panel card-link">
                <header><h3>{problem.title[locale]}</h3><DifficultyBadge difficulty={problem.difficulty} /></header>
                <p className="muted small">{problem.summary[locale]}</p>
                <footer>
                  {problem.topics.map((topic) => <TagChip key={topic}>{topic}</TagChip>)}
                  {state?.solved ? <span className="card-state ok"><CircleCheck size={13} />{m.solved}</span> : state?.submissions.length ? <span className="card-state"><CircleDashed size={13} />{m.attempted}</span> : null}
                </footer>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
