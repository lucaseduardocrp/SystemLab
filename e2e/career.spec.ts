import { expect, test } from './support/fixtures';

test('a career transition becomes a plan and a trail', async ({ page }) => {
  await page.goto('/journey/setup');
  await page.getByTestId('goal-transition').click();
  await page.getByTestId('journey-save').click();
  await expect(page.getByRole('alert')).toContainText('Choose your current area');
  await page.getByTestId('career-from').selectOption('backend');
  await page.getByTestId('career-to').selectOption('appsec');
  await page.getByTestId('journey-save').click();

  // The goal chosen before is kept.
  const plan = page.getByTestId('transition-plan');
  await expect(plan).toContainText('Application Security Engineer');
  await expect.poll(async () => (await (await page.request.get('/api/journey')).json()).state.profile.goals).toEqual(['architecture', 'transition']);
  await expect(page.getByTestId('phase-core')).toContainText('Web application security');
  await expect(page.getByTestId('phase-proof')).toContainText('An authentication service that withstands attack');
  await page.getByTestId('transition-coach').getByRole('textbox').fill('Five years of Node.js APIs.');
  await page.getByRole('button', { name: 'Ask for advice' }).click();
  await expect(page.getByTestId('transition-coach')).toContainText('Mock summary.');

  await page.goto('/journey');
  await expect(page.getByTestId('open-transition')).toBeVisible();

  // The other specs expect the original goal alone.
  await page.goto('/journey/setup');
  await page.getByTestId('goal-transition').click();
  await page.getByTestId('journey-save').click();
  await expect(page.getByTestId('journey')).toBeVisible();
});

test('a real project is handed in, defended and assessed', async ({ page }) => {
  await page.goto('/challenges');
  await page.getByTestId('challenge-secure-auth-service').click();
  await page.getByRole('button', { name: 'Start project' }).click();
  const submit = page.getByRole('button', { name: 'Hand in and go to the interview' });
  await expect(submit).toBeDisabled();
  for (const id of ['summary', 'architecture', 'decisions']) await page.getByTestId(`section-${id}`).fill(`The ${id} of my authentication service, in enough detail to defend.`);
  await page.locator('input[type=file]').setInputFiles({ name: 'README.md', mimeType: 'text/markdown', buffer: Buffer.from('# Auth') });
  await expect(page.getByText('README.md')).toBeVisible();
  await submit.click();

  await page.getByRole('button', { name: 'Join the interview' }).click();
  await expect(page.getByTestId('transcript')).toContainText('Mock assistant reply');
  await expect(page.getByTestId('call-status')).toHaveAttribute('data-phase', 'listening');
  const answer = page.getByRole('textbox', { name: 'Type instead of speaking' });
  await answer.fill('I chose Argon2id because memory cost slows down GPUs.');
  await answer.press('Enter');
  await expect(page.getByTestId('transcript')).toContainText('Argon2id');
  await expect(page.getByTestId('call-status')).toHaveAttribute('data-phase', 'listening');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'End interview' }).click();

  await expect(page.getByTestId('assessment-level')).toHaveText('Senior');
  await expect(page.getByTestId('assessment')).toContainText('Your decisions');
  await page.goto('/portfolio');
  await expect(page.getByTestId('portfolio')).toContainText('An authentication service that withstands attack');
});
