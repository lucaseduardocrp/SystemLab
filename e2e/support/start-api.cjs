/** The real API over an empty embedded database, pointed at the stand-in AI services. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const database = path.join(root, 'e2e/.tmp/database');
fs.rmSync(database, { recursive: true, force: true });
fs.mkdirSync(database, { recursive: true });

const windows = process.platform === 'win32';
Object.assign(process.env, {
  APP_ENV: 'Development',
  HOST: '127.0.0.1',
  DATABASE_DIR: database,
  API_TOKEN: '',
  SECRETS_KEY: 'e2e-secret',
  JUDGE_PROVIDER: '',
  OPENAI_API_KEY: 'sk-e2e',
  OPENAI_BASE_URL: `http://127.0.0.1:${process.env.MOCK_PORT}/v1`,
  OPENAI_MODEL: 'mock-model',
  GITHUB_CLIENT_ID: '',
  GITHUB_URL: `http://127.0.0.1:${process.env.MOCK_PORT}`,
  GITHUB_API_URL: `http://127.0.0.1:${process.env.MOCK_PORT}`,
  ANTHROPIC_API_KEY: '',
  GEMINI_API_KEY: '',
  XAI_API_KEY: '',
  CLAUDE_CLI_PATH: path.join(__dirname, windows ? 'fake-claude.cmd' : 'fake-claude'),
  CODEX_CLI_PATH: path.join(database, 'no-codex'),
  GEMINI_CLI_PATH: path.join(database, 'no-gemini'),
});

require(path.join(root, 'services/systemlab-api/dist/systemlab-api/src/server.js')).startServer();
