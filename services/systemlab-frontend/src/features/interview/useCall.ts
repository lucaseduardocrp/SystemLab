// Connects the voice call to a screen: opens and closes the devices and keeps the turns. What the interviewer is
// told before every reply is up to the screen.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@shared/i18n/locale';
import { openCallDevices, silentVoice, type CallDevices } from '../../voice/browser';
import { createCall, type CallController, type CallState, type Turn } from '../../voice/call';

export interface CallSession { input: 'voice' | 'text'; locale: Locale; turns: Turn[]; elapsedSeconds: number }

export interface CallOptions {
  /** The latest session: read when joining. */
  session: () => CallSession;
  onTurns: (turns: Turn[]) => void;
  reply: (turns: Turn[], elapsedSeconds: number, onDelta: (text: string) => void, signal: AbortSignal) => Promise<void>;
}

export function useCall(options: CallOptions) {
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
    const session = latest.current.session();
    const open = session.input === 'voice'
      ? await openCallDevices(session.locale, () => {
        const current = call.current?.state();
        return Boolean(current && !current.muted && (current.phase === 'listening' || current.phase === 'thinking'));
      })
      : null;
    if (!alive.current) { open?.close(); return; }
    devices.current = open;
    setEngines(open?.engines);
    let shown: Turn[] | undefined;
    const joinedAt = Date.now();
    const elapsedBefore = session.elapsedSeconds;
    call.current = createCall({
      voice: open?.voice ?? silentVoice,
      recognizer: open?.recognizer ?? null,
      level: open?.level ?? null,
      ringer: open?.ringer ?? null,
      reply: (turns, onDelta, signal) => latest.current.reply(turns, elapsedBefore + (Date.now() - joinedAt) / 1000, onDelta, signal),
    }, (next) => {
      setState(next);
      if (next.turns !== shown) {
        shown = next.turns;
        latest.current.onTurns(next.turns);
      }
    }, session.turns);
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
