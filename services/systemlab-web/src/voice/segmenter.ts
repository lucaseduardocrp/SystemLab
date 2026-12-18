import { createVoiceActivityDetector, rmsOf, type VadConfig } from './vad';

/** The step the detector works in. */
export const FRAME_MS = 20;

// Cuts a live microphone stream into utterances: a segment starts when speech starts (with a little audio from
// just before, so the first syllable is not lost) and ends after a pause. It is pure: it is fed raw samples and
// measures time in frames of the audio itself, so it is tested with synthetic sounds.

export interface SegmenterOptions {
  /** The rate of the samples that are pushed in. */
  sampleRate: number;
  /** A finished utterance, as mono samples at `sampleRate`. */
  onSegment: (samples: Float32Array) => void;
  vad?: Partial<VadConfig>;
  /** Silence after the last sound that closes an utterance. */
  endSilenceMs?: number;
  /** An utterance this long is cut and the next one starts at once. */
  maxSegmentMs?: number;
  /** An utterance with less sound than this is a cough or a click, not speech. */
  minLoudMs?: number;
  /** Audio kept from before the speech was detected. */
  preRollMs?: number;
  /** Silence kept after the last sound, so the end of a word is not cut. */
  tailMs?: number;
  /** Judges from the sound itself whether a pause ends the turn, instead of only timing it. */
  turnCheck?: TurnCheck;
}

export interface TurnCheck {
  /** Whether what was said so far sounds finished. A rejection leaves the usual silence in charge. */
  isComplete(samples: Float32Array): Promise<boolean>;
  /** Silence after which the question is asked, once per pause. */
  afterMs?: number;
  /** Silence that ends a turn judged unfinished. */
  maxSilenceMs?: number;
}

export interface Segmenter {
  push(samples: Float32Array): void;
  /** Forgets everything that is being collected. */
  reset(): void;
}

export const END_SILENCE_MS = 800;
export const MAX_SEGMENT_MS = 25_000;
export const MIN_LOUD_MS = 200;
export const PRE_ROLL_MS = 400;
export const TAIL_MS = 300;
export const TURN_CHECK_MS = 300;
export const TURN_MAX_SILENCE_MS = 1_600;
/** The most recent sound a turn is judged by. */
const TURN_WINDOW_MS = 8_000;

export function createSegmenter(options: SegmenterOptions): Segmenter {
  const frameLength = Math.max(1, Math.round((options.sampleRate * FRAME_MS) / 1000));
  const endSilence = Math.ceil((options.endSilenceMs ?? END_SILENCE_MS) / FRAME_MS);
  const maxFrames = Math.ceil((options.maxSegmentMs ?? MAX_SEGMENT_MS) / FRAME_MS);
  const minLoud = Math.ceil((options.minLoudMs ?? MIN_LOUD_MS) / FRAME_MS);
  const preRollFrames = Math.ceil((options.preRollMs ?? PRE_ROLL_MS) / FRAME_MS);
  const tailFrames = Math.ceil((options.tailMs ?? TAIL_MS) / FRAME_MS);
  const loudness = createVoiceActivityDetector(options.vad);
  const turn = options.turnCheck;
  const checkAfter = Math.ceil((turn?.afterMs ?? TURN_CHECK_MS) / FRAME_MS);
  const unfinishedSilence = Math.ceil((turn?.maxSilenceMs ?? TURN_MAX_SILENCE_MS) / FRAME_MS);
  const windowFrames = Math.ceil(TURN_WINDOW_MS / FRAME_MS);

  let pending = new Float32Array(0); // samples that do not fill a frame yet
  let frameIndex = 0;
  let preRoll: Float32Array[] = [];
  let segment: Float32Array[] | null = null;
  let loudFrames = 0;
  let lastLoud = 0; // index, inside the segment, of the last loud frame
  /** The silence that closes the pause in progress, and which pause a question was asked about. */
  let limit = endSilence;
  let pause = 0;
  let asked = -1;

  const newPause = () => {
    pause++;
    limit = endSilence;
  };

  const join = (frames: Float32Array[]) => {
    const out = new Float32Array(frames.length * frameLength);
    frames.forEach((frame, index) => out.set(frame, index * frameLength));
    return out;
  };

  const ask = (check: TurnCheck, frames: Float32Array[]) => {
    const mine = pause;
    asked = mine;
    check.isComplete(join(frames.slice(-windowFrames))).then(
      (complete) => {
        // The candidate went on talking, or the silence already closed the turn: the answer is stale.
        if (mine !== pause || !segment) return;
        if (complete) emit();
        else limit = unfinishedSilence;
      },
      () => undefined
    );
  };

  const emit = () => {
    const frames = segment;
    segment = null;
    newPause();
    if (!frames || loudFrames < minLoud) return;
    options.onSegment(join(frames.slice(0, Math.min(frames.length, lastLoud + 1 + tailFrames))));
  };

  const handleFrame = (frame: Float32Array) => {
    const result = loudness.push(rmsOf(frame), frameIndex * FRAME_MS);
    frameIndex++;

    if (!segment) {
      if (result.speaking) {
        segment = [...preRoll, frame];
        preRoll = [];
        loudFrames = result.loud ? 1 : 0;
        lastLoud = result.loud ? segment.length - 1 : 0;
      } else {
        preRoll.push(frame);
        if (preRoll.length > preRollFrames) preRoll.shift();
      }
      return;
    }

    segment.push(frame);
    if (result.loud) {
      loudFrames++;
      lastLoud = segment.length - 1;
      newPause();
    }
    const silentFor = segment.length - 1 - lastLoud;
    if (turn && silentFor >= checkAfter && asked !== pause && loudFrames >= minLoud) ask(turn, segment);
    if (silentFor >= limit) {
      emit();
    } else if (segment.length >= maxFrames) {
      emit();
      // Still talking: the next utterance starts where this one was cut.
      if (result.speaking) {
        segment = [];
        loudFrames = 0;
        lastLoud = 0;
      }
    }
  };

  return {
    push(samples) {
      let data = samples;
      if (pending.length) {
        data = new Float32Array(pending.length + samples.length);
        data.set(pending);
        data.set(samples, pending.length);
      }
      let offset = 0;
      while (offset + frameLength <= data.length) {
        handleFrame(data.slice(offset, offset + frameLength));
        offset += frameLength;
      }
      pending = data.slice(offset);
    },
    reset() {
      pending = new Float32Array(0);
      preRoll = [];
      segment = null;
      loudFrames = 0;
      lastLoud = 0;
      newPause();
      loudness.reset();
    }
  };
}
