// The interview call. Nothing is pressed: it rings, the interviewer answers and from then on it listens
// all the time. The candidate's turn ends after a pause, the reply is streamed and spoken sentence by
// sentence while the rest is still being written, and the candidate can talk over it. Typing works at any
// moment and is the only input when there is no microphone. Every browser API comes in through a small
// interface, so the loop is tested with fakes. Adapted from LinguoDeck's conversation controller.

import type { Recognizer, RecognizerError } from './recognizer';
import { createSentenceSplitter, speakable } from './sentences';
import { createSpeechQueue, type SpeechQueue, type Voice } from './speechQueue';
import { createVoiceActivityDetector, type VadConfig } from './vad';

export type CallPhase = 'idle' | 'ringing' | 'ai_speaking' | 'listening' | 'thinking' | 'error' | 'ended';

export interface Turn { role: 'user' | 'assistant'; content: string; /** Seconds into the call. */ at: number }

export type CallProblem = { kind: 'ai'; message: string } | { kind: 'recognition'; code: RecognizerError };

export interface CallState {
  phase: CallPhase;
  turns: Turn[];
  muted: boolean;
  /** What is being heard right now, before it becomes a turn. */
  interim: string;
  /** The candidate is making sound right now. */
  userSpeaking: boolean;
  /** Microphone level 0..1, for drawing. */
  level: number;
  problem?: CallProblem;
}

/** The microphone level, a few times a second, for noticing speech over the interviewer. */
export interface LevelMonitor {
  start(onLevel: (rms: number) => void): void;
  stop(): void;
}

export interface Ringer {
  ring(cycles: number): Promise<void>;
  hangUp(): void;
  cancel(): void;
}

export interface CallDeps {
  /** The interviewer's reply to the turns so far, handed over as it is written. */
  reply(turns: Turn[], onDelta: (text: string) => void, signal: AbortSignal): Promise<void>;
  voice: Voice;
  /** null when nothing can listen: the candidate types. */
  recognizer: Recognizer | null;
  /** null when there is no microphone: the candidate cannot talk over the interviewer. */
  level?: LevelMonitor | null;
  ringer?: Ringer | null;
  vad?: Partial<VadConfig>;
  replyTimeoutMs?: number;
  /** Silence after the last words that closes the candidate's turn. */
  silenceMs?: number;
  ringCycles?: number;
  now?: () => number;
}

export interface CallController {
  state(): CallState;
  /** Rings and lets the interviewer open (or carry on, when there are earlier turns). */
  start(): Promise<void>;
  /** A turn typed by the candidate. Ignored while a reply is on its way. */
  submitText(text: string): Promise<void>;
  setMuted(muted: boolean): void;
  /** Asks again after a failed reply, or listens again after a recognition failure. */
  retry(): Promise<void>;
  /** Stops everything and returns the transcript. */
  end(): Turn[];
}

export const INTERRUPTED_MARK = '[…]';
const DEFAULT_SILENCE_MS = 900;
const RESTART_MS = 150;
/** A recognition session that ends sooner than this failed to start rather than heard silence. */
const QUICK_END_MS = 500;
const MAX_QUICK_ENDS = 5;

export function createCall(deps: CallDeps, onChange: (state: CallState) => void, earlier: Turn[] = []): CallController {
  const now = deps.now ?? Date.now;
  const silenceMs = deps.silenceMs ?? DEFAULT_SILENCE_MS;
  const timeoutMs = deps.replyTimeoutMs ?? 120_000;
  const detector = createVoiceActivityDetector(deps.vad);
  const startedAt = now() - (earlier.at(-1)?.at ?? 0) * 1000;

  let current: CallState = { phase: 'idle', turns: earlier, muted: false, interim: '', userSpeaking: false, level: 0 };
  let ended = false;
  let heard = '';
  let interimNow = '';
  let silenceTimer: ReturnType<typeof setTimeout> | undefined;

  let recRound = 0;
  let recActive = false;
  let recStartedAt = 0;
  let quickEnds = 0;
  let recRestart: ReturnType<typeof setTimeout> | undefined;

  let run = 0;
  let abort: AbortController | null = null;
  let queue: SpeechQueue | null = null;
  let turnsBefore: Turn[] = earlier;
  let sentences: string[] = [];

  const set = (patch: Partial<CallState>) => {
    current = { ...current, ...patch };
    onChange(current);
  };
  const turn = (role: Turn['role'], content: string): Turn => ({ role, content, at: Math.round((now() - startedAt) / 1000) });
  const join = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(' ');

  const clearTimer = () => {
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = undefined;
  };

  const stopAi = (): string[] => {
    abort?.abort();
    abort = null;
    const played = queue?.cancel() ?? [];
    queue = null;
    return played;
  };

  // --- The interviewer's turn ----------------------------------------------

  const say = (raw: string, mine: number) => {
    const text = speakable(raw);
    if (mine !== run || ended || !text) return;
    queue ??= createSpeechQueue(deps.voice, (index) => { if (mine === run && index === 0) set({ phase: 'ai_speaking' }); });
    sentences.push(text);
    queue.add(text);
  };

  const answer = async (): Promise<void> => {
    if (ended) return;
    const mine = ++run;
    stopAi();
    turnsBefore = current.turns;
    sentences = [];
    set({ phase: 'thinking', problem: undefined, interim: '' });
    const controller = new AbortController();
    abort = controller;
    const splitter = createSentenceSplitter();
    let written = '';
    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => { timedOut = true; controller.abort(); reject(new Error('timeout')); }, timeoutMs);
    });
    timeout.catch(() => undefined);
    try {
      const pending = deps.reply(turnsBefore, (delta) => {
        if (mine !== run) return;
        if (timer) clearTimeout(timer);
        written += delta;
        set({ turns: [...turnsBefore, turn('assistant', written.trimStart())] });
        for (const sentence of splitter.push(delta)) say(sentence, mine);
      }, controller.signal);
      pending.catch(() => undefined);
      await Promise.race([pending, timeout]);
    } catch (error) {
      if (mine !== run || ended) return;
      if (!written.trim()) {
        stopAi();
        const message = timedOut ? 'timeout' : error instanceof Error ? error.message : String(error);
        set({ phase: 'error', problem: { kind: 'ai', message }, turns: turnsBefore });
        return;
      }
      // The reply broke off midway: keep and say what there is.
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (mine !== run || ended) return;
    for (const sentence of splitter.flush()) say(sentence, mine);
    const speaking = queue as SpeechQueue | null;
    speaking?.finish();
    await speaking?.done;
    if (mine !== run || ended) return;
    queue = null;
    listen();
  };

  // --- The candidate's turn -------------------------------------------------

  const finishTurn = () => {
    clearTimer();
    // Still making sound, even if recognition has not caught up: keep waiting.
    if (current.userSpeaking && interimNow && !current.muted) {
      silenceTimer = setTimeout(finishTurn, 200);
      return;
    }
    const text = join(heard, interimNow);
    heard = '';
    interimNow = '';
    if (!text || ended) return;
    set({ turns: [...current.turns, turn('user', text)], interim: '' });
    void answer();
  };

  /** The candidate went on talking after their turn was handed over: take it back. */
  const takeTurnBack = () => {
    if (current.phase !== 'thinking') return;
    const last = turnsBefore.at(-1);
    if (last?.role !== 'user') return;
    run++;
    stopAi();
    heard = join(last.content, heard);
    set({ phase: 'listening', turns: turnsBefore.slice(0, -1), problem: undefined });
  };

  const accepting = () => !ended && !current.muted && (current.phase === 'listening' || current.phase === 'thinking');

  const hear = (text: string, final: boolean) => {
    const clean = text.trim();
    if (clean.length < 2 || !accepting()) return;
    takeTurnBack();
    if (final) {
      heard = join(heard, clean);
      interimNow = '';
    } else {
      interimNow = clean;
    }
    set({ interim: join(heard, interimNow) });
    clearTimer();
    // A recognizer that only sends interim text never says it is done: give it longer, then take what is there.
    silenceTimer = setTimeout(finishTurn, final ? silenceMs : silenceMs + 600);
  };

  // --- Recognition -------------------------------------------------------------

  const shouldListen = () => !ended && !current.muted && current.phase !== 'error' && current.phase !== 'idle';

  const startRecognition = () => {
    if (!deps.recognizer || recActive || !shouldListen()) return;
    recActive = true;
    recStartedAt = now();
    const mine = ++recRound;
    deps.recognizer.start({
      onFinal: (text) => { if (mine === recRound) hear(text, true); },
      onInterim: (text) => { if (mine === recRound) hear(text, false); },
      onError: (code) => {
        if (mine !== recRound || ended || code === 'no_speech') return;
        recRound++;
        recActive = false;
        clearTimer();
        set({ phase: 'error', problem: { kind: 'recognition', code } });
      },
      onEnd: () => {
        if (mine !== recRound) return;
        recActive = false;
        if (!shouldListen()) return;
        quickEnds = now() - recStartedAt < QUICK_END_MS ? quickEnds + 1 : 0;
        if (quickEnds >= MAX_QUICK_ENDS) {
          set({ phase: 'error', problem: { kind: 'recognition', code: 'other' } });
          return;
        }
        recRestart = setTimeout(startRecognition, quickEnds > 0 ? RESTART_MS * 4 : RESTART_MS);
      },
    });
  };

  const stopRecognition = () => {
    if (recRestart) clearTimeout(recRestart);
    recRestart = undefined;
    recRound++;
    recActive = false;
    deps.recognizer?.stop();
  };

  const listen = () => {
    if (ended) return;
    set({ phase: 'listening', problem: undefined });
    startRecognition();
  };

  // --- Talking over the interviewer ---------------------------------------------

  const onLevel = (rms: number) => {
    if (ended) return;
    const frame = detector.push(current.muted ? 0 : rms, now());
    if (frame.speaking !== current.userSpeaking || Math.abs(frame.level - current.level) > 0.05) set({ userSpeaking: frame.speaking, level: frame.level });
    if (frame.sustained && current.phase === 'ai_speaking' && !current.muted) {
      run++;
      const played = stopAi();
      heard = '';
      interimNow = '';
      set({ phase: 'listening', turns: [...turnsBefore, turn('assistant', [...played, INTERRUPTED_MARK].join(' '))], interim: '' });
    }
  };

  return {
    state: () => current,

    async start() {
      if (current.phase !== 'idle') return;
      set({ phase: 'ringing' });
      deps.level?.start(onLevel);
      if (deps.ringer) await deps.ringer.ring(deps.ringCycles ?? 2);
      if (ended) return;
      startRecognition();
      // Coming back to a call where the interviewer already asked something: just listen.
      if (current.turns.at(-1)?.role === 'assistant') listen();
      else await answer();
    },

    async submitText(text) {
      const clean = text.trim();
      // Talking over the interviewer by typing is fine; while it is still thinking there is nothing to answer yet.
      if (!clean || ended || current.phase === 'thinking' || current.phase === 'ringing' || current.phase === 'idle') return;
      if (current.phase === 'ai_speaking') { run++; stopAi(); }
      clearTimer();
      heard = '';
      interimNow = '';
      set({ turns: [...current.turns, turn('user', clean)], interim: '' });
      await answer();
    },

    setMuted(muted) {
      if (ended || current.muted === muted) return;
      detector.reset();
      if (muted) {
        clearTimer();
        heard = '';
        interimNow = '';
        stopRecognition();
        set({ muted, interim: '', userSpeaking: false, level: 0 });
      } else {
        set({ muted });
        startRecognition();
      }
    },

    async retry() {
      if (ended || current.phase !== 'error') return;
      if (current.problem?.kind === 'recognition') {
        quickEnds = 0;
        listen();
        return;
      }
      await answer();
    },

    end() {
      if (ended) return current.turns;
      let turns = current.turns;
      // What the candidate was saying when the call ended still counts; an unanswered reply does not.
      const unfinished = join(heard, interimNow);
      if (current.phase === 'thinking') turns = turnsBefore;
      if (unfinished) turns = [...turns, turn('user', unfinished)];
      ended = true;
      run++;
      stopAi();
      clearTimer();
      stopRecognition();
      deps.level?.stop();
      deps.ringer?.cancel();
      deps.ringer?.hangUp();
      set({ phase: 'ended', turns, interim: '', userSpeaking: false, level: 0 });
      return turns;
    },
  };
}
