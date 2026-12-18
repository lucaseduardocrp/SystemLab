import type { CliProviderId } from '../../../../shared/types/entities';

export type CliEvent = { type: 'delta'; text: string } | { type: 'error'; message: string } | { type: 'final'; text: string };

export interface CliBuild {
  args: string[];
  stdin: string;
  /** Files written to the run's temporary working directory. */
  files: Record<string, string>;
}

export interface CliSpec {
  id: CliProviderId;
  label: string;
  command: string;
  /** Environment variable that overrides the executable (a full path, or a stand-in in tests). */
  pathVariable: string;
  build(system: string, prompt: string, model: string | null): CliBuild;
  /** A fresh parser per run, fed with raw stdout chunks. */
  createParser(): (chunk: string) => CliEvent[];
}

type Json = Record<string, unknown>;
const record = (value: unknown): Json => (value && typeof value === 'object' ? value as Json : {});
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Splits chunks into lines and parses each as JSON; anything else (banners, warnings) is ignored. */
function jsonLines(handle: (event: Json) => CliEvent[]): (chunk: string) => CliEvent[] {
  let pending = '';
  return (chunk) => {
    const lines = (pending + chunk).split(/\r?\n/);
    pending = lines.pop() ?? '';
    return lines.flatMap((line) => {
      try {
        return handle(record(JSON.parse(line)));
      } catch {
        return [];
      }
    });
  };
}

const withSystem = (system: string, prompt: string) => `<instructions>\n${system}\n</instructions>\n\n${prompt}`;

const claude: CliSpec = {
  id: 'claude-cli',
  label: 'Claude Code (CLI)',
  command: 'claude',
  pathVariable: 'CLAUDE_CLI_PATH',
  // Isolated on purpose: no built-in tools, no MCP servers, no user or project settings, and our own
  // system prompt instead of the coding agent's.
  build: (system, prompt, model) => ({
    args: [
      '-p', '--output-format', 'stream-json', '--verbose', '--include-partial-messages', '--no-session-persistence',
      '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--system-prompt-file', 'system.txt',
      ...(model ? ['--model', model] : []),
    ],
    stdin: prompt,
    files: { 'system.txt': system },
  }),
  createParser: () => jsonLines((event) => {
    if (event.type === 'stream_event') {
      const delta = record(record(event.event).delta);
      return record(event.event).type === 'content_block_delta' && delta.type === 'text_delta' && !event.parent_tool_use_id
        ? [{ type: 'delta', text: text(delta.text) }] : [];
    }
    if (event.type === 'result') {
      const result = text(event.result);
      return event.is_error === true || (event.subtype && event.subtype !== 'success')
        ? [{ type: 'error', message: result || text(event.subtype) || 'Claude reported an error.' }]
        : [{ type: 'final', text: result }];
    }
    return [];
  }),
};

const codex: CliSpec = {
  id: 'codex-cli',
  label: 'Codex (CLI)',
  command: 'codex',
  pathVariable: 'CODEX_CLI_PATH',
  build: (system, prompt, model) => ({
    args: ['exec', '--json', '--skip-git-repo-check', '--sandbox', 'read-only', ...(model ? ['--model', model] : []), '-'],
    stdin: withSystem(system, prompt),
    files: {},
  }),
  createParser: () => {
    let messages = 0;
    return jsonLines((event) => {
      if (event.type === 'item.completed') {
        const item = record(event.item);
        return item.type === 'agent_message' && text(item.text) ? [{ type: 'delta', text: (messages++ ? '\n\n' : '') + text(item.text) }] : [];
      }
      if (event.type === 'turn.failed' || event.type === 'error') {
        return [{ type: 'error', message: text(record(event.error).message) || text(event.message) || 'Codex failed.' }];
      }
      return [];
    });
  },
};

const gemini: CliSpec = {
  id: 'gemini-cli',
  label: 'Gemini CLI',
  command: 'gemini',
  pathVariable: 'GEMINI_CLI_PATH',
  build: (system, prompt, model) => ({ args: model ? ['--model', model] : [], stdin: withSystem(system, prompt), files: {} }),
  // Gemini CLI prints the answer as plain text, so every chunk is a delta.
  createParser: () => (chunk) => (chunk ? [{ type: 'delta', text: chunk }] : []),
};

export const cliSpecs: Record<CliProviderId, CliSpec> = { 'claude-cli': claude, 'codex-cli': codex, 'gemini-cli': gemini };
export const CLI_PROVIDER_IDS = Object.keys(cliSpecs) as CliProviderId[];
