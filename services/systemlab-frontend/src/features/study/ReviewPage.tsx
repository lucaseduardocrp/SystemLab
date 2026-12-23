import { useState } from 'react';
import type { Question } from '@shared/tracks';
import { Button, ErrorState, PageLoading } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { Quiz } from '../tracks/Quiz';
import { dueQuestions, REVIEW_SESSION } from './logic';
import { messages } from './messages';
import { loadReviewQueue } from './records';
import { StudyPage } from './StudyPage';

export function ReviewPage() {
  const m = useMessages(messages);
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState(false);
  // Read once per round: answering changes the queue, but not the questions on screen.
  const state = useAsync(async () => {
    const queue = await loadReviewQueue();
    const due: Question[] = dueQuestions(queue, new Date()).slice(0, REVIEW_SESSION);
    return { due, queued: Object.keys(queue).length };
  }, [round]);

  return (
    <StudyPage title={m.review.title} lead={m.review.lead}>
      {state.error && <ErrorState message={state.error} onRetry={state.reload} />}
      {state.loading ? <PageLoading /> : state.data && (state.data.due.length ? (
        <article className="panel lesson" key={round}>
          <Quiz questions={state.data.due} onFinish={() => setFinished(true)} />
          {finished && <Button size="sm" onClick={() => { setFinished(false); setRound(round + 1); }}>{m.review.more}</Button>}
        </article>
      ) : <p className="muted">{m.review.empty} {state.data.queued ? m.review.next(state.data.queued) : m.review.never}</p>)}
    </StudyPage>
  );
}
