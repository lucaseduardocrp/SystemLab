// Voice-activity detection on the microphone level, for talking over the AI (barge-in) and for not
// cutting the learner off while they are still speaking. The detector is pure: it is fed one level
// (RMS, 0..1) at a time with the time it was measured, so it is tested with synthetic sequences.

export interface VadConfig {
  /** Speech needs to be this many times louder than the background noise. */
  ratio: number;
  /** ...and at least this loud, so a silent room does not turn a breath into speech. */
  minLevel: number;
  /** How long the level must stay above the threshold to count as the learner talking over the AI. */
  sustainMs: number;
  /** A dip shorter than this does not end a burst (consonants, short pauses). */
  hangoverMs: number;
  /** How fast the noise floor follows the background (0..1 per frame): up slowly, down faster. */
  floorRise: number;
  floorFall: number;
  /** The floor never goes below this, or a perfect silence makes any whisper "speech". */
  floorMin: number;
}

export const DEFAULT_VAD: VadConfig = {
  ratio: 2.6,
  minLevel: 0.02,
  sustainMs: 250,
  hangoverMs: 300,
  floorRise: 0.02,
  floorFall: 0.2,
  floorMin: 0.003
};

export interface VadFrame {
  /** This very frame is above the noise threshold (no hangover): what to count to measure how much was said. */
  loud: boolean;
  /** The learner is making sound above the noise right now (with a short hangover). */
  speaking: boolean;
  /** The sound has lasted long enough to be deliberate: talking over the AI, not a cough or a click. */
  sustained: boolean;
  /** 0..1, for drawing how loud the learner is. */
  level: number;
}

export interface VoiceActivityDetector {
  push(rms: number, nowMs: number): VadFrame;
  /** Forgets the burst in progress (the learner was muted, or the AI changed turn). */
  reset(): void;
}

export function createVoiceActivityDetector(config: Partial<VadConfig> = {}): VoiceActivityDetector {
  const c = { ...DEFAULT_VAD, ...config };
  let floor = c.floorMin * 4;
  let burstStart: number | null = null;
  let lastLoud = -Infinity;

  return {
    push(rms, nowMs) {
      const level = Math.max(0, Math.min(1, rms));
      const threshold = Math.max(c.minLevel, floor * c.ratio);
      const loud = level > threshold;
      if (loud) {
        if (burstStart === null) burstStart = nowMs;
        lastLoud = nowMs;
      } else {
        if (nowMs - lastLoud > c.hangoverMs) burstStart = null;
        // The background is only learned from frames that are not speech, so speech never raises it.
        const rate = level > floor ? c.floorRise : c.floorFall;
        floor = Math.max(c.floorMin, floor + (level - floor) * rate);
      }
      const speaking = burstStart !== null && nowMs - lastLoud <= c.hangoverMs;
      const sustained = speaking && burstStart !== null && lastLoud - burstStart >= c.sustainMs;
      return { loud, speaking, sustained, level: Math.min(1, level / (threshold * 3)) };
    },
    reset() {
      burstStart = null;
      lastLoud = -Infinity;
    }
  };
}

/** Root-mean-square level of a block of time-domain samples (0..1, centred on 0 or on 128). */
export function rmsOf(samples: ArrayLike<number>, centre = 0): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i] - centre;
    sum += v * v;
  }
  return Math.sqrt(sum / samples.length);
}
