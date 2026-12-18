// Says the reply sentence by sentence. Every sentence starts being prepared the moment it is added, so
// while one plays the next is already fetched; playback is strictly in order and can be stopped at once.
// Adapted from LinguoDeck.

export interface VoiceClip {
  /** Plays the clip; resolves when it ends or is cancelled. */
  play(): Promise<void>;
  cancel(): void;
}

export interface Voice {
  /** Resolves with a clip once its audio is ready, or rejects when the voice cannot say it. */
  prepare(text: string, signal?: AbortSignal): Promise<VoiceClip>;
}

export interface SpeechQueue {
  add(text: string): void;
  /** No more sentences will be added: the queue is done when the last one has played. */
  finish(): void;
  /** Stops the audio now. Returns the sentences that were played to the end. */
  cancel(): string[];
  readonly done: Promise<void>;
}

export function createSpeechQueue(voice: Voice, onSentenceStart?: (index: number) => void): SpeechQueue {
  const entries: { text: string; clip: Promise<VoiceClip | null> }[] = [];
  const played: string[] = [];
  const abort = new AbortController();
  let finished = false;
  let cancelled = false;
  let current: VoiceClip | null = null;
  let wake: (() => void) | null = null;

  const signal = () => {
    wake?.();
    wake = null;
  };

  const run = async (): Promise<void> => {
    for (let i = 0; ; i++) {
      while (i >= entries.length && !finished && !cancelled) await new Promise<void>((resolve) => { wake = resolve; });
      if (cancelled || i >= entries.length) return;
      const clip = await entries[i].clip;
      if (cancelled) return;
      onSentenceStart?.(i);
      // A sentence the voice could not say still counts as said, silently.
      if (clip) {
        current = clip;
        await clip.play().catch(() => undefined);
        current = null;
      }
      if (cancelled) return;
      played.push(entries[i].text);
    }
  };

  const done = run();
  return {
    add(text) {
      if (cancelled || finished) return;
      entries.push({ text, clip: voice.prepare(text, abort.signal).catch(() => null) });
      signal();
    },
    finish() {
      finished = true;
      signal();
    },
    cancel() {
      if (!cancelled) {
        cancelled = true;
        abort.abort();
        current?.cancel();
        signal();
      }
      return [...played];
    },
    done,
  };
}
