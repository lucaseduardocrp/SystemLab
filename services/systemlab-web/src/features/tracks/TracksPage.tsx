import { Link } from 'react-router-dom';
import { trackLevels, trackModules } from '@shared/tracks';
import { ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { messages } from './messages';
import { completion, trackRecords } from './progress';

export function TracksPage() {
  const m = useMessages(messages);
  const { locale, t } = useI18n();
  const progress = useAsync(() => trackRecords.list(), []);
  if (progress.loading) return <PageLoading />;
  if (!progress.data) return <div className="container page"><ErrorState message={progress.error ?? t.common.couldNotLoad} onRetry={progress.reload} /></div>;
  const byId = new Map(progress.data.map((item) => [item.id, item]));

  return (
    <div className="container page">
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
        <p className="hero-lead">{m.lead}</p>
      </header>
      {trackLevels.map((level) => (
        <section key={level} aria-label={m.levels[level]}>
          <h2 className="section-title">{m.levels[level]}</h2>
          <div className="card-grid">
            {trackModules.filter((module) => module.level === level).map((module) => {
              const percent = completion(module, byId.get(module.id));
              return (
                <Link key={module.id} to={`/tracks/${module.id}`} className="panel card-link" data-testid={`track-${module.id}`}>
                  <header><h3>{module.title[locale]}</h3></header>
                  <p className="muted small">{module.summary[locale]}</p>
                  <span className="meter"><i style={{ width: `${percent}%` }} /></span>
                  <footer><span className="mono-dim">{m.lessonsCount(module.lessons.length)} · {m.done(percent)}</span></footer>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
