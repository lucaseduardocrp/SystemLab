import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CliProviderId, CliStatus } from '../../../../shared/types/entities';
import { parseJsonText, ProviderError, type JsonRequest, type LlmProvider, type TextRequest } from '../../judges/llm-types';
import { cliEnvironment, runCli } from './cli-process';
import { listClaudeModels, listCodexModels } from './cli-models';
import { CLI_PROVIDER_IDS, cliSpecs, type CliSpec } from './cli-specs';

const MODEL_ID = /^[A-Za-z0-9][A-Za-z0-9._:/[\]-]{0,99}$/;
/** What the model field holds when the CLI should use its own default. */
export const CLI_DEFAULT_MODEL = 'default';
const TIMEOUT_MS = 300_000;

export const cliCommand = (spec: CliSpec): string => process.env[spec.pathVariable]?.trim() || spec.command;

/** A CLI takes one prompt, so a conversation travels as a labelled transcript. */
export function transcriptPrompt(request: TextRequest): string {
  if (request.messages.length === 1 && request.messages[0].role === 'user') return request.messages[0].content;
  const turns = request.messages.map((message) => `${message.role === 'user' ? 'USER' : 'YOU'}: ${message.content}`).join('\n\n');
  return `This is the conversation so far.\n\n${turns}\n\nWrite only your next reply to the last USER message, without any "YOU:" label.`;
}

export class CliProvider implements LlmProvider {
  constructor(readonly id: CliProviderId) {}

  async completeJson(model: string, request: JsonRequest): Promise<unknown> {
    const system = `${request.system}\n\nAnswer with a single JSON object matching this JSON schema, with no prose and no code fences:\n${JSON.stringify(request.schema)}`;
    return parseJsonText(await this.run(model, system, request.user, () => undefined));
  }

  streamText(model: string, request: TextRequest, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
    return this.run(model, request.system, transcriptPrompt(request), onDelta, signal);
  }

  async listModels(): Promise<string[]> {
    // Gemini CLI has no way to list its models, so only its own default is offered.
    const found = this.id === 'claude-cli' ? await listClaudeModels(cliCommand(cliSpecs[this.id]))
      : this.id === 'codex-cli' ? await listCodexModels(process.env.CODEX_HOME?.trim() || join(homedir(), '.codex'), readFile)
      : [];
    return [...new Set([CLI_DEFAULT_MODEL, ...found])];
  }

  private async run(model: string, system: string, prompt: string, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
    const spec = cliSpecs[this.id];
    const chosen = model && model !== CLI_DEFAULT_MODEL ? model : null;
    if (chosen && !MODEL_ID.test(chosen)) throw new ProviderError(`"${chosen}" is not a valid model name.`);
    // An empty folder: the CLI must not see the files of whatever directory SystemLab runs from.
    const directory = await mkdtemp(join(tmpdir(), 'systemlab-cli-'));
    try {
      const build = spec.build(system, prompt, chosen);
      for (const [name, content] of Object.entries(build.files)) await writeFile(join(directory, name), content, 'utf8');
      const parse = spec.createParser();
      let answer = '';
      let final = '';
      let failure = '';
      const exit = await runCli(
        { command: cliCommand(spec), args: build.args, stdin: build.stdin, cwd: directory, env: cliEnvironment(), signal, timeoutMs: TIMEOUT_MS },
        (chunk) => {
          for (const event of parse(chunk)) {
            if (event.type === 'delta') { answer += event.text; onDelta(event.text); }
            else if (event.type === 'final') final = event.text;
            else failure = event.message;
          }
        },
      );
      // A parser keeps an unterminated last line until it sees a newline.
      for (const event of parse('\n')) if (event.type === 'final') final = event.text;
      if (exit.aborted) throw new ProviderError('The request was cancelled.');
      if (exit.timedOut) throw new ProviderError(`${spec.label} took too long to answer.`);
      if (failure) throw new ProviderError(`${spec.label}: ${failure}`);
      if (exit.exitCode !== 0 && !final) {
        const detail = exit.stderr.replace(/\s+/g, ' ').trim().slice(-300);
        throw new ProviderError(`${spec.label} failed (exit ${exit.exitCode})${detail ? `: ${detail}` : ''}. Is it installed and signed in?`);
      }
      if (!answer && final) { answer = final; onDelta(final); }
      if (!answer.trim()) throw new ProviderError(`${spec.label} returned an empty answer.`);
      return answer;
    } finally {
      await rm(directory, { recursive: true, force: true }).catch(() => undefined);
    }
  }
}

/** Which CLIs answer `--version` on this machine. */
export async function detectClis(): Promise<CliStatus[]> {
  return Promise.all(CLI_PROVIDER_IDS.map(async (id) => {
    const spec = cliSpecs[id];
    let output = '';
    try {
      const exit = await runCli({ command: cliCommand(spec), args: ['--version'], stdin: '', cwd: tmpdir(), env: cliEnvironment(), timeoutMs: 15_000 }, (chunk) => { output += chunk; });
      const installed = exit.exitCode === 0;
      return { id, label: spec.label, installed, version: installed ? output.trim().split(/\r?\n/)[0].slice(0, 60) : null };
    } catch {
      return { id, label: spec.label, installed: false, version: null };
    }
  }));
}
