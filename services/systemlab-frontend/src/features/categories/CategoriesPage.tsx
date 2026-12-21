import { Link } from 'react-router-dom';
import { Boxes, Cloud, Code2, Network, ShieldCheck } from 'lucide-react';
import { api } from '../../api';
import { ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { dsaRecords } from '../dsa/progress';
import { labApi } from '../lab/api';
import { projectRecords } from '../projects/records';
import { trackRecords } from '../tracks/progress';
import { categories, categoryDsa, categoryLabs, type Category, type CategoryId, type ContentKind } from './catalog';
import { messages } from './messages';
import { categoryProgress, type History } from './progress';

const icons: Record<CategoryId, typeof Boxes> = { 'system-design': Boxes, programming: Code2, infrastructure: Network, devsecops: Cloud, cybersecurity: ShieldCheck };

/** The kinds of content a subject has, in the order of its tabs. */
export function kindsOf(item: Category): ContentKind[] {
  const has: Record<ContentKind, boolean> = {
    tracks: item.tracks.length > 0,
    labs: categoryLabs(item).length > 0,
    design: item.design.length > 0,
    projects: item.projects.length > 0,
    dsa: categoryDsa(item).length > 0,
    learn: item.id === 'system-design',
  };
  return (Object.keys(has) as ContentKind[]).filter((kind) => has[kind]);
}

async function loadHistory(): Promise<History> {
  const [tracks, labs, sessions, projects, dsa] = await Promise.all([trackRecords.list(), labApi.listAttempts(), api.listSessions(), projectRecords.list(), dsaRecords.list()]);
  return { tracks, labs, sessions: sessions.items, projects, dsa };
}

export function CategoriesPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const history = useAsync(loadHistory, []);

  return (
    <div className="container page">
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
        <p className="hero-lead">{m.lead}</p>
      </header>
      {history.error && <ErrorState message={history.error} onRetry={history.reload} />}
      {history.loading ? <PageLoading /> : (
        <div className="card-grid">
          {categories.map((item) => {
            const Icon = icons[item.id];
            const progress = history.data && categoryProgress(item, history.data);
            return (
              <Link key={item.id} to={`/categories/${item.id}`} className="panel card-link" data-testid={`category-${item.id}`}>
                <header><h3>{item.title[locale]}</h3><Icon size={20} /></header>
                <p className="muted small">{item.summary[locale]}</p>
                <p className="mono-dim">{kindsOf(item).map((kind) => m.kinds[kind]).join(' · ')}</p>
                {progress && (
                  <>
                    <span className="meter"><i style={{ width: `${progress.percent}%` }} /></span>
                    <footer><span className="mono-dim">{m.done(progress.percent)} · {m.items(progress.done, progress.total)}</span></footer>
                  </>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
