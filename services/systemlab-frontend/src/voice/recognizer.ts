// Turns the microphone into finished sentences: it cuts the sound at the pauses and has a transcription
// service write each piece down. To the call it looks like any other recognizer. Adapted from LinguoDeck.

import { createSegmenter } from './segmenter';
import { encodeWav, resample, SPEECH_SAMPLE_RATE } from './wav';

export type RecognizerError = 'denied' | 'no_speech' | 'network' | 'other';

export interface RecognizerHandlers {
  onFinal(text: string): void;
  /** What is being heard right now; replaced by the next call. */
  onInterim?(text: string): void;
  onError(code: RecognizerError): void;
  /** It stopped listening (silence or stop()). */
  onEnd(): void;
}

export interface Recognizer {
  start(handlers: RecognizerHandlers): void;
  stop(): void;
}

/** The microphone as raw samples. `stop` must not close the stream: another part of the call owns it. */
export interface PcmCapture {
  readonly sampleRate: number;
  start(onSamples: (samples: Float32Array) => void): void;
  stop(): void;
}

export interface UtteranceRecognizerDeps {
  capture: PcmCapture;
  /** The text of one 16 kHz mono WAV. */
  transcribe: (wav: Uint8Array, signal: AbortSignal) => Promise<string>;
  /** False while the AI speaks or the candidate is muted: what is heard then is not an answer. */
  canTranscribe?: () => boolean;
  /** Whether what was just said sounds like a finished turn, so the silence need not be waited out. */
  turnComplete?: (wav: Uint8Array, signal: AbortSignal) => Promise<boolean>;
  endSilenceMs?: number;
}

export function createUtteranceRecognizer(deps: UtteranceRecognizerDeps): Recognizer {
  let session: { abort: AbortController; handlers: RecognizerHandlers } | null = null;
  let queue: Promise<void> = Promise.resolve();
  const allowed = () => deps.canTranscribe?.() ?? true;

  const stop = () => {
    const current = session;
    if (!current) return;
    session = null;
    current.abort.abort();
    deps.capture.stop();
    current.handlers.onEnd();
  };

  return {
    start(handlers) {
      stop();
      const abort = new AbortController();
      const mine = { abort, handlers };
      session = mine;
      queue = Promise.resolve();
      const stale = () => abort.signal.aborted || session !== mine;

      /** One utterance after another, so results never arrive out of order. */
      const transcribe = (wav: Uint8Array) => {
        queue = queue.then(async () => {
          for (let attempt = 1; !stale(); attempt++) {
            try {
              const text = (await deps.transcribe(wav, abort.signal)).trim();
              if (!stale() && text) handlers.onFinal(text);
              return;
            } catch {
              if (stale()) return;
              if (attempt < 2) continue; // a hiccup of the service: once more
              handlers.onError('network');
              if (session === mine) stop();
              return;
            }
          }
        });
      };

      const toWav = (samples: Float32Array) => encodeWav(resample(samples, deps.capture.sampleRate, SPEECH_SAMPLE_RATE), SPEECH_SAMPLE_RATE);
      const judge = deps.turnComplete;
      const segmenter = createSegmenter({
        sampleRate: deps.capture.sampleRate,
        endSilenceMs: deps.endSilenceMs,
        ...(judge ? { turnCheck: { isComplete: (samples: Float32Array) => (allowed() ? judge(toWav(samples), abort.signal) : Promise.resolve(false)) } } : {}),
        onSegment: (samples) => { if (session === mine && allowed()) transcribe(toWav(samples)); },
      });
      deps.capture.start((samples) => { if (session === mine) segmenter.push(samples); });
    },
    stop,
  };
}
