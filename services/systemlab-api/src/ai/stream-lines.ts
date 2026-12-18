import { ProviderError } from '../judges/llm-types';

/** Reads a streaming HTTP body line by line. */
export async function readLines(response: Response, provider: string, onLine: (line: string) => void): Promise<void> {
  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    throw new ProviderError(`${provider} returned HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
  }
  if (!response.body) throw new ProviderError(`${provider} sent no body.`);
  const decoder = new TextDecoder();
  let pending = '';
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    const lines = (pending + decoder.decode(chunk, { stream: true })).split(/\r?\n/);
    pending = lines.pop() ?? '';
    for (const line of lines) if (line) onLine(line);
  }
  pending += decoder.decode();
  if (pending) onLine(pending);
}

/** The JSON payloads of a server-sent-events stream. */
export function readEvents<T>(response: Response, provider: string, onEvent: (event: T) => void): Promise<void> {
  return readLines(response, provider, (line) => {
    if (!line.startsWith('data:')) return;
    const data = line.slice(5).trim();
    if (!data || data === '[DONE]') return;
    try {
      onEvent(JSON.parse(data) as T);
    } catch (error) {
      if (error instanceof ProviderError) throw error;
    }
  });
}
