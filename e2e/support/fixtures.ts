import { test as base, expect, type Page } from '@playwright/test';

/** Every spec runs in English and fails on any uncaught error in the page. */
export const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => { if (!localStorage.getItem('systemlab.locale')) localStorage.setItem('systemlab.locale', 'en'); });
    await use(errors);
    expect(errors, 'uncaught errors in the page').toEqual([]);
  }, { auto: true }],
});

export { expect };

/** Replaces the document of a CodeMirror editor without triggering auto-closing brackets. */
export async function setCode(page: Page, code: string) {
  const content = page.locator('.cm-content');
  await content.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(code);
}
