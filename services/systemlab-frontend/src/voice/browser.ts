// The only place that touches the browser's audio APIs: the ring, playback, the microphone level and
// samples, and the built-in recognition and synthesis. Adapted from LinguoDeck.

import type { Locale } from '@shared/i18n/locale';
import type { VoiceStatus } from '@shared/types/api';
import { voiceApi } from '../api/voice';
import type { LevelMonitor, Ringer } from './call';
import { createUtteranceRecognizer, type PcmCapture, type Recognizer, type RecognizerError } from './recognizer';
import type { Voice } from './speechQueue';
import { rmsOf } from './vad';
// Kept as a file of its own: an inlined data: module is refused under stricter content policies.
import WORKLET_URL from './pcm-capture.worklet.js?url&no-inline';

const RING_ON_MS = 600;
const RING_OFF_MS = 450;
const LEVEL_INTERVAL_MS = 60;

function createRinger(context: AudioContext): Ringer {
  const tone = (frequencies: number[], startMs: number, durationMs: number, gain: number) => {
    const start = context.currentTime + startMs / 1000;
    const end = start + durationMs / 1000;
    const master = context.createGain();
    master.gain.setValueAtTime(0, start);
    master.gain.linearRampToValueAtTime(gain, start + 0.03);
    master.gain.setValueAtTime(gain, end - 0.05);
    master.gain.linearRampToValueAtTime(0, end);
    master.connect(context.destination);
    for (const frequency of frequencies) {
      const oscillator = context.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.connect(master);
      oscillator.start(start);
      oscillator.stop(end + 0.02);
    }
    return () => master.disconnect();
  };
  let stops: (() => void)[] = [];
  let finish: (() => void) | null = null;
  return {
    ring(cycles) {
      return new Promise((resolve) => {
        for (let i = 0; i < cycles; i++) stops.push(tone([440, 480], i * (RING_ON_MS + RING_OFF_MS), RING_ON_MS, 0.06));
        const timer = setTimeout(resolve, cycles * (RING_ON_MS + RING_OFF_MS) - RING_OFF_MS + 200);
        finish = () => { clearTimeout(timer); resolve(); };
      });
    },
    cancel() {
      stops.forEach((stop) => stop());
      stops = [];
      finish?.();
      finish = null;
    },
    hangUp() {
      tone([425], 0, 130, 0.05);
      tone([425], 230, 130, 0.05);
    },
  };
}

/** A voice from audio the API sends (Kokoro or OpenAI), decoded before it is needed so it starts at once. */
function apiVoice(context: AudioContext, locale: Locale): Voice {
  return {
    async prepare(text, signal) {
      const buffer = await context.decodeAudioData(await voiceApi.speak(text, locale, signal));
      let source: AudioBufferSourceNode | null = null;
      return {
        play: () => new Promise<void>((resolve) => {
          source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(context.destination);
          source.onended = () => resolve();
          void context.resume().catch(() => undefined);
          source.start();
        }),
        cancel: () => { try { source?.stop(); } catch { /* not started or already ended */ } },
      };
    },
  };
}

/** The browser's own synthesis. Some browsers never report the end, so a time limit stands in for it. */
function synthesisVoice(locale: Locale): Voice {
  const synth = window.speechSynthesis as SpeechSynthesis | undefined;
  return {
    async prepare(text) {
      return {
        play: () => new Promise<void>((resolve) => {
          if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return resolve();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = locale === 'pt-BR' ? 'pt-BR' : 'en-US';
          const voice = synth.getVoices().find((item) => item.lang.replace('_', '-').startsWith(utterance.lang.slice(0, 2)));
          if (voice) utterance.voice = voice;
          const done = () => { clearTimeout(watchdog); resolve(); };
          const watchdog = setTimeout(() => { synth.cancel(); done(); }, 3000 + text.split(/\s+/).length * 450);
          utterance.onend = done;
          utterance.onerror = done;
          synth.speak(utterance);
        }),
        cancel: () => synth?.cancel(),
      };
    },
  };
}

/** Nothing is played: the interviewer only writes. */
export const silentVoice: Voice = { prepare: async () => ({ play: async () => undefined, cancel: () => undefined }) };

/** The API's voice with the browser's behind it; after two failures in a row only the browser is used. */
function withFallback(primary: Voice, fallback: Voice): Voice {
  let failures = 0;
  return {
    async prepare(text, signal) {
      if (failures >= 2) return fallback.prepare(text, signal);
      try {
        const clip = await primary.prepare(text, signal);
        failures = 0;
        return clip;
      } catch (error) {
        if (signal?.aborted) throw error;
        failures++;
        return fallback.prepare(text, signal);
      }
    },
  };
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

const errorOf = (code: string): RecognizerError => (code === 'not-allowed' || code === 'service-not-allowed' ? 'denied' : code === 'no-speech' ? 'no_speech' : code === 'network' ? 'network' : 'other');

/** The browser's speech recognition, or null where there is none. */
function browserRecognizer(locale: Locale): Recognizer | null {
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;
  let active: RecognitionLike | null = null;
  return {
    start(handlers) {
      active?.abort();
      const recognition = new Ctor();
      active = recognition;
      recognition.lang = locale === 'pt-BR' ? 'pt-BR' : 'en-US';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) handlers.onFinal(result[0]?.transcript ?? '');
          else interim += result[0]?.transcript ?? '';
        }
        handlers.onInterim?.(interim);
      };
      recognition.onerror = (event) => handlers.onError(errorOf(event.error));
      recognition.onend = () => { if (active === recognition) active = null; handlers.onEnd(); };
      try {
        recognition.start();
      } catch {
        handlers.onError('other');
      }
    },
    stop: () => active?.stop(),
  };
}

async function pcmCapture(context: AudioContext, stream: MediaStream): Promise<PcmCapture | null> {
  if (!context.audioWorklet || typeof AudioWorkletNode === 'undefined') return null;
  try {
    await context.audioWorklet.addModule(WORKLET_URL);
  } catch {
    return null;
  }
  let nodes: AudioNode[] = [];
  return {
    sampleRate: context.sampleRate,
    start(onSamples) {
      const source = context.createMediaStreamSource(stream);
      const node = new AudioWorkletNode(context, 'pcm-capture');
      node.port.onmessage = (event: MessageEvent<Float32Array>) => onSamples(event.data);
      // The node is only processed while it leads somewhere; a muted gain keeps it running without a sound.
      const silent = context.createGain();
      silent.gain.value = 0;
      source.connect(node);
      node.connect(silent);
      silent.connect(context.destination);
      nodes = [source, node, silent];
    },
    stop() {
      for (const node of nodes) node.disconnect();
      nodes = [];
    },
  };
}

function levelMonitor(context: AudioContext, stream: MediaStream): LevelMonitor {
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    start(onLevel) {
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      timer = setInterval(() => { analyser.getFloatTimeDomainData(samples); onLevel(rmsOf(samples)); }, LEVEL_INTERVAL_MS);
    },
    stop() {
      clearInterval(timer);
    },
  };
}

export interface CallDevices {
  voice: Voice;
  recognizer: Recognizer | null;
  level: LevelMonitor | null;
  ringer: Ringer;
  /** What the candidate is told: how the call speaks and hears. */
  engines: { speaking: 'local' | 'openai' | 'browser'; hearing: 'local' | 'openai' | 'browser' | 'none' };
  close(): void;
}

/**
 * Opens what a spoken call needs. Call it from a click, so the browser lets audio play. Without a
 * microphone the interviewer still speaks and the candidate types.
 */
export async function openCallDevices(locale: Locale, canTranscribe: () => boolean): Promise<CallDevices> {
  const context = new AudioContext();
  void context.resume().catch(() => undefined);
  const status: VoiceStatus = await voiceApi.status().catch(() => ({ tts: null, stt: null, turn: false }));
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch {
    stream = null;
  }

  const browser = synthesisVoice(locale);
  const voice = status.tts ? withFallback(apiVoice(context, locale), browser) : browser;
  let recognizer: Recognizer | null = null;
  let hearing: CallDevices['engines']['hearing'] = 'none';
  if (stream && status.stt) {
    const capture = await pcmCapture(context, stream);
    if (capture) {
      recognizer = createUtteranceRecognizer({
        capture,
        canTranscribe,
        transcribe: (wav, signal) => voiceApi.transcribe(wav, locale.slice(0, 2), signal),
        ...(status.turn ? { turnComplete: (wav: Uint8Array, signal: AbortSignal) => voiceApi.turnComplete(wav, signal) } : {}),
      });
      hearing = status.stt;
    }
  }
  if (!recognizer && stream) {
    recognizer = browserRecognizer(locale);
    if (recognizer) hearing = 'browser';
  }

  const ringer = createRinger(context);
  return {
    voice,
    recognizer,
    level: stream ? levelMonitor(context, stream) : null,
    ringer,
    engines: { speaking: status.tts ?? 'browser', hearing },
    close() {
      ringer.cancel();
      window.speechSynthesis?.cancel();
      stream?.getTracks().forEach((track) => track.stop());
      // Leaves the hang-up beep time to play.
      setTimeout(() => void context.close().catch(() => undefined), 900);
    },
  };
}
