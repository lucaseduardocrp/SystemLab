import { Link } from 'react-router-dom';
import { trackAreaOf, trackAreas, trackLevels, trackModules } from '@shared/tracks';
import { ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { messages } from './messages';
import { completion, trackRecords } from './progress';

/** `only` lists the modules of one category, shown inside its page. */
export function TracksPage({ only }: { only?: string[] }) {
  const m = useMessages(messages);
  const { locale, t } = useI18n();
  const progress = useAsync(() => trackRecords.list(), []);
  if (progress.loading) return <PageLoading />;
  if (!progress.data) return <div className="container page"><ErrorState message={progress.error ?? t.common.couldNotLoad} onRetry={progress.reload} /></div>;
  const byId = new Map(progress.data.map((item) => [item.id, item]));

  const shown = only ? trackModules.filter((module) => only.includes(module.id)) : trackModules;
  const areas = trackAreas.filter((area) => shown.some((module) => trackAreaOf(module) === area));

  return (
    <div className={only ? undefined : 'container page'}>
      {!only && (
        <header className="page-header">
          <p className="eyebrow">{m.eyebrow}</p>
          <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
          <p className="hero-lead">{m.lead}</p>
        </header>
      )}
      {areas.map((area) => (
        <div key={area} data-testid={`area-${area}`}>
          {!only && <><h2 className="area-title">{m.areas[area]}</h2><p className="muted">{m.areaLead[area]}</p></>}
          {trackLevels.map((level) => {
            const modules = shown.filter((module) => trackAreaOf(module) === area && module.level === level);
            if (!modules.length) return null;
            return (
              <section key={level} aria-label={`${m.areas[area]} · ${m.levels[level]}`}>
                <h3 className="section-title">{m.levels[level]}</h3>
                <div className="card-grid">
                  {modules.map((module) => {
                    const percent = completion(module, byId.get(module.id));
                    return (
                      <Link key={module.id} to={`/tracks/${module.id}`} className="panel card-link" data-testid={`track-${module.id}`}>
                        <header><h3>{module.title[locale]}</h3></header>
                        <p className="muted small">{module.summary[locale]}</p>
                        {module.certifications && <p className="cert-tags" data-testid="certifications">{module.certifications.map((name) => <span key={name}>{name}</span>)}</p>}
                        <span className="meter"><i style={{ width: `${percent}%` }} /></span>
                        <footer><span className="mono-dim">{m.lessonsCount(module.lessons.length)} · {m.done(percent)}</span></footer>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ))}
    </div>
  );
}
