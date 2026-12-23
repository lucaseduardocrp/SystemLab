// The call of a system design interview: what the interviewer is told before every reply and which stage it announced.
import { createStageFilter, interviewerMessages, interviewerSystem } from '@shared/interview';
import { ai } from '../../api/ai';
import type { Turn } from '../../voice/call';
import { boardText, type InterviewRecord } from './records';
import { useCall } from './useCall';

export interface InterviewCallOptions {
  /** The latest record, board included: read before every reply. */
  record: () => InterviewRecord;
  onTurns: (turns: Turn[]) => void;
  onStage: (stage: number) => void;
}

export function useInterviewCall({ record, onTurns, onStage }: InterviewCallOptions) {
  return useCall({
    session: record,
    onTurns,
    async reply(turns, elapsedSeconds, onDelta, signal) {
      const current = record();
      const filter = createStageFilter();
      await ai.streamChat({
        system: interviewerSystem({
          problem: current.problem, style: current.style, minutes: current.minutes, locale: current.locale, stage: current.stage,
          elapsedMinutes: elapsedSeconds / 60,
          board: boardText(current.design, current.locale),
        }),
        messages: interviewerMessages(turns),
        maxTokens: 700,
      }, (delta) => {
        const text = filter.push(delta);
        if (text) onDelta(text);
      }, signal);
      const rest = filter.flush();
      if (rest) onDelta(rest);
      if (filter.stage) onStage(filter.stage);
    },
  });
}
