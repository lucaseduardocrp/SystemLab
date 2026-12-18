/** Encodes mono samples (-1..1) as a 16-bit PCM WAV file: a 44-byte header, then the samples. */
export function encodeWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const dataBytes = samples.length * 2;
  const bytes = new Uint8Array(44 + dataBytes);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  ascii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true); // size of the fmt chunk
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // bytes per second
  view.setUint16(32, 2, true); // bytes per frame
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(44 + i * 2, clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff), true);
  }
  return bytes;
}

/** The rate speech models want: enough for speech, and small (a minute of mono WAV is under 2 MB). */
export const SPEECH_SAMPLE_RATE = 16_000;

/** Mixes any number of channels down to one by averaging them. */
export function downmix(channels: readonly Float32Array[]): Float32Array {
  const first = channels[0];
  if (!first) return new Float32Array(0);
  if (channels.length === 1) return first;
  const out = new Float32Array(first.length);
  for (const channel of channels) {
    for (let i = 0; i < out.length; i++) out[i] = (out[i] ?? 0) + (channel[i] ?? 0);
  }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] ?? 0) / channels.length;
  return out;
}

/**
 * Converts mono samples between rates by linear interpolation, which is plenty for speech. Going down in
 * rate, each output sample averages the span it covers, so high frequencies do not fold back as noise.
 */
export function resample(samples: Float32Array, fromRate: number, toRate: number = SPEECH_SAMPLE_RATE): Float32Array {
  if (fromRate === toRate || samples.length === 0) return samples;
  const length = Math.floor((samples.length * toRate) / fromRate);
  const out = new Float32Array(length);
  const step = fromRate / toRate;
  for (let i = 0; i < length; i++) {
    const position = i * step;
    if (step > 1) {
      // Average the input samples this output sample stands for.
      const from = Math.floor(position);
      const to = Math.min(samples.length, Math.max(from + 1, Math.floor(position + step)));
      let sum = 0;
      for (let j = from; j < to; j++) sum += samples[j] ?? 0;
      out[i] = sum / (to - from);
    } else {
      const index = Math.floor(position);
      const fraction = position - index;
      const a = samples[index] ?? 0;
      const b = samples[Math.min(index + 1, samples.length - 1)] ?? a;
      out[i] = a + (b - a) * fraction;
    }
  }
  return out;
}
