import type { AiChatRequest, AiJsonRequest } from '@shared/schemas/validation';
import type { CliStatus } from '@shared/types/entities';
import { getLocale, getMessages } from '../i18n';
import { api } from '.';
import { apiBase, ApiError, request } from './httpClient';

export type ChatMessage = AiChatRequest['messages'][number];

/** The assistant model behind the interviewer, the coding helper and the graders. */
export interface AiGateway {
  /** The configured model, or null when there is none (or the app runs without the API). */
  status(): Promise<{ label: string } | null>;
  streamChat(input: AiChatRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string>;
  completeJson<T>(input: AiJsonRequest): Promise<T>;
  detectClis(): Promise<CliStatus[]>;
}

export const ai: AiGateway = {
  async status() {
    if (api.mode === 'local') return null;
    return (await request<{ assistant: { label: string } | null }>('/ai/status')).assistant;
  },

  async streamChat(input, onDelta, signal) {
    if (api.mode === 'local') throw new ApiError(getMessages().api.offlineOnly, 0);
    const response = await fetch(`${apiBase}/ai/chat`, {
      method: 'POST', signal, body: JSON.stringify(input),
      headers: { 'Content-Type': 'application/json', 'Accept-Language': getLocale() },
    });
    if (!response.ok || !response.body) {
      const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
      throw new ApiError(body?.error?.message ?? getMessages().api.requestFailed(response.status), response.status);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = '';
    let answer = '';
    for (;;) {
      const { value, done } = await reader.read();
      pending += done ? '\n' : decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() ?? '';
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line) as { delta?: string; error?: string };
        if (event.error) throw new ApiError(event.error, 502);
        if (event.delta) { answer += event.delta; onDelta(event.delta); }
      }
      if (done) return answer;
    }
  },

  async completeJson<T>(input: AiJsonRequest) {
    if (api.mode === 'local') throw new ApiError(getMessages().api.offlineOnly, 0);
    return (await request<{ result: T }>('/ai/json', { method: 'POST', body: JSON.stringify(input) })).result;
  },

  async detectClis() {
    if (api.mode === 'local') return [];
    return (await request<{ items: CliStatus[] }>('/ai/cli')).items;
  },
};
