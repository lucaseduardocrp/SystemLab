import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCall, INTERRUPTED_MARK, type CallDeps, type CallState, type Turn } from './call';
import { createUtteranceRecognizer, type RecognizerHandlers } from './recognizer';
import { createSentenceSplitter } from './sentences';
import { createSegmenter } from './segmenter';
import { encodeWav } from './wav';
import type { Voice } from './speechQueue';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function setup(overrides: Partial<CallDeps> = {}, earlier: Turn[] = []) {
  const said: string[] = [];
  let handlers: RecognizerHandlers | null = null;
  let onLevel: (rms: number) => void = () => undefined;
  let release: (() => void) | null = null;
  const hold = { value: false };
  const voice: Voice = {
    async prepare(text) {
      return {
        play: () => new Promise<void>((resolve) => { said.push(text); if (hold.value) release = resolve; else resolve(); }),
        cancel: () => release?.(),
      };
    },
  };
  let state: CallState | undefined;
  const reply = vi.fn(async (_turns: Turn[], emit: (text: string) => void) => { emit('Tell me about '); emit('the requirements. '); });
  const call = createCall({
    reply, voice, silenceMs: 500, ringer: null,
    recognizer: { start: (next) => { handlers = next; }, stop: () => undefined },
    level: { start: (listener) => { onLevel = listener; }, stop: () => undefined },
    ...overrides,
  }, (next) => { state = next; }, earlier);
  return { call, said, reply, hold, state: () => state!, speak: (text: string) => handlers!.onFinal(text), handlers: () => handlers!, level: (rms: number) => onLevel(rms) };
}

const settle = () => vi.advanceTimersByTimeAsync(0);

describe('interview call', () => {
  it('opens with the interviewer, speaks it and then listens', async () => {
    const t = setup();
    await t.call.start();
    expect(t.said).toEqual(['Tell me about the requirements.']);
    expect(t.state().phase).toBe('listening');
    expect(t.state().turns).toMatchObject([{ role: 'assistant', content: 'Tell me about the requirements. ' }]);
  });

  it('closes the turn after a pause and answers it', async () => {
    const t = setup();
    await t.call.start();
    t.speak('ten thousand users');
    await vi.advanceTimersByTimeAsync(200);
    t.speak('per second');
    await vi.advanceTimersByTimeAsync(499);
    expect(t.reply).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(t.reply).toHaveBeenCalledTimes(2);
    expect(t.state().turns[1]).toMatchObject({ role: 'user', content: 'ten thousand users per second' });
  });

  it('stops talking when the candidate talks over it', async () => {
    const t = setup();
    t.hold.value = true;
    void t.call.start();
    await settle();
    expect(t.state().phase).toBe('ai_speaking');
    for (let i = 0; i < 10; i++) { t.level(0.3); await vi.advanceTimersByTimeAsync(60); }
    expect(t.state().phase).toBe('listening');
    expect(t.state().turns[0].content).toBe(INTERRUPTED_MARK);
  });

  it('accepts typed turns, and reports a failed reply that can be retried', async () => {
    let fail = true;
    const t = setup({ recognizer: null, level: null, reply: async (_turns, emit) => { if (fail) throw new Error('no key'); emit('Good answer.'); } });
    await t.call.start();
    expect(t.state()).toMatchObject({ phase: 'error', problem: { kind: 'ai', message: 'no key' } });
    fail = false;
    await t.call.retry();
    await t.call.submitText('I would shard by user id');
    expect(t.state().turns.map((turn) => turn.role)).toEqual(['assistant', 'user', 'assistant']);
  });

  it('listens without speaking again when the interviewer had the last word', async () => {
    const t = setup({}, [{ role: 'assistant', content: 'And storage?', at: 30 }]);
    await t.call.start();
    expect(t.reply).not.toHaveBeenCalled();
    expect(t.state().phase).toBe('listening');
  });

  it('keeps what was being said when the call ends, and ignores mute input', async () => {
    const t = setup();
    await t.call.start();
    t.call.setMuted(true);
    t.speak('ignored while muted');
    t.call.setMuted(false);
    t.speak('a queue would help');
    const turns = t.call.end();
    expect(turns.at(-1)).toMatchObject({ role: 'user', content: 'a queue would help' });
    expect(t.state().phase).toBe('ended');
  });
});

describe('audio pieces', () => {
  it('splits sentences without breaking numbers or abbreviations', () => {
    const splitter = createSentenceSplitter();
    expect(splitter.push('Use e.g. 3.5 nodes. Then what')).toEqual(['Use e.g. 3.5 nodes.']);
    expect(splitter.flush()).toEqual(['Then what']);
  });

  const tone = (ms: number, amplitude: number) => Float32Array.from({ length: (16_000 * ms) / 1000 }, (_, i) => Math.sin(i / 3) * amplitude);

  it('cuts an utterance at the pause and ignores clicks', () => {
    const segments: number[] = [];
    const segmenter = createSegmenter({ sampleRate: 16_000, onSegment: (samples) => segments.push(samples.length / 16) });
    for (const piece of [tone(300, 0), tone(60, 0.4), tone(1200, 0), tone(900, 0.4), tone(1200, 0)]) segmenter.push(piece);
    expect(segments).toHaveLength(1);
    expect(segments[0]).toBeGreaterThan(900);
    expect(segments[0]).toBeLessThan(2100);
  });

  it('transcribes each utterance as a WAV', async () => {
    let feed: (samples: Float32Array) => void = () => undefined;
    const heard: string[] = [];
    const recognizer = createUtteranceRecognizer({
      capture: { sampleRate: 16_000, start: (listener) => { feed = listener; }, stop: () => undefined },
      transcribe: async (wav) => { expect(new TextDecoder().decode(wav.slice(0, 4))).toBe('RIFF'); return 'hello'; },
    });
    recognizer.start({ onFinal: (text) => heard.push(text), onError: () => undefined, onEnd: () => undefined });
    feed(tone(900, 0.4));
    feed(tone(1500, 0));
    await settle();
    expect(heard).toEqual(['hello']);
    expect(encodeWav(new Float32Array(2), 16_000)).toHaveLength(48);
  });
});
