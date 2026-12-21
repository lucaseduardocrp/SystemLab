import Anthropic from '@anthropic-ai/sdk';
import { DefaultAzureCredential } from '@azure/identity';
import type { ApiProviderId, ProviderId } from '../../../shared/types/entities';
import { CliProvider } from '../ai/cli/cli-provider';
import { isCliProvider } from '../../../shared/types/entities';
import { readEvents, readLines } from '../ai/stream-lines';
import { parseJsonText, ProviderError, type JsonRequest, type LlmProvider, type TextRequest } from './llm-types';

export * from './llm-types';

export interface ProviderCredentials {
  apiKey?: string;
  baseUrl?: string;
  /** Azure OpenAI deployment name. */
  deployment?: string;
  azureApiVersion?: string;
}

export const providerLabels: Record<ProviderId, string> = {
  openai: 'OpenAI', anthropic: 'Anthropic', gemini: 'Google Gemini', xai: 'Grok (xAI)', ollama: 'Ollama (local)', 'azure-openai': 'Azure OpenAI',
  'claude-cli': 'Claude Code (CLI)', 'codex-cli': 'Codex (CLI)', 'gemini-cli': 'Gemini CLI',
};

export const defaultBaseUrls: Record<ProviderId, string | null> = {
  openai: 'https://api.openai.com/v1', anthropic: null, gemini: 'https://generativelanguage.googleapis.com', xai: 'https://api.x.ai/v1', ollama: 'http://localhost:11434', 'azure-openai': null,
  'claude-cli': null, 'codex-cli': null, 'gemini-cli': null,
};

const REQUEST_TIMEOUT_MS = 180_000;
const CHAT_MAX_TOKENS = 4000;
const withSystem = (request: TextRequest) => [{ role: 'system', content: request.system }, ...request.messages];
const deadline = (signal?: AbortSignal) => signal ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]) : AbortSignal.timeout(REQUEST_TIMEOUT_MS);

/** Chat Completions streaming, shared by OpenAI, xAI and Azure OpenAI. */
async function streamCompletions(url: string, headers: Record<string, string>, body: Record<string, unknown>, provider: string, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
  const response = await fetch(url, { method: 'POST', headers, signal: deadline(signal), body: JSON.stringify({ ...body, stream: true }) });
  let answer = '';
  await readEvents<{ choices?: Array<{ delta?: { content?: string } }> }>(response, provider, (event) => {
    const delta = event.choices?.[0]?.delta?.content;
    if (delta) { answer += delta; onDelta(delta); }
  });
  if (!answer) throw new ProviderError(`${provider} returned an empty answer.`);
  return answer;
}
const trimSlash = (value: string) => value.replace(/\/+$/, '');

async function readJsonResponse(response: Response, provider: string): Promise<unknown> {
  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    throw new ProviderError(`${provider} returned HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
  }
  return response.json();
}

const NOT_CHAT_MODEL = /embedding|whisper|tts|dall-e|moderation|image|audio|realtime|transcribe|sora|babbage|davinci/;

/** OpenAI and xAI (Grok) share the Chat Completions API. */
class OpenAiCompatibleProvider implements LlmProvider {
  constructor(readonly id: 'openai' | 'xai', private readonly credentials: ProviderCredentials) {}

  private get baseUrl() { return trimSlash(this.credentials.baseUrl || defaultBaseUrls[this.id]!); }
  private headers() {
    return { 'Content-Type': 'application/json', ...(this.credentials.apiKey ? { Authorization: `Bearer ${this.credentials.apiKey}` } : {}) };
  }

  async completeJson(model: string, request: JsonRequest): Promise<unknown> {
    const send = (responseFormat: Record<string, unknown>) => fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST', headers: this.headers(), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({ model, response_format: responseFormat, messages: [{ role: 'system', content: request.system }, { role: 'user', content: request.user }] }),
    });
    let response = await send({ type: 'json_schema', json_schema: { name: request.schemaName, schema: request.schema, strict: true } });
    // Some compatible servers and older models only accept JSON mode; the schema is still enforced by validation.
    if (response.status === 400) response = await send({ type: 'json_object' });
    const body = await readJsonResponse(response, providerLabels[this.id]) as { choices?: Array<{ message?: { content?: string; refusal?: string } }> };
    const message = body.choices?.[0]?.message;
    if (message?.refusal) throw new ProviderError(`The model refused: ${message.refusal}`);
    return parseJsonText(message?.content);
  }

  streamText(model: string, request: TextRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
    return streamCompletions(`${this.baseUrl}/chat/completions`, this.headers(), { model, messages: withSystem(request) }, providerLabels[this.id], onDelta, signal);
  }

  async listModels(): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/models`, { headers: this.headers(), signal: AbortSignal.timeout(20_000) });
    const body = await readJsonResponse(response, providerLabels[this.id]) as { data?: Array<{ id: string }> };
    const ids = (body.data ?? []).map((model) => model.id).sort();
    // OpenAI also lists speech, image and embedding models, which cannot answer a chat.
    return this.id === 'openai' && !this.credentials.baseUrl ? ids.filter((id) => !NOT_CHAT_MODEL.test(id)) : ids;
  }
}

/** Claude through the official Anthropic SDK with structured outputs. */
class AnthropicProvider implements LlmProvider {
  readonly id = 'anthropic' as const;
  private readonly client: Anthropic;

  constructor(private readonly credentials: ProviderCredentials) {
    this.client = new Anthropic({ apiKey: credentials.apiKey, baseURL: credentials.baseUrl || undefined, timeout: REQUEST_TIMEOUT_MS, maxRetries: 2 });
  }

  async completeJson(model: string, request: JsonRequest): Promise<unknown> {
    const useFallback = this.usesFallback(model);
    try {
      const response = await this.client.beta.messages.create({
        model,
        max_tokens: 16000,
        system: request.system,
        messages: [{ role: 'user', content: request.user }],
        output_config: { effort: 'high', format: { type: 'json_schema', schema: request.schema } },
        ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
      });
      if (response.stop_reason === 'refusal') throw new ProviderError('Claude declined to evaluate this submission.');
      if (response.stop_reason === 'max_tokens') throw new ProviderError('Claude hit the output limit before finishing the JSON answer.');
      const text = response.content.flatMap((block) => block.type === 'text' ? [block.text] : []).join('');
      return parseJsonText(text);
    } catch (error) {
      throw this.translate(error, model);
    }
  }

  async streamText(model: string, request: TextRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
    const useFallback = this.usesFallback(model);
    try {
      const stream = this.client.beta.messages.stream({
        model,
        max_tokens: request.maxTokens ?? CHAT_MAX_TOKENS,
        system: request.system,
        messages: request.messages,
        // A conversation is waiting on the answer, so these models spend less time on it.
        ...(this.usesFallback(model) ? { output_config: { effort: 'low' as const } } : {}),
        ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
      }, { signal });
      stream.on('text', onDelta);
      const response = await stream.finalMessage();
      if (response.stop_reason === 'refusal') throw new ProviderError('Claude declined to answer.');
      const text = response.content.flatMap((block) => block.type === 'text' ? [block.text] : []).join('');
      if (!text) throw new ProviderError('Claude returned an empty answer.');
      return text;
    } catch (error) {
      throw this.translate(error, model);
    }
  }

  /** Server-side fallback keeps an answer going when a safety classifier declines; only these models accept it. */
  private usesFallback(model: string): boolean {
    return ['claude-fable-5-1', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5'].includes(model) && !this.credentials.baseUrl;
  }

  private translate(error: unknown, model: string): unknown {
    if (error instanceof Anthropic.AuthenticationError) return new ProviderError('Anthropic rejected the API key.');
    if (error instanceof Anthropic.RateLimitError) return new ProviderError('Anthropic rate limit reached; try again shortly.');
    if (error instanceof Anthropic.NotFoundError) return new ProviderError(`Anthropic does not know the model "${model}".`);
    if (error instanceof Anthropic.APIError) return new ProviderError(`Anthropic returned HTTP ${error.status ?? '?'}: ${error.message}`);
    return error;
  }

  async listModels(): Promise<string[]> {
    const ids: string[] = [];
    for await (const model of this.client.models.list({ limit: 100 })) ids.push(model.id);
    return ids;
  }
}

class GeminiProvider implements LlmProvider {
  readonly id = 'gemini' as const;
  constructor(private readonly credentials: ProviderCredentials) {}

  private get baseUrl() { return trimSlash(this.credentials.baseUrl || defaultBaseUrls.gemini!); }
  private headers() { return { 'Content-Type': 'application/json', 'x-goog-api-key': this.credentials.apiKey ?? '' }; }

  async completeJson(model: string, request: JsonRequest): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: this.headers(), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: 'user', parts: [{ text: request.user }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
      }),
    });
    const body = await readJsonResponse(response, 'Gemini') as { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>; promptFeedback?: { blockReason?: string } };
    if (body.promptFeedback?.blockReason) throw new ProviderError(`Gemini blocked the request: ${body.promptFeedback.blockReason}`);
    const candidate = body.candidates?.[0];
    if (candidate?.finishReason && !['STOP', 'MAX_TOKENS'].includes(candidate.finishReason)) throw new ProviderError(`Gemini stopped early: ${candidate.finishReason}`);
    return parseJsonText(candidate?.content?.parts?.map((part) => part.text ?? '').join(''));
  }

  async streamText(model: string, request: TextRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
    const response = await fetch(`${this.baseUrl}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: 'POST', headers: this.headers(), signal: deadline(signal),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.system }] },
        contents: request.messages.map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] })),
      }),
    });
    let answer = '';
    await readEvents<{ candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }> }>(response, 'Gemini', (event) => {
      const delta = (event.candidates?.[0]?.content?.parts ?? []).filter((part) => !part.thought).map((part) => part.text ?? '').join('');
      if (delta) { answer += delta; onDelta(delta); }
    });
    if (!answer) throw new ProviderError('Gemini returned an empty answer.');
    return answer;
  }

  async listModels(): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/v1beta/models?pageSize=200`, { headers: this.headers(), signal: AbortSignal.timeout(20_000) });
    const body = await readJsonResponse(response, 'Gemini') as { models?: Array<{ name: string; supportedGenerationMethods?: string[] }> };
    return (body.models ?? []).filter((model) => model.supportedGenerationMethods?.includes('generateContent')).map((model) => model.name.replace(/^models\//, '')).sort();
  }
}

class OllamaProvider implements LlmProvider {
  readonly id = 'ollama' as const;
  constructor(private readonly credentials: ProviderCredentials) {}

  private get baseUrl() { return trimSlash(this.credentials.baseUrl || defaultBaseUrls.ollama!); }

  async completeJson(model: string, request: JsonRequest): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(600_000),
        body: JSON.stringify({ model, stream: false, format: request.schema, options: { temperature: 0.2 }, messages: [{ role: 'system', content: request.system }, { role: 'user', content: request.user }] }),
      });
    } catch {
      throw new ProviderError(`Could not reach Ollama at ${this.baseUrl}. Is it running (ollama serve)?`);
    }
    const body = await readJsonResponse(response, 'Ollama') as { message?: { content?: string } };
    return parseJsonText(body.message?.content);
  }

  async streamText(model: string, request: TextRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: deadline(signal),
        body: JSON.stringify({ model, stream: true, messages: withSystem(request) }),
      });
    } catch {
      throw new ProviderError(`Could not reach Ollama at ${this.baseUrl}. Is it running (ollama serve)?`);
    }
    let answer = '';
    await readLines(response, 'Ollama', (line) => {
      const delta = (JSON.parse(line) as { message?: { content?: string } }).message?.content;
      if (delta) { answer += delta; onDelta(delta); }
    });
    if (!answer) throw new ProviderError('Ollama returned an empty answer.');
    return answer;
  }

  async listModels(): Promise<string[]> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(10_000) });
    } catch {
      throw new ProviderError(`Could not reach Ollama at ${this.baseUrl}. Is it running (ollama serve)?`);
    }
    const body = await readJsonResponse(response, 'Ollama') as { models?: Array<{ name: string }> };
    return (body.models ?? []).map((model) => model.name).sort();
  }
}

class AzureOpenAiProvider implements LlmProvider {
  readonly id = 'azure-openai' as const;
  private readonly credential = new DefaultAzureCredential();
  constructor(private readonly credentials: ProviderCredentials) {}

  private async target(model: string): Promise<{ url: string; headers: Record<string, string> }> {
    const deployment = model || this.credentials.deployment;
    if (!this.credentials.baseUrl || !deployment) throw new ProviderError('Azure OpenAI needs an endpoint and a deployment.');
    const url = `${trimSlash(this.credentials.baseUrl)}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=${encodeURIComponent(this.credentials.azureApiVersion ?? '2024-10-21')}`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.credentials.apiKey) {
      headers['api-key'] = this.credentials.apiKey;
    } else {
      const token = await this.credential.getToken('https://cognitiveservices.azure.com/.default');
      if (!token) throw new ProviderError('Managed identity did not return an Azure OpenAI access token.');
      headers.Authorization = `Bearer ${token.token}`;
    }
    return { url, headers };
  }

  async streamText(model: string, request: TextRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
    const { url, headers } = await this.target(model);
    return streamCompletions(url, headers, { messages: withSystem(request) }, 'Azure OpenAI', onDelta, signal);
  }

  async completeJson(model: string, request: JsonRequest): Promise<unknown> {
    const { url, headers } = await this.target(model);
    const response = await fetch(url, {
      method: 'POST', headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({ response_format: { type: 'json_object' }, messages: [{ role: 'system', content: request.system }, { role: 'user', content: request.user }] }),
    });
    const body = await readJsonResponse(response, 'Azure OpenAI') as { choices?: Array<{ message?: { content?: string } }> };
    return parseJsonText(body.choices?.[0]?.message?.content);
  }

  async listModels(): Promise<string[]> {
    return this.credentials.deployment ? [this.credentials.deployment] : [];
  }
}

export function createProvider(id: ProviderId, credentials: ProviderCredentials): LlmProvider {
  if (isCliProvider(id)) return new CliProvider(id);
  const api = id as ApiProviderId;
  switch (api) {
    case 'openai':
    case 'xai': return new OpenAiCompatibleProvider(api, credentials);
    case 'anthropic': return new AnthropicProvider(credentials);
    case 'gemini': return new GeminiProvider(credentials);
    case 'ollama': return new OllamaProvider(credentials);
    case 'azure-openai': return new AzureOpenAiProvider(credentials);
  }
}
