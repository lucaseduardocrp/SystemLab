import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const root = resolve(__dirname, '..');
export const PORTS = { web: 5299, offline: 5298, api: 3399, mock: 4010 };

export default defineConfig({
  testDir: __dirname,
  testMatch: '*.spec.ts',
  // The specs share one API and database.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: resolve(__dirname, '.tmp/results'),
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORTS.web}`,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', testIgnore: /voice\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      // A fake microphone that keeps "speaking" the recording in support/speech.wav.
      name: 'voice',
      testMatch: /voice\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        permissions: ['microphone'],
        launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${resolve(__dirname, '.tmp/speech.wav')}`, '--autoplay-policy=no-user-gesture-required'] },
      },
    },
  ],
  globalSetup: resolve(__dirname, 'support/global-setup.cjs'),
  webServer: [
    { command: `node e2e/support/mock-ai.cjs ${PORTS.mock}`, cwd: root, url: `http://127.0.0.1:${PORTS.mock}/health`, reuseExistingServer: false },
    { command: 'node e2e/support/start-api.cjs', cwd: root, url: `http://127.0.0.1:${PORTS.api}/api/health`, reuseExistingServer: false, timeout: 120_000, env: { PORT: String(PORTS.api), MOCK_PORT: String(PORTS.mock) } },
    { command: `npm run dev --workspace services/systemlab-web -- --host 127.0.0.1 --port ${PORTS.web} --strictPort`, cwd: root, url: `http://127.0.0.1:${PORTS.web}`, reuseExistingServer: false, env: { API_PROXY_TARGET: `http://127.0.0.1:${PORTS.api}` } },
    { command: `npm run dev:offline --workspace services/systemlab-web -- --host 127.0.0.1 --port ${PORTS.offline} --strictPort`, cwd: root, url: `http://127.0.0.1:${PORTS.offline}`, reuseExistingServer: false },
  ],
});
