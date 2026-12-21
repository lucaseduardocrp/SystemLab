import { expect, test, type Page } from '@playwright/test';
import { firstNetwork } from '../services/shared/lab/labs/first-network';

let done = 0;

/** Types a command in the machine's terminal and waits for the shell to finish it. */
async function run(page: Page, node: string, command: string) {
  await page.getByRole('tab', { name: node, exact: true }).click();
  const terminal = page.locator(`.lab-terminal[data-node="${node}"]`);
  await terminal.locator('.xterm-screen').click();
  const mark = `ok${++done}`;
  // The mark is split so that the echo of the typed line does not count.
  await page.keyboard.type(`${command}; echo ${mark.slice(0, 1)}''${mark.slice(1)}`);
  await page.keyboard.press('Enter');
  await expect(terminal.locator('.xterm-rows')).toContainText(mark, { timeout: 60_000 });
}

test('the first lab is completed inside the app and destroyed', async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('systemlab.locale', 'en'));

  await page.goto('/labs');
  await page.getByTestId(`lab-${firstNetwork.slug}`).click();
  const started = Date.now();
  await page.getByRole('button', { name: 'Start the lab' }).click();
  await expect(page.getByTestId('lab-room')).toBeVisible({ timeout: 240_000 });
  console.log(`boot: ${Math.round((Date.now() - started) / 1000)}s`);

  for (const [index, mission] of firstNetwork.missions.entries()) {
    for (const step of mission.solution) await run(page, step.node, step.run);
    const section = page.getByTestId(`mission-${mission.id}`);
    if (index > 0) await section.locator('.lab-mission-head').click();
    await section.getByRole('button', { name: 'Validate' }).click();
    for (const check of mission.checks) {
      await expect(page.getByTestId(`check-${check.id}`)).toHaveAttribute('data-passed', 'true', { timeout: 90_000 });
    }
    await expect(section).toHaveClass(/done/);
  }
  await page.screenshot({ path: 'e2e/.tmp/lab-room.png' });

  await page.getByRole('tab', { name: 'Capture' }).click();
  await expect(page.getByTestId('lab-capture').locator('tbody tr').first()).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download .pcap' }).click();
  expect((await download).suggestedFilename()).toBe('systemlab-capture.pcap');
  await page.getByRole('tab', { name: 'Machines' }).click();
  await expect(page.getByText(/\d+ \/ 128 MB/).first()).toBeVisible({ timeout: 60_000 });

  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByLabel('Technical report').fill('Two machines on one subnet; the database port is reachable only from the application.');
  await page.getByRole('button', { name: 'Grade' }).click();
  await expect(page.getByTestId('lab-result')).toContainText('100', { timeout: 120_000 });
  // The written report goes through the AI gateway (the stand-in model here) and is kept with the attempt.
  await expect(page.locator('.lab-review')).toContainText('Mock summary.', { timeout: 60_000 });
  await page.getByRole('button', { name: 'Destroy and go to labs' }).click();

  await expect(page.getByTestId('lab-history')).toContainText('100');
  await expect(page.getByTestId('lab-live')).toHaveCount(0);

  // The finished lab is a round of the skills it declares.
  await page.goto('/skills');
  await page.locator('.skill-row', { hasText: 'Network security' }).click();
  await expect(page.getByTestId('skill-panel')).toContainText(`Lab · ${firstNetwork.title.en}`);
  expect(errors).toEqual([]);
});

test('the catalog in Portuguese and dark theme', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('systemlab.locale', 'pt-BR'); localStorage.setItem('systemlab.theme', 'dark'); });
  await page.goto('/labs');
  await expect(page.getByRole('heading', { name: /Construa, quebre e proteja/ })).toBeVisible();
  await expect(page.getByTestId('lab-build-your-first-network')).toContainText('Monte sua primeira rede');
  await page.screenshot({ path: 'e2e/.tmp/lab-catalog.png', fullPage: true });
});

test('a drawn topology boots, and the snapshot reset brings it back', async ({ page }) => {
  test.setTimeout(400_000);
  await page.addInitScript(() => localStorage.setItem('systemlab.locale', 'en'));
  await page.goto('/labs/sandbox');
  await page.screenshot({ path: 'e2e/.tmp/lab-sandbox.png', fullPage: true });
  await page.getByRole('button', { name: 'Boot topology' }).click();
  await expect(page.getByTestId('lab-room')).toBeVisible({ timeout: 240_000 });
  await run(page, 'alpha', 'ip addr add 10.0.0.1/24 dev eth0 && ip link set eth0 up && touch /root/marker');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start over' }).click();
  await expect(page.locator('.lab-terminal[data-node="alpha"] .xterm-rows')).toContainText('snapshot: baseline', { timeout: 60_000 });
  await run(page, 'alpha', "test -e /root/marker || echo marker-gone''");
  await expect(page.locator('.lab-terminal[data-node="alpha"] .xterm-rows')).toContainText('marker-gone');
  await page.getByRole('button', { name: 'Destroy', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Destroy' }).click();
  await expect(page.getByRole('button', { name: 'Boot topology' })).toBeVisible({ timeout: 30_000 });
});

test('leaving through browser history asks first', async ({ page }) => {
  test.setTimeout(400_000);
  await page.addInitScript(() => localStorage.setItem('systemlab.locale', 'en'));
  await page.goto('/labs');
  await page.getByTestId(`lab-${firstNetwork.slug}`).click();
  await page.getByRole('button', { name: 'Start the lab' }).click();
  await expect(page.getByTestId('lab-room')).toBeVisible({ timeout: 240_000 });

  await page.goBack();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Leave the lab?');
  await expect(page.getByTestId('lab-room')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await page.goBack();
  await dialog.getByRole('button', { name: 'Keep it running' }).click();
  await expect(page).toHaveURL(/\/categories\/infrastructure\?tab=labs$/);
  await expect(page.getByTestId('lab-live')).toBeVisible();

  await page.getByRole('button', { name: 'Destroy', exact: true }).click();
  await expect(page.getByTestId('lab-live')).toHaveCount(0);
});

test('a second live environment is refused and can be replaced; a failed boot can be retried', async ({ page }) => {
  test.setTimeout(400_000);
  await page.addInitScript(() => localStorage.setItem('systemlab.locale', 'en'));
  const reconciled = page.waitForResponse((response) => response.url().endsWith('/api/labs/environments/reconcile'));
  await page.goto(`/labs/${firstNetwork.slug}`);
  await reconciled;
  // A record another window left live.
  const other = await page.request.post('/api/labs/environments', { data: { labSlug: firstNetwork.slug, labVersion: 1, driver: 'wasm', ramMb: 256 } });
  expect(other.status()).toBe(201);
  await page.getByRole('button', { name: 'Start the lab' }).click();
  const failed = page.getByTestId('lab-failed');
  await expect(failed).toContainText('The lab did not start');

  // Replacing it now hits a missing image, which must end in a clean, retryable failure.
  await page.route('**/lab-image/initramfs.gz', (route) => route.abort());
  await failed.getByRole('button', { name: 'Close the other one and start' }).click();
  await expect(failed.getByRole('button', { name: 'Try again' })).toBeVisible({ timeout: 60_000 });
  const live = await (await page.request.get('/api/labs/environments')).json();
  expect(JSON.stringify(live)).not.toMatch(/"state":"(creating|running|resetting)"/);

  await page.unroute('**/lab-image/initramfs.gz');
  await failed.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByTestId('lab-room')).toBeVisible({ timeout: 240_000 });
  await page.getByRole('button', { name: 'Destroy', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Destroy' }).click();
  await expect(page.getByRole('button', { name: 'Start the lab' })).toBeVisible();
});

test('a topology edited by hand boots with what was drawn', async ({ page }) => {
  test.setTimeout(500_000);
  await page.addInitScript(() => localStorage.setItem('systemlab.locale', 'en'));
  await page.goto('/labs/sandbox');
  const canvas = page.getByTestId('lab-topology');
  const node = (name: string) => canvas.locator('.react-flow__node', { has: page.locator(`strong:text-is("${name}")`) });
  const connect = async (machine: string, network: string) => {
    const from = await node(machine).locator('.react-flow__handle[data-handleid="bottom"]').boundingBox();
    const to = await node(network).locator('.react-flow__handle[data-handleid="top"]').boundingBox();
    await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
    await page.mouse.down();
    await page.mouse.move(to!.x + to!.width / 2, to!.y + to!.height / 2, { steps: 12 });
    await page.mouse.up();
  };
  const inspector = page.getByTestId('lab-inspector');

  await page.getByRole('button', { name: 'Machine', exact: true }).click();
  await page.getByRole('button', { name: 'Network', exact: true }).click();
  await canvas.locator('.react-flow__controls-fitview').click();
  await connect('node3', 'lan');
  await connect('node3', 'lan2');
  await node('node3').click();
  await inspector.getByLabel('eth0', { exact: true }).fill('10.0.0.3/24');
  await inspector.getByLabel('eth1', { exact: true }).fill('10.0.1.3/24');
  await node('alpha').click();
  await inspector.getByLabel('eth0', { exact: true }).fill('10.0.0.1/24');
  await page.screenshot({ path: 'e2e/.tmp/lab-sandbox-edited.png', fullPage: true });

  await page.getByRole('button', { name: 'Boot topology' }).click();
  await expect(page.getByTestId('lab-room')).toBeVisible({ timeout: 240_000 });
  await run(page, 'node3', 'ping -c 1 -W 5 10.0.0.1');
  await expect(page.locator('.lab-terminal[data-node="node3"] .xterm-rows')).toContainText('1 packets received');
  await run(page, 'node3', 'ip -o -4 addr show eth1');
  await expect(page.locator('.lab-terminal[data-node="node3"] .xterm-rows')).toContainText('10.0.1.3/24');
  await page.getByRole('button', { name: 'Destroy', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Destroy' }).click();
});
