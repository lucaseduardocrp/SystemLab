import { Injectable } from '@nestjs/common';
import { localized, type Locale } from '../../../shared/i18n/locale';
import type { VoiceStatus } from '../../../shared/types/api';
import { AppError } from '../errors/app-error';
import { SettingsService } from '../settings/settings.service';
import { localServiceUrl } from './local-url';

const OPENAI = 'https://api.openai.com/v1';
const TIMEOUT_MS = 30_000;
/** Kokoro voices; the first letter of a voice is its language. */
const LOCAL_VOICES: Record<Locale, string> = { en: 'af_heart', 'pt-BR': 'pf_dora' };

const unavailable = () => new AppError(502, 'SERVICE_UNAVAILABLE', localized('O serviço de voz não respondeu.', 'The voice service did not answer.'));

/**
 * Speech for the mock interview: the services on this computer (Kokoro, whisper.cpp) first, then
 * OpenAI with the configured key. The browser never talks to the local services itself, since they
 * refuse requests carrying an Origin header.
 */
@Injectable()
export class VoiceService {
  constructor(private readonly settings: SettingsService) {}

  async status(): Promise<VoiceStatus> {
    const [{ ttsUrl, sttUrl }, key] = await Promise.all([this.settings.voiceSettings(), this.settings.openAiKey()]);
    const up = async (url: string, path: string) => {
      const base = localServiceUrl(url);
      if (!base) return false;
      try {
        const response = await fetch(`${base}${path}`, { redirect: 'error', signal: AbortSignal.timeout(1_500) });
        return response.status < 500;
      } catch {
        return false;
      }
    };
    const [localTts, localStt] = await Promise.all([up(ttsUrl, '/health'), up(sttUrl, '/')]);
    return {
      tts: localTts ? 'local' : key ? 'openai' : null,
      stt: localStt ? 'local' : key ? 'openai' : null,
      turn: localTts,
    };
  }

  async speak(text: string, locale: Locale): Promise<{ audio: Buffer; type: string }> {
    const { ttsUrl } = await this.settings.voiceSettings();
    const local = localServiceUrl(ttsUrl);
    const voice = LOCAL_VOICES[locale];
    if (local) {
      const audio = await this.fetchAudio(`${local}/v1/audio/speech`, {}, { model: 'kokoro', input: text, voice, lang_code: voice[0], response_format: 'mp3' }).catch(() => null);
      if (audio) return { audio, type: 'audio/mpeg' };
    }
    const key = await this.settings.openAiKey();
    if (!key) throw unavailable();
    const audio = await this.fetchAudio(`${OPENAI}/audio/speech`, { Authorization: `Bearer ${key}` }, { model: 'gpt-4o-mini-tts', input: text, voice: 'alloy', response_format: 'mp3' }).catch(() => null);
    if (!audio) throw unavailable();
    return { audio, type: 'audio/mpeg' };
  }

  async transcribe(wav: Buffer, language: string): Promise<string> {
    const { sttUrl } = await this.settings.voiceSettings();
    const form = () => {
      const data = new FormData();
      data.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'speech.wav');
      data.append('model', 'whisper-1');
      data.append('language', language);
      data.append('response_format', 'json');
      return data;
    };
    const attempt = async (url: string, headers: Record<string, string>) => {
      const response = await fetch(url, { method: 'POST', headers, body: form(), redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!response.ok) throw unavailable();
      const body = await response.json() as { text?: unknown };
      if (typeof body.text !== 'string') throw unavailable();
      // Whisper marks silence and noise in brackets; that is not something the learner said.
      return body.text.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    };
    const local = localServiceUrl(sttUrl);
    if (local) {
      const text = await attempt(`${local}/v1/audio/transcriptions`, {}).catch(() => null);
      if (text !== null) return text;
    }
    const key = await this.settings.openAiKey();
    if (!key) throw unavailable();
    return attempt(`${OPENAI}/audio/transcriptions`, { Authorization: `Bearer ${key}` }).catch(() => { throw unavailable(); });
  }

  /** Smart Turn's judgement of whether the speaker has finished; false when it cannot tell. */
  async turnComplete(wav: Buffer): Promise<boolean> {
    const local = localServiceUrl((await this.settings.voiceSettings()).ttsUrl);
    if (!local) return false;
    try {
      const response = await fetch(`${local}/v1/turn`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: new Uint8Array(wav), redirect: 'error', signal: AbortSignal.timeout(1_000) });
      return response.ok && (await response.json() as { complete?: unknown }).complete === true;
    } catch {
      return false;
    }
  }

  private async fetchAudio(url: string, headers: Record<string, string>, body: unknown): Promise<Buffer> {
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw unavailable();
    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.length) throw unavailable();
    return audio;
  }
}
