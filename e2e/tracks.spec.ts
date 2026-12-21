import { expect, setCode, test } from './support/fixtures';

test('reads a lesson, answers its questions and takes the test', async ({ page }) => {
  await page.goto('/tracks');
  await expect(page.locator('.card-link')).toHaveCount(25);
  await page.getByTestId('track-networks-http').click();
  await expect(page.getByRole('heading', { level: 2, name: 'The HTTP protocol' })).toBeVisible();

  for (const question of await page.getByTestId('quiz').locator('li').all()) await question.locator('[data-right]').click();
  await expect(page.getByTestId('quiz-score')).toContainText('100/100');
  await expect(page.locator('.lesson-list .done')).toHaveCount(1);

  await page.getByRole('tab', { name: 'Test' }).click();
  const quiz = page.getByTestId('quiz');
  await expect(quiz.getByRole('button', { name: 'Finish the test' })).toBeDisabled();
  for (const question of await quiz.locator('li').all()) await question.locator('[data-right]').click();
  await quiz.getByRole('button', { name: 'Finish the test' }).click();
  await expect(page.getByTestId('quiz-score')).toContainText('100/100 · passed');

  await page.goto('/tracks');
  await expect(page.getByTestId('track-networks-http')).not.toContainText('0% done');
});

test('solves a code challenge and it shows in the skills', async ({ page }) => {
  await page.goto('/tracks/distributed-transactions?tab=challenges');
  await page.getByRole('link', { name: /Idempotent consumer/ }).click();
  await setCode(page, `function consume(events: [string, string, number][]) {
  const seen = new Set<string>();
  const out: Record<string, number> = {};
  for (const [id, account, amount] of events) {
    if (seen.has(id)) continue;
    seen.add(id);
    out[account] = (out[account] ?? 0) + amount;
  }
  return out;
}`);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('run-summary')).toHaveText('4 of 4 cases passed');
  await expect(page.locator('.workspace-title')).toContainText('Solved');

  await page.goto('/skills');
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Sagas', exact: true }).click();
  await expect(page.getByTestId('skill-panel')).toContainText('Idempotent consumer');
});

test('an async challenge and the practice links of a track', async ({ page }) => {
  await page.goto('/tracks/processors-concurrency/challenges/map-limit');
  await page.getByRole('button', { name: 'Show solution' }).click();
  await setCode(page, (await page.getByTestId('solution-code').textContent())!);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('run-summary')).toHaveText('5 of 5 cases passed');

  await page.goto('/tracks/distributed-transactions?tab=practice');
  await page.getByRole('link', { name: /Dual Writes/ }).click();
  await expect(page).toHaveURL(/\/problems\/dual-write$/);
  await page.goto('/tracks/monolith-migration?tab=practice');
  await page.getByRole('button', { name: 'Start round' }).click();
  await expect(page).toHaveURL(/\/projects\/[\w-]+$/);
});

test('the cybersecurity area, its lessons and a challenge', async ({ page }) => {
  await page.goto('/tracks');
  await expect(page.getByTestId('area-security').locator('.card-link')).toHaveCount(18);
  await page.getByTestId('track-web-app-security').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Web application security');
  await page.getByRole('tab', { name: 'Challenges' }).click();
  await page.locator('.card-link').first().click();
  await page.getByRole('button', { name: 'Show solution' }).click();
  await setCode(page, (await page.getByTestId('solution-code').textContent())!);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('run-summary')).toContainText('cases passed');
  await expect(page.locator('.workspace-title')).toContainText('Solved');
});
