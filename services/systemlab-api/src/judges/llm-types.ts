import type { ProviderId } from '../../../shared/types/entities';

export interface JsonRequest {
  system: string;
  user: string;
  /** JSON schema for the answer; every object is closed and lists all properties as required. */
  schema: Record<string, unknown>;
  schemaName: string;
}

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

export interface TextRequest {
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
}

export interface LlmProvider {
  readonly id: ProviderId;
  /** Sends one request that must answer with a single JSON object and returns the parsed object. */
  completeJson(model: string, request: JsonRequest): Promise<unknown>;
  /** Answers a conversation in plain text, handing over the pieces as they arrive; resolves with the whole. */
  streamText(model: string, request: TextRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string>;
  listModels(): Promise<string[]>;
}

export class ProviderError extends Error {}

export function parseJsonText(content: string | undefined | null): unknown {
  if (!content) throw new ProviderError('The model returned an empty answer.');
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start < 0 || end < start) throw new ProviderError('The model did not answer with JSON.');
  try {
    return JSON.parse(content.slice(start, end + 1));
  } catch {
    throw new ProviderError('The model answered with malformed JSON.');
  }
}
