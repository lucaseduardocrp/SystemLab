// Connects the voice call to one interview: what the interviewer is told before every reply, which stage
// it announced, and the devices that have to be closed afterwards.

import { useCallback, useEffect, useRef, useState } from 'react';
import { createStageFilter, interviewerMessages, interviewerSystem } from '@shared/interview';
import { ai } from '../../api/ai';
import { openCallDevices, silentVoice, type CallDevices } from '../../voice/browser';
import { createCall, type CallController, type CallState, type Turn } from '../../voice/call';
import { boardText, type InterviewRecord } from './records';

export interface InterviewCallOptions {
  /** The latest record, board included: read before every reply. */
  record: () => InterviewRecord;
  onTurns: (turns: Turn[]) => void;
  onStage: (stage: number) => void;
}

export function useInterviewCall(options: InterviewCallOptions) {
  const latest = useRef(options);
  latest.current = options;
  const call = useRef<CallController | null>(null);
  const devices = useRef<CallDevices | null>(null);
  const alive = useRef(true);
  const [state, setState] = useState<CallState>();
  const [joining, setJoining] = useState(false);
  const [engines, setEngines] = useState<CallDevices['engines']>();

  const hangUp = useCallback((): Turn[] | undefined => {
    const turns = call.current?.end();
    call.current = null;
    devices.current?.close();
    devices.current = null;
    return turns;
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; hangUp(); };
  }, [hangUp]);

  /** Must run from a click, so the browser lets the call play sound. */
  const join = useCallback(async () => {
    if (call.current) return;
    setJoining(true);
    const record = latest.current.record();
    const open = record.input === 'voice'
      ? await openCallDevices(record.locale, () => {
        const current = call.current?.state();
        return Boolean(current && !current.muted && (current.phase === 'listening' || current.phase === 'thinking'));
      })
      : null;
    if (!alive.current) { open?.close(); return; }
    devices.current = open;
    setEngines(open?.engines);
    let shown: Turn[] | undefined;
    const joinedAt = Date.now();
    const elapsedBefore = record.elapsedSeconds;
    call.current = createCall({
      voice: open?.voice ?? silentVoice,
      recognizer: open?.recognizer ?? null,
      level: open?.level ?? null,
      ringer: open?.ringer ?? null,
      async reply(turns, onDelta, signal) {
        const current = latest.current.record();
        const filter = createStageFilter();
        await ai.streamChat({
          system: interviewerSystem({
            problem: current.problem, style: current.style, minutes: current.minutes, locale: current.locale, stage: current.stage,
            elapsedMinutes: (elapsedBefore + (Date.now() - joinedAt) / 1000) / 60,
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
        if (filter.stage) latest.current.onStage(filter.stage);
      },
    }, (next) => {
      setState(next);
      if (next.turns !== shown) {
        shown = next.turns;
        latest.current.onTurns(next.turns);
      }
    }, record.turns);
    setJoining(false);
    await call.current.start();
  }, []);

  return {
    state,
    engines,
    joining,
    connected: Boolean(state && state.phase !== 'ended'),
    join,
    hangUp,
    submitText: (text: string) => void call.current?.submitText(text),
    setMuted: (muted: boolean) => call.current?.setMuted(muted),
    retry: () => void call.current?.retry(),
  };
}
