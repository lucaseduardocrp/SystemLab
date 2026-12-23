import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PASS_SCORE, trackModule, type TrackArea } from '@shared/tracks';
import { Button } from '../../components/ui';
import { useI18n } from '../../i18n';
import { Markdown } from '../../lib/markdown';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { shuffled } from '../tracks/progress';
import { buildDiagnostic, gradeDiagnostic, type DiagnosticQuestion } from './logic';
import { messages } from './messages';
import { diagnosticRecords } from './records';
import { StudyPage } from './StudyPage';

const areas: TrackArea[] = ['security', 'systems'];

export function DiagnosticPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [area, setArea] = useState<TrackArea>('security');
  const [questions, setQuestions] = useState<DiagnosticQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const saved = useAsync(() => diagnosticRecords.list(), []);
  const result = saved.data?.find((item) => item.id === area);

  async function submit() {
    const at = new Date().toISOString();
    try {
      await diagnosticRecords.put({ id: area, updatedAt: at, at, scores: gradeDiagnostic(questions!, answers) });
      setQuestions(null);
      saved.reload();
      window.scrollTo({ top: 0 });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  // Modules in study order, the ones to work on first.
  const entries = result ? Object.entries(result.scores) : [];
  const gaps = entries.filter(([, score]) => score < PASS_SCORE);
  const known = entries.filter(([, score]) => score >= PASS_SCORE);
  const cards = (list: [string, number][]) => (
    <div className="card-grid">
      {list.map(([id, score]) => (
        <Link key={id} to={`/tracks/${id}`} className="panel card-link">
          <header><h3>{trackModule(id)?.title[locale] ?? id}</h3><strong>{score}%</strong></header>
          <p className="muted small">{trackModule(id)?.summary[locale]}</p>
        </Link>
      ))}
    </div>
  );

  return (
    <StudyPage title={m.diagnostic.title} lead={m.diagnostic.lead}>
      {!questions && (
        <>
          <div className="segmented" role="group">
            {areas.map((item) => <button key={item} type="button" className={area === item ? 'active' : ''} aria-pressed={area === item} onClick={() => setArea(item)}>{m.diagnostic[item]}</button>)}
          </div>{' '}
          <Button variant="primary" data-testid="diagnostic-start" onClick={() => { setAnswers({}); setQuestions(buildDiagnostic(area, new Date().toISOString())); }}>{result ? m.diagnostic.again : m.diagnostic.start}</Button>
          {result && (
            <>
              <h2 className="section-title">{m.diagnostic.result}</h2>
              {gaps.length ? cards(gaps) : <p className="muted">{m.diagnostic.allKnown}</p>}
              {known.length > 0 && <><h2 className="section-title">{m.diagnostic.known}</h2>{cards(known)}</>}
            </>
          )}
        </>
      )}
      {questions && (
        <div className="panel lesson quiz">
          <ol>
            {questions.map(({ question }) => (
              <li key={question.id}>
                <div className="quiz-prompt"><Markdown source={question.prompt[locale]} /></div>
                <div className="quiz-options" role="radiogroup" aria-label={question.prompt[locale]}>
                  {shuffled(question.options.map((_, index) => index), question.id).map((index) => (
                    <button key={index} type="button" role="radio" aria-checked={answers[question.id] === index} className={`quiz-option${answers[question.id] === index ? ' chosen' : ''}`} onClick={() => setAnswers({ ...answers, [question.id]: index })}>
                      {question.options[index][locale]}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button variant="primary" onClick={() => void submit()}>{m.diagnostic.submit}</Button>
        </div>
      )}
    </StudyPage>
  );
}
