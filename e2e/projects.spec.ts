import { projectScenario } from '../services/shared/projects';
import { expect, setCode, test } from './support/fixtures';

const scenario = projectScenario('parcel-search')!;

test('a whole round: fix, extend, twist, debrief and report', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('category-programming').click();
  await page.getByRole('tab', { name: 'Projects' }).click();
  await page.getByTestId('scenario-parcel-search').getByRole('button', { name: 'Start round' }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
  const interviewer = page.getByTestId('interviewer');
  await expect(interviewer).toContainText('where would you start');

  await page.getByRole('button', { name: 'Start Fix' }).click();
  await expect(page.locator('.task-banner')).toContainText('Ticket #482');
  await page.getByRole('button', { name: 'Run tests' }).click();
  await expect(page.getByTestId('test-summary')).toContainText('failed');
  await expect(page.getByTestId('test-summary')).not.toContainText('· 0 failed');

  // The AI assistant proposes code, which can be applied and undone.
  await page.getByRole('tab', { name: 'AI assistant' }).click();
  const assistant = page.getByTestId('assistant');
  await assistant.getByRole('textbox').fill('how would you fix the search?');
  await assistant.getByRole('textbox').press('Enter');
  await page.getByRole('navigation', { name: 'Files' }).getByRole('button', { name: 'search.ts', exact: true }).first().click();
  await assistant.getByRole('button', { name: 'Apply to src/search.ts' }).click();
  await expect(page.locator('.cm-content')).toContainText('answer = 42');
  await page.getByRole('button', { name: 'Undo last apply' }).click();
  await expect(page.locator('.cm-content')).toContainText('paginate(matches');

  for (const path of ['src/paginate.ts', 'src/search.ts']) {
    await page.getByRole('navigation', { name: 'Files' }).locator(`button[title="${path}"]`).click();
    await setCode(page, scenario.reference[path]);
  }
  await page.getByRole('button', { name: 'Run tests' }).click();
  await expect(page.getByTestId('test-summary')).toHaveText('3 passed · 0 failed');

  await page.getByRole('button', { name: 'Start Extend' }).click();
  await page.getByRole('button', { name: 'Start Twist' }).click();
  await page.getByRole('button', { name: 'Run tests' }).click();
  await expect(page.getByTestId('test-summary')).toHaveText('7 passed · 0 failed');

  await page.getByRole('tab', { name: 'Interviewer' }).click();
  await interviewer.getByRole('textbox').fill('The slice took one extra item on the first page; a test covers it now.');
  await interviewer.getByRole('textbox').press('Enter');
  await expect(interviewer.locator('.bubble-assistant').last()).toContainText('Mock');

  await page.getByRole('button', { name: 'Start Debrief' }).click();
  page.on('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End round' }).click();
  const report = page.getByTestId('report');
  await expect(report).toContainText('Hidden tests · 7/7');
  // 35 from the hidden tests plus the mock grader's 8 in each of the four criteria.
  await expect(report).toContainText('67');
  await expect(report).toContainText('Leaning no');

  await page.waitForTimeout(900);
  await page.goto('/projects');
  await expect(page.locator('.history-list li').first()).toContainText('67/100');
});
