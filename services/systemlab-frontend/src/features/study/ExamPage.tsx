import { useEffect, useState } from 'react';
import { Markdown } from '../../lib/markdown';
import { Button, ScoreRing } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { shuffled } from '../tracks/progress';
import { buildExam, domainTitle, examModules, gradeExam, SECONDS_PER_QUESTION, type ExamQuestion } from './logic';
import { messages } from './messages';
import { examRecords, recordAnswers } from './records';
import { StudyPage } from './StudyPage';

interface Run { moduleId: string; seed: string; questions: ExamQuestion[]; deadline: number }

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function ExamPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [run, setRun] = useState<Run | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [done, setDone] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const history = useAsync(() => examRecords.list(), []);
  const remaining = run ? Math.max(0, Math.round((run.deadline - now) / 1000)) : 0;

  useEffect(() => {
    if (!run || done) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [run, done]);
  useEffect(() => {
    if (!run || done) return;
    const guard = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [run, done]);

  function start(moduleId: string) {
    const seed = new Date().toISOString();
    const questions = buildExam(moduleId, seed);
    setRun({ moduleId, seed, questions, deadline: Date.now() + questions.length * SECONDS_PER_QUESTION * 1000 });
    setNow(Date.now());
    setAnswers({});
    setDone(false);
    window.scrollTo({ top: 0 });
  }

  function submit() {
    if (!run || done) return;
    setDone(true);
    const { score } = gradeExam(run.questions, answers);
    recordAnswers(run.questions.map(({ question }) => ({ questionId: question.id, correct: answers[question.id] === 0 })));
    void examRecords.put({ id: `exam-${Date.parse(run.seed)}`, updatedAt: run.seed, at: run.seed, moduleId: run.moduleId, score }).then(history.reload, () => undefined);
    window.scrollTo({ top: 0 });
  }
  // Time is up: hand in what there is.
  useEffect(() => { if (run && !done && remaining === 0) submit(); });

  const title = (id: string) => examModules().find((module) => module.id === id)?.title[locale] ?? id;

  if (!run) {
    return (
      <StudyPage title={m.exams.title} lead={m.exams.lead}>
        <div className="card-grid">
          {examModules().map((module) => {
            const count = buildExam(module.id, 'size').length;
            return (
              <article key={module.id} className="panel card-link">
                <header><h3>{module.title[locale]}</h3></header>
                <p className="cert-tags">{module.certifications!.map((name) => <span key={name}>{name}</span>)}</p>
                <footer>
                  <span className="mono-dim">{m.exams.size(count, Math.round((count * SECONDS_PER_QUESTION) / 60))}</span>
                  <Button variant="primary" size="sm" data-testid={`exam-${module.id}`} onClick={() => start(module.id)}>{m.exams.start}</Button>
                </footer>
              </article>
            );
          })}
        </div>
        {Boolean(history.data?.length) && (
          <>
            <h2 className="section-title">{m.exams.history}</h2>
            <ul>{history.data!.map((item) => <li key={item.id}>{title(item.moduleId)}: <strong>{item.score}%</strong> <span className="mono-dim">{item.at.slice(0, 10)}</span></li>)}</ul>
          </>
        )}
      </StudyPage>
    );
  }

  const result = done ? gradeExam(run.questions, answers) : null;
  const shown = done ? run.questions.filter(({ question }) => answers[question.id] !== 0) : run.questions;

  return (
    <StudyPage title={title(run.moduleId)} lead={done ? m.exams.result : m.exams.leave}>
      {result ? (
        <section className="panel">
          <ScoreRing score={result.score} />
          <h2 className="panel-title">{m.exams.domains}</h2>
          <ul className="study-domains">
            {result.domains.map((item) => (
              <li key={item.domain}>
                <span>{domainTitle(run.moduleId, item.domain, locale)}</span>
                <span className="meter"><i style={{ width: `${Math.round((item.right / item.total) * 100)}%` }} /></span>
                <strong>{item.right}/{item.total}</strong>
              </li>
            ))}
          </ul>
          <Button onClick={() => setRun(null)}>{m.exams.again}</Button>
          {shown.length > 0 && <h2 className="panel-title">{m.exams.wrong}</h2>}
        </section>
      ) : (
        <div className="panel study-timer" data-testid="exam-timer">
          <strong>{m.exams.left(clock(remaining))}</strong>
          <span className="muted small">{m.exams.answered(Object.keys(answers).length, run.questions.length)}</span>
          <Button variant="primary" size="sm" onClick={submit}>{m.exams.submit}</Button>
        </div>
      )}
      <div className="panel lesson quiz">
        <ol>
          {shown.map(({ question }) => (
            <li key={question.id}>
              <div className="quiz-prompt"><Markdown source={question.prompt[locale]} /></div>
              {done ? (
                <>
                  <p className="quiz-why ok"><span><strong>{m.exams.right}: </strong>{question.options[0][locale]}</span></p>
                  <p className="muted small">{question.explanation[locale]}</p>
                </>
              ) : (
                <div className="quiz-options" role="radiogroup" aria-label={question.prompt[locale]}>
                  {shuffled(question.options.map((_, index) => index), `${question.id}:${run.seed}`).map((index) => (
                    <button key={index} type="button" role="radio" aria-checked={answers[question.id] === index} className={`quiz-option${answers[question.id] === index ? ' chosen' : ''}`} onClick={() => setAnswers({ ...answers, [question.id]: index })}>
                      {question.options[index][locale]}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
    </StudyPage>
  );
}
