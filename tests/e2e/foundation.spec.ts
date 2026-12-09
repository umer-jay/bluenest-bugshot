import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';

test('popup reaches its real worker before and after an extension reload', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'chirp-foundation-'));
  const extensionPath = resolve('apps/extension/.output/chrome-mv3');
  const errors: string[] = [];
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel: 'chromium',
      headless: true,
      ignoreDefaultArgs: ['--disable-extensions'],
      // Confined to the disposable profile; explicit unpacked loading supports runtime.reload.
      args: ['--enable-unsafe-extension-debugging'],
    });
    context.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    context.on('weberror', (error) => errors.push(error.error().message));
    const manifest = JSON.parse(
      await readFile(join(extensionPath, 'manifest.json'), 'utf8'),
    );
    const expectedId = createHash('sha256')
      .update(Buffer.from(manifest.key, 'base64'))
      .digest('hex')
      .slice(0, 32)
      .replace(/[0-9a-f]/g, (digit) =>
        String.fromCharCode(97 + parseInt(digit, 16)),
      );
    const browser = context.browser();
    if (!browser) throw new Error('Persistent Chromium browser unavailable');
    // Chrome ignores a hand-written developer_mode preference in a new profile. Use its own
    // configuration API so reload does not disable the unpacked extension as unsupported.
    const setup = await context.newPage();
    await setup.goto('chrome://extensions/');
    await setup.evaluate(
      'chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})',
    );
    expect(
      await setup.evaluate('chrome.developerPrivate.getProfileConfiguration()'),
    ).toMatchObject({ inDeveloperMode: true });
    await setup.close();
    const debug = await browser.newBrowserCDPSession();
    const loaded = await debug.send('Extensions.loadUnpacked', {
      path: extensionPath,
    });
    expect(loaded.id).toBe(expectedId);
    expect(manifest.action.default_popup).toBe('launch.html');

    const page = await context.newPage();
    await test.step('open popup and wake the idle worker', async () => {
      await page.goto(`chrome-extension://${expectedId}/popup.html`);
      await expect(
        page.getByRole('heading', { name: 'Chirp', exact: true }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Check Chirp' }).click();
      await expect(page.getByRole('status')).toHaveText('Chirp is ready.');
    });
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    const extensionId = await worker.evaluate<string>('chrome.runtime.id');
    expect(extensionId).toBe(expectedId);
    let originalClosed = false;
    let replacementObserved = false;
    worker.on('close', () => {
      originalClosed = true;
    });
    context.on('serviceworker', (replacement) => {
      if (replacement !== worker && replacement.url() === worker.url())
        replacementObserved = true;
    });
    await worker.evaluate('chrome.runtime.reload()').catch((error) => {
      if (!/closed|destroyed/i.test(String(error))) throw error;
    });
    await expect.poll(() => originalClosed).toBe(true);
    const reloaded = await context.newPage();
    await test.step('reopen popup after reload and reach the replacement worker', async () => {
      // Reload closes the old worker before Chrome finishes registering the extension again.
      await expect(async () => {
        await reloaded.goto(`chrome-extension://${extensionId}/popup.html`);
      }).toPass({ timeout: 5_000 });
      await reloaded.getByRole('button', { name: 'Check Chirp' }).click();
      await expect(reloaded.getByRole('status')).toHaveText('Chirp is ready.');
      await expect.poll(() => replacementObserved).toBe(true);
    });
    const proof = await context.newPage();
    await proof.goto(`chrome-extension://${extensionId}/proof.html`);
    await expect(
      proof.getByRole('heading', { name: 'Chirp', exact: true }),
    ).toBeVisible();
    await expect(
      proof.getByText(
        'Test permissions and staging access are pending approval. Capture and sign-in are disabled.',
      ),
    ).toHaveCount(0);
    for (const button of await proof.getByRole('button').all())
      await expect(button).toBeEnabled();
    expect(errors).toEqual([]);
  } finally {
    try {
      await context?.close();
    } finally {
      await rm(profile, { recursive: true, force: true });
    }
  }
});
