import { expect, setCode, test } from './support/fixtures';

const solution = `function pairSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
    seen.set(nums[i], i);
  }
}`;

test('lists and filters the problems', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('category-programming').click();
  await page.getByRole('tab', { name: 'DSA' }).click();
  await expect(page.locator('.card-link')).toHaveCount(12);
  await page.getByRole('textbox', { name: 'Search problems' }).fill('island');
  await expect(page.locator('.card-link')).toHaveCount(1);
  await page.locator('.card-link').click();
  await expect(page).toHaveURL(/\/dsa\/count-islands$/);
});

test('steps through the visualisation with presets and a custom input', async ({ page }) => {
  await page.goto('/dsa/binary-search');
  const viz = page.getByTestId('viz');
  await expect(viz.getByText('1 / 2')).toBeVisible();
  await viz.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByTestId('viz-result')).toContainText('4');
  await viz.getByRole('button', { name: 'Not found' }).click();
  await viz.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByTestId('viz-result')).toContainText('-1');
  await viz.getByRole('button', { name: 'Custom' }).click();
  await viz.getByRole('textbox', { name: 'Arguments (JSON array)' }).fill('[[1,2,3,4,5,6,7], 7]');
  await viz.getByRole('button', { name: 'Visualise' }).click();
  await expect(viz.getByText('1 / 3')).toBeVisible();
});

test('runs, submits and remembers a solution', async ({ page }) => {
  await page.goto('/dsa/pair-sum');
  await setCode(page, 'function pairSum(nums, target) { console.log("n", nums.length); return []; }');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByTestId('run-summary')).toHaveText('0 of 3 cases passed');
  await expect(page.getByTestId('tests')).toContainText('n 4');

  await setCode(page, solution);
  await page.getByTestId('tests').getByLabel('Arguments (JSON array)').fill('[[1,9,4], 13]');
  await page.getByTestId('tests').getByLabel('Expected (JSON)').fill('[1,2]');
  await page.getByRole('button', { name: 'Add case' }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByTestId('run-summary')).toHaveText('Accepted · 4 of 4 cases');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByTestId('run-summary')).toHaveText('Accepted · 6 of 6 cases');

  await page.waitForTimeout(900);
  await page.reload();
  await expect(page.locator('.cm-content')).toContainText('seen.set(nums[i], i)');
  await page.goto('/dsa');
  await expect(page.locator('.card-link', { hasText: 'Pair with a target sum' })).toContainText('Solved');
});

test('stops an endless loop and reports syntax errors', async ({ page }) => {
  await page.goto('/dsa/climbing-stairs');
  await setCode(page, 'function climbStairs(n) { while (true) {} }');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByTestId('run-error')).toContainText('Time limit exceeded', { timeout: 20_000 });
  await setCode(page, 'function climbStairs(n) {');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByTestId('run-error')).not.toContainText('Time limit');
});

test('runs TypeScript, reveals hints and the solution, and asks the assistant', async ({ page }) => {
  await page.goto('/dsa/balanced-brackets');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('typescript');
  await expect(page.locator('.cm-content')).toContainText('text: string');
  await page.getByRole('button', { name: 'Show a hint' }).click();
  await expect(page.locator('.hint-list li')).toHaveCount(1);
  await page.getByRole('tab', { name: 'Solution' }).click();
  await page.getByRole('button', { name: 'Show the written solution' }).click();
  await expect(page.getByTestId('solution-code')).toContainText('isBalanced');
  await page.getByRole('tab', { name: 'Assistant' }).click();
  await page.getByTestId('assistant').getByRole('button', { name: 'Hint' }).click();
  await expect(page.getByTestId('assistant').locator('.bubble-assistant')).toContainText('Mock hint');
});
