import { useEffect, useRef, useState } from 'react';
import { Eye, Mic, MicOff, PhoneOff, RotateCcw, Send } from 'lucide-react';
import { showBoardText } from '@shared/interview';
import { Countdown } from '../../components/Countdown';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import { formatDuration } from '../../lib/format';
import { messages } from './messages';
import type { InterviewRecord } from './records';
import type { useCall } from './useCall';

const BARS = 24;

/** The right side of the call: who is talking, the controls and the transcript. */
export function CallPanel({ record, call, elapsed, onEnd, board = true }: { record: Pick<InterviewRecord, 'turns' | 'minutes' | 'input' | 'locale'>; call: ReturnType<typeof useCall>; elapsed: number; onEnd: () => void; board?: boolean }) {
  const m = useMessages(messages);
  const [draft, setDraft] = useState('');
  const log = useRef<HTMLOListElement>(null);
  const { state, engines } = call;
  const phase = state?.phase ?? 'idle';
  const speaking = Boolean(state?.userSpeaking && !state.muted);
  const canHear = engines !== undefined && engines.hearing !== 'none';

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [record.turns, state?.interim]);

  const send = () => {
    if (!draft.trim() || phase === 'thinking' || phase === 'ringing') return;
    call.submitText(draft);
    setDraft('');
  };

  const problem = state?.problem;
  return (
    <div className="call">
      <div className="call-clock">
        <Countdown elapsed={elapsed} minutes={record.minutes} label={m.minutes(record.minutes)} />
        <span className="meter"><i style={{ width: `${Math.min(100, (elapsed / (record.minutes * 60)) * 100)}%` }} /></span>
      </div>
      <div className={`call-status phase-${phase}${speaking ? ' user-speaking' : ''}`} role="status" data-testid="call-status" data-phase={phase}>
        <div className="waveform" aria-hidden="true">
          {Array.from({ length: BARS }, (_, index) => (
            <i key={index} style={{ height: `${12 + (speaking ? (state?.level ?? 0) * 80 * Math.abs(Math.sin(index * 1.7)) : 0)}%` }} />
          ))}
        </div>
        <strong>{speaking ? m.youSpeaking : phase === 'listening' && !canHear ? m.yourTurn : m.phase[phase]}</strong>
        {engines && <small>{m.engines(m.engine[engines.speaking], m.engine[engines.hearing])}</small>}
      </div>

      {record.input === 'voice' && engines && !canHear && <p className="hint-box">{m.noMic}</p>}
      {problem && (
        <div className="form-error" role="alert">
          <p>{problem.kind === 'ai' ? m.aiFailed(problem.message) : problem.code === 'denied' ? m.denied : m.recognitionFailed}</p>
          <Button size="sm" onClick={call.retry}><RotateCcw size={13} />{m.retry}</Button>
        </div>
      )}

      <div className="call-controls">
        {board && <Button size="sm" disabled={!call.connected || phase === 'thinking' || phase === 'ringing'} onClick={() => call.submitText(showBoardText[record.locale])}><Eye size={14} />{m.showBoard}</Button>}
        {canHear && <Button size="sm" onClick={() => call.setMuted(!state?.muted)} aria-pressed={state?.muted}>{state?.muted ? <MicOff size={14} /> : <Mic size={14} />}{state?.muted ? m.unmute : m.mute}</Button>}
        <Button size="sm" variant="chaos" onClick={onEnd}><PhoneOff size={14} />{m.end}</Button>
      </div>

      <h4 className="panel-label">{m.transcript}</h4>
      <ol className="transcript" ref={log} data-testid="transcript">
        {record.turns.map((turn, index) => (
          <li key={index} className={turn.role}>
            <span>{turn.role === 'user' ? m.you : m.interviewer} · {formatDuration(turn.at)}</span>
            <p>{turn.content}</p>
          </li>
        ))}
        {state?.interim && <li className="user interim"><span>{m.you}</span><p>{state.interim}</p></li>}
      </ol>

      <form className="assistant-form" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={m.typeHere} aria-label={m.typeHere} maxLength={4000} disabled={!call.connected} />
        <button type="submit" className="icon-btn" aria-label={m.send} title={m.send} disabled={!call.connected || !draft.trim()}><Send size={14} /></button>
      </form>
    </div>
  );
}
