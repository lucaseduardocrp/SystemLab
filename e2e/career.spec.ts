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

test('a real project folder is read, defended and assessed', async ({ page }) => {
  // The system dialog cannot be driven, so it answers with a folder of the browser's private storage: same handles, real files.
  await page.addInitScript(() => {
    (window as unknown as { showDirectoryPicker: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker = async () => {
      const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('my-auth', { create: true });
      const write = async (folder: FileSystemDirectoryHandle, name: string, text: string) => { const out = await (await folder.getFileHandle(name, { create: true })).createWritable(); await out.write(text); await out.close(); };
      await write(root, 'README.md', '# Auth');
      await write(root, '.env', 'TOPSECRET=from-env-file');
      const source = await root.getDirectoryHandle('src', { create: true });
      await write(source, 'login.ts', "const apiKey = 'q8Zr71LmPx';\nexport const hash = argon2id;");
      await write(await root.getDirectoryHandle('node_modules', { create: true }), 'dep.js', 'dependency-code');
      return root;
    };
  });
  const sent: string[] = [];
  page.on('request', (request) => { if (request.method() !== 'GET') sent.push(request.postData() ?? ''); });

  await page.goto('/challenges');
  await expect(page.getByTestId('challenge-own-project')).toBeVisible();
  await page.getByTestId('challenge-secure-auth-service').click();
  await page.getByRole('button', { name: 'Start project' }).click();
  await page.getByTestId('project-notes').fill('Built alone in two weeks.');
  await page.getByRole('button', { name: 'Choose project folder' }).click();
  await expect(page.getByTestId('project-scan')).toContainText('2 files found');
  await expect(page.getByTestId('project-scan')).toContainText('.env');
  expect(sent.join()).not.toContain('argon2id');
  await page.getByRole('button', { name: 'Send and analyse' }).click();
  await expect(page.getByTestId('project-ready')).toContainText('Mock overview.');
  await expect(page.getByTestId('project-ready')).toContainText('2 of 2 files read');
  // The opinion waits for the result.
  await expect(page.getByText('Mock fix.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Go to the interview' }).click();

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
  await expect(page.getByTestId('code-review')).toContainText('Mock fix.');
  const all = sent.join();
  expect(all).toContain('argon2id');
  for (const secret of ['from-env-file', 'q8Zr71LmPx', 'dependency-code']) expect(all).not.toContain(secret);
  await page.goto('/portfolio');
  await expect(page.getByTestId('portfolio')).toContainText('An authentication service that withstands attack');
});
