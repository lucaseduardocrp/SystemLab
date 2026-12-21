import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CircleCheck, Compass, Play } from 'lucide-react';
import { problems } from '@shared/catalog/problems';
import { projectScenario, type ProjectScenario } from '@shared/projects';
import { moduleQuestions, PASS_SCORE, trackModule, type TrackModule } from '@shared/tracks';
import { Tabs } from '../../components/Tabs';
import { Button, DifficultyBadge, EmptyState, ErrorState, PageLoading } from '../../components/ui';
import { categoryPath } from '../categories/catalog';
import { useI18n } from '../../i18n';
import { Markdown } from '../../lib/markdown';
import { useMessages } from '../../lib/messages';
import { useRecord } from '../../practice/useRecord';
import { createRound } from '../projects/records';
import { messages } from './messages';
import { bestExam, newTrackProgress, trackRecords, type TrackProgress } from './progress';
import { Quiz } from './Quiz';

type Section = 'lessons' | 'test' | 'challenges' | 'practice';

export function TrackModulePage() {
  const { moduleId = '' } = useParams();
  const m = useMessages(messages);
  const module = trackModule(moduleId);
  if (!module) return <div className="container page"><EmptyState icon={<Compass size={22} />} title={m.notFound} body={moduleId} action={<Link to={categoryPath('tracks', moduleId)}>{m.back}</Link>} /></div>;
  return <Loaded key={module.id} module={module} />;
}

function Loaded({ module }: { module: TrackModule }) {
  const state = useRecord(trackRecords, module.id, () => newTrackProgress(module.id));
  if (!state.record) return state.error ? <div className="container page"><ErrorState message={state.error} /></div> : <PageLoading />;
  return <Module module={module} progress={state.record} update={state.update} flush={state.flush} saveError={state.error} />;
}

interface ModuleProps {
  module: TrackModule;
  progress: TrackProgress;
  update: (patch: (current: TrackProgress) => Partial<TrackProgress>) => void;
  /** Writes at once: a score must not be lost to a reload. */
  flush: () => Promise<void>;
  saveError: string | null;
}

function Module({ module, progress, update, flush, saveError }: ModuleProps) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const section = (params.get('tab') ?? 'lessons') as Section;
  const lesson = module.lessons.find((item) => item.id === params.get('lesson')) ?? module.lessons[0];
  const next = module.lessons[module.lessons.indexOf(lesson) + 1];
  const best = bestExam(progress);

  return (
    <div className="container page">
      <Link to={categoryPath('tracks', module.id)} className="back-link"><ArrowLeft size={14} />{m.back}</Link>
      <header className="page-header">
        <p className="eyebrow">{m.levels[module.level]}</p>
        <h1>{module.title[locale]}</h1>
        <p className="hero-lead">{module.summary[locale]}</p>
        {module.certifications && <p className="cert-tags">{module.certifications.map((name) => <span key={name}>{name}</span>)}</p>}
        {saveError && <p className="form-error">{m.saveError}: {saveError}</p>}
      </header>
      <div className="track-tabs">
        <Tabs<Section>
          label={m.sections} value={section} onChange={(id) => setParams({ tab: id }, { replace: true })}
          items={[{ id: 'lessons', label: m.lessons }, { id: 'test', label: m.test }, { id: 'challenges', label: m.challenges }, ...(module.projects.length || module.designProblems.length ? [{ id: 'practice' as const, label: m.practice }] : [])]}
        />
      </div>

      {section === 'lessons' && (
        <div className="track-layout">
          <nav className="panel lesson-list" aria-label={m.lessonList}>
            {module.lessons.map((item) => (
              <button key={item.id} type="button" aria-current={item.id === lesson.id || undefined} onClick={() => setParams({ lesson: item.id }, { replace: true })}>
                {(progress.lessons[item.id] ?? 0) >= PASS_SCORE ? <CircleCheck size={14} className="done" aria-label={m.passed} /> : <span className="dot" />}
                {item.title[locale]}
              </button>
            ))}
          </nav>
          <article className="panel lesson" key={lesson.id}>
            <h2>{lesson.title[locale]}</h2>
            <Markdown source={lesson.body[locale]} />
            <h3>{m.check}</h3>
            <Quiz questions={lesson.quiz} onFinish={(score) => { update((current) => ({ lessons: { ...current.lessons, [lesson.id]: Math.max(score, current.lessons[lesson.id] ?? 0) } })); void flush(); }} />
            {next && <Button size="sm" onClick={() => { setParams({ lesson: next.id }); window.scrollTo({ top: 0 }); }}>{m.next}<ArrowRight size={14} /></Button>}
          </article>
        </div>
      )}

      {section === 'test' && (
        <article className="panel lesson">
          <p className="muted small">{m.testLead(moduleQuestions(module).length, PASS_SCORE)}{best !== null && ` ${m.best(best)}`}</p>
          <Quiz exam questions={moduleQuestions(module)} onFinish={(score) => { update((current) => ({ exams: [...current.exams, { at: new Date().toISOString(), score }].slice(-20) })); void flush(); }} />
        </article>
      )}

      {section === 'challenges' && (
        <div className="card-grid">
          {module.challenges.map((challenge) => (
            <Link key={challenge.id} to={`/tracks/${module.id}/challenges/${challenge.id}`} className="panel card-link" aria-label={challenge.title[locale]}>
              <header><h3>{challenge.title[locale]}</h3></header>
              <footer>
                {progress.challenges[challenge.id]?.solved
                  ? <span className="card-state ok"><CircleCheck size={13} />{m.solved}</span>
                  : <span className="card-state">{m.open}<ArrowRight size={13} /></span>}
              </footer>
            </Link>
          ))}
        </div>
      )}

      {section === 'practice' && <Practice module={module} />}
    </div>
  );
}

/** The project rounds and canvas problems that put the module to work. */
function Practice({ module }: { module: TrackModule }) {
  const m = useMessages(messages);
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  async function start(scenario: ProjectScenario) {
    try {
      navigate(`/projects/${(await createRound(scenario, locale)).id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t.common.couldNotSave);
    }
  }

  return (
    <>
      {error && <ErrorState message={error} />}
      {module.projects.length > 0 && <h2 className="section-title">{m.projects}</h2>}
      <div className="card-grid">
        {module.projects.map((id) => projectScenario(id)!).map((scenario) => (
          <article key={scenario.id} className="panel card-link">
            <header><h3>{scenario.title[locale]}</h3><DifficultyBadge difficulty={scenario.difficulty} /></header>
            <p className="muted small">{scenario.summary[locale]}</p>
            <footer><Button variant="primary" size="sm" onClick={() => void start(scenario)}><Play size={14} />{m.start}</Button></footer>
          </article>
        ))}
      </div>
      {module.designProblems.length > 0 && <h2 className="section-title">{m.design}</h2>}
      <div className="card-grid">
        {module.designProblems.map((id) => problems.find((problem) => problem.id === id)!).map((problem) => (
          <Link key={problem.id} to={`/problems/${problem.id}`} className="panel card-link" aria-label={problem.title}>
            <header><h3>{problem.title}</h3><DifficultyBadge difficulty={problem.difficulty} /></header>
            <p className="muted small">{problem.summary}</p>
            <footer><span className="card-state">{m.canvas}<ArrowRight size={13} /></span></footer>
          </Link>
        ))}
      </div>
    </>
  );
}
