import type { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ProviderError } from '../../judges/llm-types';
import { cliEnvironment, runCli } from './cli-process';

interface ControlResponse {
  type?: string;
  response?: { response?: { models?: Array<{ value?: string; resolvedModel?: string }> } };
}

/** The Claude Code handshake answers with the models of the signed-in account, without spending tokens. */
export async function listClaudeModels(command: string): Promise<string[]> {
  let output = '';
  const exit = await runCli({
    command,
    args: ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--tools', '', '--strict-mcp-config', '--setting-sources', ''],
    stdin: `${JSON.stringify({ type: 'control_request', request_id: 'models', request: { subtype: 'initialize' } })}\n`,
    cwd: tmpdir(),
    env: cliEnvironment(),
    timeoutMs: 30_000,
  }, (chunk) => { output += chunk; });
  for (const line of output.split('\n')) {
    let event: ControlResponse;
    try {
      event = JSON.parse(line) as ControlResponse;
    } catch {
      continue;
    }
    const models = event.type === 'control_response' ? event.response?.response?.models : undefined;
    // "default" is added by the caller; aliases such as "opus" are replaced by the model they point to.
    if (models) return models.flatMap((model) => model.value === 'default' ? [] : [model.resolvedModel ?? model.value ?? '']).filter(Boolean);
  }
  throw new ProviderError(`Claude Code did not list its models${exit.timedOut ? ' in time' : ''}. Is it installed, up to date and signed in?`);
}

/** Codex keeps the models of the signed-in account in a cache file that it refreshes itself. */
export async function listCodexModels(home: string, read: typeof readFile): Promise<string[]> {
  try {
    const cache = JSON.parse(await read(join(home, 'models_cache.json'), 'utf8')) as { models?: Array<{ slug?: string; visibility?: string }> };
    return (cache.models ?? []).flatMap((model) => model.slug && model.visibility === 'list' ? [model.slug] : []);
  } catch {
    // Codex has not fetched its list yet.
    return [];
  }
}
