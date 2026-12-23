import { useState } from 'react';
import { CircleCheck, CircleX, RotateCcw } from 'lucide-react';
import { PASS_SCORE, type Question } from '@shared/tracks';
import { Button } from '../../components/ui';
import { useI18n } from '../../i18n';
import { Markdown } from '../../lib/markdown';
import { useMessages } from '../../lib/messages';
import { recordAnswers } from '../study/records';
import { messages } from './messages';
import { shuffled } from './progress';

interface QuizProps {
  questions: Question[];
  /** A test corrects everything at the end; practice corrects each answer at once. */
  exam?: boolean;
  onFinish: (score: number) => void;
}

export function Quiz({ questions, exam = false, onFinish }: QuizProps) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const missing = questions.filter((question) => answers[question.id] === undefined).length;
  const scoreOf = (given: Record<string, number>) => Math.round((questions.filter((question) => given[question.id] === 0).length / questions.length) * 100);
  const finished = exam ? submitted : missing === 0;
  const score = scoreOf(answers);

  function answer(id: string, option: number) {
    const given = { ...answers, [id]: option };
    setAnswers(given);
    if (!exam) recordAnswers([{ questionId: id, correct: option === 0 }]);
    if (!exam && Object.keys(given).length === questions.length) onFinish(scoreOf(given));
  }

  function restart() {
    setAnswers({});
    setSubmitted(false);
    setAttempt(attempt + 1);
  }

  return (
    <div className="quiz" data-testid="quiz">
      <ol>
        {questions.map((question) => {
          const chosen = answers[question.id];
          const corrected = exam ? submitted : chosen !== undefined;
          // Options are written with the right one first; index 0 stays the right answer after shuffling.
          const order = shuffled(question.options.map((_, index) => index), `${question.id}:${attempt}`);
          return (
            <li key={question.id} data-testid={`question-${question.id}`}>
              <div className="quiz-prompt"><Markdown source={question.prompt[locale]} /></div>
              <div className="quiz-options" role="radiogroup" aria-label={question.prompt[locale]}>
                {order.map((index) => (
                  <button
                    key={index} type="button" role="radio" aria-checked={chosen === index} disabled={corrected} data-right={index === 0 || undefined}
                    className={`quiz-option${chosen === index ? ' chosen' : ''}${corrected && index === 0 ? ' right' : ''}${corrected && chosen === index && index !== 0 ? ' wrong' : ''}`}
                    onClick={() => answer(question.id, index)}
                  >
                    {question.options[index][locale]}
                  </button>
                ))}
              </div>
              {corrected && (
                <p className={`quiz-why ${chosen === 0 ? 'ok' : 'error'}`}>
                  {chosen === 0 ? <CircleCheck size={13} /> : <CircleX size={13} />}
                  <span><strong>{chosen === 0 ? m.correct : m.incorrect}</strong> {question.explanation[locale]}</span>
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="quiz-footer">
        {exam && !submitted && (
          <>
            <Button variant="primary" disabled={missing > 0} onClick={() => { setSubmitted(true); recordAnswers(questions.map((question) => ({ questionId: question.id, correct: answers[question.id] === 0 }))); onFinish(score); }}>{m.submitTest}</Button>
            {missing > 0 && <span className="muted small">{m.unanswered(missing)}</span>}
          </>
        )}
        {finished && (
          <>
            <strong className={`quiz-score ${score >= PASS_SCORE ? 'ok' : 'error'}`} data-testid="quiz-score">{m.score(score)}{score >= PASS_SCORE ? ` · ${m.passed}` : ''}</strong>
            <Button size="sm" onClick={restart}><RotateCcw size={14} />{m.again}</Button>
          </>
        )}
      </div>
    </div>
  );
}
