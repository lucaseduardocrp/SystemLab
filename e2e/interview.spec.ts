import { expect, test } from './support/fixtures';

test('a text interview: setup, stages, whiteboard, report and skills', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Interview', exact: true }).click();
  await page.getByRole('radio', { name: 'Pick one' }).click();
  await page.getByRole('searchbox').fill('url');
  await page.getByRole('option').first().click();
  await page.getByRole('radio', { name: '15 min' }).click();
  await page.getByRole('radio', { name: /Practice, with explanation/ }).click();
  await page.getByRole('radio', { name: /Text only/ }).click();
  await page.getByRole('button', { name: 'Start interview' }).click();
  await expect(page).toHaveURL(/\/interview\/[0-9a-f-]{36}$/);

  await page.getByRole('button', { name: 'Join the call' }).click();
  const transcript = page.getByTestId('transcript');
  const status = page.getByTestId('call-status');
  await expect(transcript).toContainText('What are the requirements?');
  await expect(transcript).not.toContainText('[[stage');
  await expect(status).toHaveAttribute('data-phase', 'listening');

  const answer = page.getByRole('textbox', { name: 'Type instead of speaking' });
  await answer.fill('Shorten a link and redirect, mostly reads.');
  await answer.press('Enter');
  await expect(transcript).toContainText('How would you estimate the traffic');
  await expect(page.locator('.stage-list li.current')).toHaveText('High-level design');

  // The whiteboard is the same canvas as the workspace.
  await page.locator('.palette-item').first().click();
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await page.getByRole('button', { name: 'Show my board' }).click();
  await expect(transcript).toContainText('I can see your board');
  await expect(page.locator('.stage-list li.current')).toHaveText('The hard part');

  // Leaving and coming back keeps the conversation and the board.
  await page.getByRole('link', { name: 'Back to interviews' }).click();
  await page.getByRole('link', { name: 'Open' }).first().click();
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await page.getByRole('button', { name: 'Resume the call' }).click();
  await expect(transcript).toContainText('I can see your board');
  await expect(status).toHaveAttribute('data-phase', 'listening');

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();
  const report = page.getByTestId('report');
  await expect(report).toContainText('80');
  await expect(report).toContainText('Hire');
  await expect(report.locator('.stage-scores li')).toHaveCount(5);

  await report.getByRole('link', { name: 'See your skills graph' }).click();
  await expect(page.getByTestId('skill-panel')).toContainText('Overall');
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Scoping', exact: true }).click();
  await expect(page.getByTestId('skill-panel')).toContainText('/100');
  await expect(page.getByTestId('skill-panel')).toContainText('Interview');
});
