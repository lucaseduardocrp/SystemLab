import { PORTS } from './playwright.config';
import { expect, test } from './support/fixtures';

// The other specs expect the API model, even when this one fails halfway.
test.afterAll(async ({ playwright }) => {
  const api = await playwright.request.newContext({ baseURL: `http://127.0.0.1:${PORTS.web}` });
  await api.put('/api/settings', { data: { assistant: { provider: null, model: null }, providers: { 'claude-cli': { enabled: false } } } });
  await api.dispose();
});

test('settings: enable the Claude CLI and use it as the assistant', async ({ page }) => {
  await page.goto('/settings');
  const card = page.getByTestId('cli-claude-cli');
  await expect(card).toContainText('9.9.9');
  await card.getByRole('button', { name: /Enable|Use/ }).click();
  await expect(card.getByRole('button', { name: 'Turn off' })).toBeVisible();

  const assistant = page.getByTestId('assistant-config');
  await assistant.locator('select').selectOption('claude-cli');
  await assistant.getByRole('button', { name: 'Test' }).click();
  await expect(assistant.locator('.inline-status.ok')).toBeVisible();
  await assistant.getByRole('button', { name: 'Save' }).click();

  // A hint in a problem now comes from the command line tool.
  await page.goto('/dsa/pair-sum');
  await page.getByRole('tab', { name: 'Assistant' }).click();
  const chat = page.getByTestId('assistant');
  await chat.getByRole('textbox').fill('give me a hint');
  await chat.getByRole('textbox').press('Enter');
  await expect(chat).toContainText('Mock hint');
});

test('workspace: the canvas still adds, saves and keeps components', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href^="/problems/"]').first().click();
  await page.getByRole('button', { name: /design/i }).first().click();
  await expect(page).toHaveURL(/\/sessions\//);
  const nodes = page.locator('.react-flow__node');
  await expect(page.locator('.palette-item').first()).toBeVisible();
  await expect(page.locator('.react-flow__viewport')).toBeVisible();
  const before = await nodes.count();
  await page.locator('.palette-item').first().click();
  await expect(nodes).toHaveCount(before + 1);
  await page.keyboard.press('Control+D');
  await expect(nodes).toHaveCount(before + 2);
  await expect(page.locator('.save-state.saved')).toBeVisible();
  await page.reload();
  await expect(nodes).toHaveCount(before + 2);
});

test('offline mode: practice works and the interview explains it needs a model', async ({ page }) => {
  await page.goto(`http://127.0.0.1:${PORTS.offline}/interview`);
  await expect(page.getByRole('button', { name: 'Start interview' })).toBeDisabled();
  await expect(page.getByRole('link', { name: 'Open settings' })).toBeVisible();
  await page.goto(`http://127.0.0.1:${PORTS.offline}/skills`);
  await expect(page.getByTestId('skill-panel')).toContainText('0 of 24');
});

test('the desktop app installs the voice from the settings', async ({ page }) => {
  await page.addInitScript(() => {
    let state = 'absent';
    const status = () => Promise.resolve({ supported: true, state, dir: 'C:/voice' });
    Object.assign(window, { systemlabDesktop: { voice: { status, start: status, install: () => { state = 'ready'; return status(); } } } });
  });
  await page.goto('/settings');
  const panel = page.getByTestId('desktop-voice');
  await expect(panel.getByRole('status')).toContainText('Not installed');
  await panel.getByRole('button', { name: 'Install the voice' }).click();
  await expect(panel.getByRole('status')).toContainText('Ready');
});
