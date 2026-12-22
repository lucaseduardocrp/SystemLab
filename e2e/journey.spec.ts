import { expect, test } from './support/fixtures';

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('GitHub Device Flow signs the user in', async ({ page }) => {
    await page.goto('/journey');
    await expect(page.getByTestId('login')).toBeVisible();
    await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await expect(page.getByTestId('user-code')).toHaveText('MOCK-0000');
    // The mock approves at once; the page notices on its next check.
    await expect(page.getByTestId('journey')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('journey-chip')).toHaveCount(0); // the chip lives on the home header
  });

  test('every API route refuses a request without a session', async ({ request }) => {
    expect((await request.get('/api/sessions')).status()).toBe(401);
    expect((await request.get('/api/journey')).status()).toBe(401);
    expect((await request.get('/api/health')).status()).toBe(200);
  });
});

test('shows the trail, the daily goal and the streak', async ({ page }) => {
  await page.goto('/journey');
  await expect(page.getByTestId('stat-streak')).toBeVisible();
  await expect(page.getByTestId('stat-today')).toContainText('/30 min');
  await expect(page.getByTestId('stat-level')).toContainText('Level');
  await expect(page.getByTestId('trail')).toBeVisible();
  await expect(page.getByTestId('recommendation').first()).toBeVisible();

  const node = page.locator('[data-testid^="trail-node-"]').first();
  await node.click();
  await expect(page.getByRole('dialog')).toContainText('+');
  await expect(page.getByRole('dialog').getByRole('link')).toBeVisible();
});

test('goals and the daily time can be changed, and the trail follows', async ({ page }) => {
  await page.goto('/journey/setup');
  await page.getByTestId('goal-architecture').click(); // unpick the current goal
  await page.getByTestId('goal-algorithms').click();
  await page.getByTestId('minutes-20').click();
  await page.getByTestId('journey-save').click();
  await expect(page.getByTestId('stat-today')).toContainText('/20 min');
  await expect(page.locator('[data-testid^="trail-node-dsa:"]').first()).toBeVisible();

  await page.goto('/journey/setup');
  await page.getByTestId('goal-algorithms').click();
  await page.getByTestId('goal-architecture').click();
  await page.getByTestId('minutes-30').click();
  await page.getByTestId('journey-save').click();
  await expect(page.getByTestId('stat-today')).toContainText('/30 min');
});

test('finishing content pays XP once and unlocks a badge', async ({ page }) => {
  const saved = await page.request.put('/api/records/dsa-progress/pair-sum', { data: { solved: true, language: 'typescript', code: {}, notes: '', revealed: false, hintsShown: 0, submissions: [], customCases: [], chat: [] } });
  expect(saved.ok()).toBeTruthy();
  await page.goto('/journey');
  await expect(page.getByTestId('stat-level')).toContainText('XP');
  await page.getByRole('tab', { name: 'Progress' }).click();
  await expect(page.getByTestId('badge-nodes:1')).toHaveClass(/earned/);
  await page.getByRole('tab', { name: 'History' }).click();
  await expect(page.getByTestId('history')).toContainText('Finished');
  const state = await (await page.request.get('/api/journey')).json();
  const once = state.state.level.xpTotal;
  await page.reload();
  await page.getByRole('tab', { name: 'History' }).click();
  expect((await (await page.request.get('/api/journey')).json()).state.level.xpTotal).toBe(once);
});

test('studying on a page adds time that the server counts', async ({ page }) => {
  await page.goto('/dsa');
  await page.mouse.move(100, 100);
  await page.mouse.click(120, 120);
  // A beat goes out every 30 s while the person is active on a study page.
  const beat = page.waitForResponse((response) => response.url().endsWith('/api/journey/heartbeat') && response.ok(), { timeout: 45_000 });
  await beat;
  const state = await (await page.request.get('/api/journey')).json();
  expect(state.state.today.studySeconds).toBeGreaterThan(0);
});
