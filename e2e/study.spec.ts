import { expect, test } from './support/fixtures';

test('the study tools are reachable from home', async ({ page }) => {
  await page.goto('/');
  for (const tool of ['review', 'diagnostic', 'campaigns', 'exams', 'portfolio']) await expect(page.getByTestId(`tool-${tool}`)).toBeVisible();
  await page.getByTestId('tool-campaigns').click();
  await expect(page.getByTestId('campaign-shop-breach')).toContainText('Operation Open Shop');
});

test('a mock exam is timed, graded by domain and feeds the portfolio and the review', async ({ page }) => {
  await page.goto('/exams');
  await page.getByTestId('exam-cert-security-plus').click();
  await expect(page.getByTestId('exam-timer')).toContainText('0 of 40 answered');
  await page.locator('.quiz-options').first().locator('button').first().click();
  await page.getByRole('button', { name: 'Hand in' }).click();
  await expect(page.getByRole('heading', { name: 'By domain (weakest first)' })).toBeVisible();
  await expect(page.locator('.study-domains li').first()).toBeVisible();

  await page.goto('/portfolio');
  await expect(page.getByTestId('portfolio')).toContainText('Mock exams (best result)');
  await expect(page.getByTestId('portfolio')).toContainText('Security+');
});

test('the placement test saves a result and turns into next steps', async ({ page }) => {
  await page.goto('/diagnostic');
  await page.getByTestId('diagnostic-start').click();
  await page.getByRole('button', { name: 'See result' }).click();
  await expect(page.getByRole('heading', { name: 'Start here' })).toBeVisible();
  await page.goto('/skills');
  await expect(page.getByTestId('next-steps')).toBeVisible();
});
