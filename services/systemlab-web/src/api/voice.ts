import type { VoiceStatus } from '@shared/types/api';
import type { Locale } from '@shared/i18n/locale';
import { api } from '.';
import { apiBase, ApiError, request } from './httpClient';

/** Speech through the API: local services or OpenAI. Offline mode has neither. */
export interface VoiceGateway {
  status(): Promise<VoiceStatus>;
  speak(text: string, locale: Locale, signal?: AbortSignal): Promise<ArrayBuffer>;
  transcribe(wav: Uint8Array, language: string, signal?: AbortSignal): Promise<string>;
  turnComplete(wav: Uint8Array, signal?: AbortSignal): Promise<boolean>;
}

async function send(path: string, body: BodyInit, type: string, signal?: AbortSignal): Promise<Response> {
  const response = await fetch(`${apiBase}${path}`, { method: 'POST', body, signal, headers: { 'Content-Type': type } });
  if (!response.ok) throw new ApiError(`${path}: ${response.status}`, response.status);
  return response;
}

export const voiceApi: VoiceGateway = {
  async status() {
    return api.mode === 'local' ? { tts: null, stt: null, turn: false } : request<VoiceStatus>('/voice/status');
  },
  async speak(text, locale, signal) {
    return (await send('/voice/speech', JSON.stringify({ text, locale }), 'application/json', signal)).arrayBuffer();
  },
  async transcribe(wav, language, signal) {
    const response = await send(`/voice/transcribe?language=${language}`, wav as BodyInit, 'audio/wav', signal);
    return (await response.json() as { text: string }).text;
  },
  async turnComplete(wav, signal) {
    return (await (await send('/voice/turn', wav as BodyInit, 'audio/wav', signal)).json() as { complete: boolean }).complete;
  },
};
