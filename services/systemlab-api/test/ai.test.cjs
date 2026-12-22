const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { startMockAi, toneWav } = require('../../../e2e/support/mock-ai.cjs');
const { signIn } = require('../../../e2e/support/github-login.cjs');

const support = path.resolve(__dirname, '../../../e2e/support');
const fakeClaude = path.join(support, process.platform === 'win32' ? 'fake-claude.cmd' : 'fake-claude');

let mock;
let app;
let base;
let directory;
let cookie;

const freePort = () => new Promise((resolve) => {
  const probe = net.createServer().listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => resolve(port)); });
});

before(async () => {
  const port = await freePort();
  mock = await startMockAi();
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'systemlab-ai-'));
  Object.assign(process.env, {
    APP_ENV: 'Development', HOST: '127.0.0.1', PORT: String(port), DATABASE_DIR: directory, API_TOKEN: '',
    OPENAI_API_KEY: 'sk-test', OPENAI_BASE_URL: `${mock.url}/v1`, OPENAI_MODEL: 'mock-model',
    GITHUB_CLIENT_ID: '', GITHUB_URL: mock.url, GITHUB_API_URL: mock.url,
    ANTHROPIC_API_KEY: '', CLAUDE_CLI_PATH: fakeClaude, SECRETS_KEY: 'test-secret',
    CODEX_CLI_PATH: path.join(directory, 'missing-codex'), GEMINI_CLI_PATH: path.join(directory, 'missing-gemini'),
  });
  app = await require('../dist/systemlab-api/src/server.js').startServer();
  base = `http://127.0.0.1:${port}/api`;
  cookie = await signIn(base);
});

after(async () => {
  await app?.close();
  await mock?.close();
  fs.rmSync(directory, { recursive: true, force: true });
});

const call = async (method, url, body, headers = { 'Content-Type': 'application/json' }) => {
  headers = { ...headers, Cookie: cookie };
  const response = await fetch(`${base}${url}`, { method, headers, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, type: response.headers.get('content-type') ?? '', text, json: () => JSON.parse(text) };
};
const chat = async (messages, system = 'You are helpful.') => {
  const response = await call('POST', '/ai/chat', { system, messages });
  const lines = response.text.trim().split('\n').map((line) => JSON.parse(line));
  return { lines, text: lines.map((line) => line.delta ?? '').join('') };
};
const schema = { type: 'object', properties: { score: { type: 'integer', minimum: 0, maximum: 10 }, summary: { type: 'string' } }, required: ['score', 'summary'], additionalProperties: false };
const useAssistant = (provider, model) => call('PUT', '/settings', { assistant: { provider, model } });

test('the configured API key provider streams chat and answers structured requests', async () => {
  assert.equal((await call('GET', '/ai/status')).json().assistant.label, 'OpenAI · mock-model');
  const answer = await chat([{ role: 'user', content: 'hello' }]);
  assert.match(answer.text, /Mock assistant reply/);
  assert.ok(answer.lines.length > 2, 'arrives in pieces');
  assert.deepEqual(answer.lines.at(-1), { done: true });
  const graded = await call('POST', '/ai/json', { system: 's', user: 'u', schema, schemaName: 'grade' });
  assert.deepEqual(graded.json().result, { score: 8, summary: 'Mock summary.' });
});

test('a CLI is detected, enabled and used without any API key in its environment', async () => {
  const detected = (await call('GET', '/ai/cli')).json().items;
  assert.equal(detected.find((item) => item.id === 'claude-cli').installed, true);
  assert.match(detected.find((item) => item.id === 'claude-cli').version, /Fake Claude/);
  assert.equal(detected.find((item) => item.id === 'codex-cli').installed, false);
  const enabled = (await call('PUT', '/settings', { providers: { 'claude-cli': { enabled: true } }, assistant: { provider: 'claude-cli', model: 'default' } })).json();
  assert.equal(enabled.providers.find((item) => item.id === 'claude-cli').configured, true);
  assert.deepEqual((await call('GET', '/settings/providers/claude-cli/models')).json().items, ['default', 'claude-mock-1', 'claude-mock-2']);
  process.env.ANTHROPIC_API_KEY = 'must-not-reach-the-cli';
  const answer = await chat([{ role: 'user', content: 'give me a hint' }]);
  delete process.env.ANTHROPIC_API_KEY;
  assert.match(answer.text, /Mock hint/);
  assert.deepEqual(answer.lines.at(-1), { done: true });
  const graded = await call('POST', '/ai/json', { system: 's', user: 'u', schema, schemaName: 'grade' });
  assert.deepEqual(graded.json().result, { score: 8, summary: 'Mock summary.' });
});

test('a failing CLI reports an error instead of an empty answer, and bad models are refused', async () => {
  await call('PUT', '/settings', { providers: { 'codex-cli': { enabled: true } } });
  await useAssistant('codex-cli', 'default');
  const failed = await chat([{ role: 'user', content: 'hello' }]);
  assert.match(failed.lines.at(-1).error, /Codex/);
  await useAssistant('claude-cli', 'bad model"&calc');
  const refused = await chat([{ role: 'user', content: 'hello' }]);
  assert.match(refused.lines.at(-1).error, /not a valid model/);
  await useAssistant(null, null);
});

test('practice records are stored per kind', async () => {
  assert.equal((await call('PUT', '/records/interview/abc', { score: 80 })).json().item.id, 'abc');
  assert.equal((await call('GET', '/records/interview')).json().items.length, 1);
  assert.equal((await call('GET', '/records/project-run')).json().items.length, 0);
  assert.equal((await call('GET', '/records/interview/abc')).json().item.score, 80);
  assert.equal((await call('DELETE', '/records/interview/abc')).status, 204);
  assert.equal((await call('GET', '/records/interview/abc')).status, 404);
  assert.equal((await call('GET', '/records/settings')).status, 422);
});

test('voice goes through the services on this computer, and only there', async () => {
  const refused = await call('PUT', '/settings', { voice: { ttsUrl: 'http://example.com' } });
  assert.equal(refused.status, 422);
  await call('PUT', '/settings', { voice: { ttsUrl: mock.url, sttUrl: mock.url } });
  assert.deepEqual((await call('GET', '/voice/status')).json(), { tts: 'local', stt: 'local', turn: true });
  const speech = await call('POST', '/voice/speech', { text: 'Hello.', locale: 'en' });
  assert.equal(speech.status, 200);
  assert.match(speech.type, /audio/);
  const heard = await call('POST', '/voice/transcribe?language=en', toneWav(), { 'Content-Type': 'audio/wav' });
  assert.match(heard.json().text, /cache/);
  const turn = await call('POST', '/voice/turn', toneWav(), { 'Content-Type': 'audio/wav' });
  assert.deepEqual(turn.json(), { complete: false });
  assert.equal((await call('POST', '/voice/transcribe', { text: 'x' })).status, 422);
});
