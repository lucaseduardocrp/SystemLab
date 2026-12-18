import { PORTS } from './playwright.config';
import { expect, test } from './support/fixtures';

test('a spoken interview: the fake microphone is heard and answered', async ({ page }) => {
  const mock = `http://127.0.0.1:${PORTS.mock}`;
  expect((await page.request.put('/api/settings', { data: { voice: { ttsUrl: mock, sttUrl: mock } } })).ok()).toBe(true);

  await page.goto('/interview');
  await page.getByRole('button', { name: 'Start interview' }).click();
  await page.getByRole('button', { name: 'Join the call' }).click();

  const status = page.getByTestId('call-status');
  await expect(status).toContainText('Voice: local model · Hearing: local model');
  const transcript = page.getByTestId('transcript');
  await expect(transcript).toContainText('What are the requirements?');
  await expect(transcript).toContainText('I would put a cache in front of the database.', { timeout: 30_000 });
  await expect(transcript.locator('li.assistant').nth(1)).toBeVisible({ timeout: 30_000 });

  await page.getByRole('button', { name: 'Mute' }).click();
  await expect(page.getByRole('button', { name: 'Unmute' })).toBeVisible();

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();
  await expect(page.getByTestId('report')).toContainText('80');
  const log = await (await page.request.get(`${mock}/__log`)).json() as string[];
  expect(log.some((entry) => entry.includes('/audio/speech'))).toBe(true);
  expect(log.some((entry) => entry.includes('/audio/transcriptions'))).toBe(true);
});
