/** Stands in for the Claude Code CLI: same flags that matter and the same stream-json output. */
const fs = require('node:fs');
const { fromSchema, chatReply } = require('./replies.cjs');

const args = process.argv.slice(2);
if (args.includes('--version')) {
  console.log('9.9.9 (Fake Claude Code)');
  process.exit(0);
}
const flag = (name) => { const at = args.indexOf(name); return at >= 0 ? args[at + 1] : undefined; };
if (args.includes('--input-format')) {
  const models = [{ value: 'default', resolvedModel: 'claude-mock-1' }, { value: 'opus', resolvedModel: 'claude-mock-1' }, { value: 'haiku', resolvedModel: 'claude-mock-2' }];
  console.log(JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: 'models', response: { models } } }));
  process.exit(0);
}
const system = fs.readFileSync(flag('--system-prompt-file'), 'utf8');
const prompt = fs.readFileSync(0, 'utf8');
if (process.env.ANTHROPIC_API_KEY || process.env.SECRETS_KEY) {
  console.error('secrets leaked into the CLI environment');
  process.exit(3);
}
// A conversation arrives as a labelled transcript: answer the candidate's last turn.
const lastMessage = prompt.split(/^USER: /m).at(-1).split('\n\nWrite only your next reply')[0];
const schema = /matching this JSON schema[^\n]*\n(\{.*\})\s*$/s.exec(system);
const answer = schema ? JSON.stringify(fromSchema(JSON.parse(schema[1]))) : chatReply(system, lastMessage);
const emit = (value) => process.stdout.write(`${JSON.stringify(value)}\n`);
emit({ type: 'system', subtype: 'init', model: flag('--model') ?? 'default' });
for (const piece of answer.match(/[\s\S]{1,12}/g)) emit({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: piece } } });
emit({ type: 'result', subtype: 'success', result: answer });
