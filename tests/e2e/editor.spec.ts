import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

test('editor preserves its draft, isolates styles, and uses the real bundled design assets', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'chirp-editor-'));
  const errors: string[] = [];
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel: 'chromium', headless: true,
      viewport: { width: 1440, height: 1024 }, deviceScaleFactor: 1,
      ignoreDefaultArgs: ['--disable-extensions'],
      args: ['--enable-unsafe-extension-debugging'],
    });
    context.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    context.on('weberror', (error) => errors.push(error.error().message));
    const browser = context.browser();
    if (!browser) throw new Error('Native extension browser unavailable');
    const setup = await context.newPage();
    await setup.goto('chrome://extensions/');
    await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');
    await setup.close();
    const debug = await browser.newBrowserCDPSession();
    const loaded = await debug.send('Extensions.loadUnpacked', { path: resolve('apps/extension/.output/chrome-mv3') });
    let page = await context.newPage();
    const open = async () => {
      await page.goto(`chrome-extension://${loaded.id}/editor.html`);
      await expect(page.getByRole('dialog', { name: 'Report a bug' })).toBeVisible();
      await expect(page.getByRole('dialog')).toBeFocused();
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.attachment-image[data-preview-ready="true"]').waitFor();
      await page.locator('img').evaluateAll(async (images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode())));
    };
    await open();
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    expect(await worker.evaluate('chrome.runtime.id')).toBe(loaded.id);

    await test.step('capture real source-size UI and audit visible asset bounds', async () => {
      await expect(page.getByLabel('Priority', { exact: true })).toHaveValue('Medium');
      await expect(page.getByText('Reported by', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Copy for agent' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Pencil', exact: true })).toBeDisabled();
      await expect(page.getByRole('dialog')).toHaveCSS('width', '1153px');
      await page.screenshot({ path: test.info().outputPath('editor-source-size.png'), caret: 'hide' });
      const assets = await page.locator('img').evaluateAll((images) => images.map((item) => {
        const image = item as HTMLImageElement;
        return { src: image.getAttribute('src'), alt: image.alt, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight, bounds: image.getBoundingClientRect().toJSON() };
      }));
      expect(assets.length).toBeGreaterThan(15);
      for (const asset of assets) {
        if(asset.alt==='Reference attachment.png')expect(asset.src).toMatch(/^(blob:chrome-extension:|chrome-extension:\/\/[^/]+\/assets\/|\/assets\/)/);else expect(asset.src).toMatch(/^(chrome-extension:\/\/[^/]+)?\/assets\//);
        expect(asset.naturalWidth).toBeGreaterThan(0);
        expect(asset.bounds.width).toBeGreaterThan(0);
        expect(asset.bounds.height).toBeGreaterThan(0);
      }
      await writeFile(test.info().outputPath('editor-assets.json'), JSON.stringify(assets, null, 2));
      const inspectStyles = () => page.locator('.editor-dialog, button, input, textarea, select, img, p, section, form').evaluateAll((elements) => elements.map((element) => {
        const style = getComputedStyle(element);
        return { bounds: element.getBoundingClientRect().toJSON(), font: style.font, color: style.color, background: style.background, padding: style.padding, border: style.border, shadow: style.boxShadow };
      }));
      const before = await inspectStyles();
      await page.addStyleTag({ content: 'button,input,textarea,select,img,p,section,form{font:48px serif!important;padding:50px!important;background:red!important;border:20px solid blue!important}' });
      expect(await inspectStyles()).toEqual(before);
    });

    await test.step('trap keyboard focus and preserve edits across close/reopen', async () => {
      await page.getByRole('dialog').focus();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'Close editor' })).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(page.getByRole('button', { name: 'Create card' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name: 'Close editor' })).toBeFocused();
      await page.getByLabel('Title', { exact: true }).fill('Packing cube image overlaps the title');
      await page.getByLabel('Description', { exact: true }).fill('Visible after opening the product page.');
      await expect(page.locator('.date-placeholder')).toHaveText('dd/mm/yyyy');
      await page.getByLabel('Deadline', { exact: true }).focus();
      await expect(page.locator('.date-placeholder')).toBeHidden();
      await expect(page.getByLabel('Deadline', { exact: true })).toHaveCSS('color','rgb(20, 21, 26)');
      await page.getByLabel('Deadline', { exact: true }).fill('2026-12-11');
      await expect(page.locator('.date-placeholder')).toHaveCount(0);
      await page.getByLabel('Priority', { exact: true }).selectOption('High');
      await page.getByLabel('Assignee', { exact: true }).selectOption('qa');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.getByRole('button', { name: 'Reopen editor' }).click();
      await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Packing cube image overlaps the title');
      await expect(page.getByLabel('Description', { exact: true })).toHaveValue('Visible after opening the product page.');
      await expect(page.getByLabel('Priority', { exact: true })).toHaveValue('High');
      await expect(page.getByLabel('Deadline', { exact: true })).toHaveValue('2026-12-11');
      await page.getByLabel('Deadline', { exact: true }).fill('');
      await page.getByLabel('Deadline', { exact: true }).focus();
      await expect(page.locator('.date-placeholder')).toBeHidden();
      await page.getByLabel('Title', { exact: true }).focus();
      await expect(page.locator('.date-placeholder')).toBeVisible();
      await expect(page.locator('.date-placeholder')).toHaveText('dd/mm/yyyy');
      await expect(page.getByLabel('Assignee', { exact: true })).toHaveValue('qa');
    });

    await test.step('retain attachments through close/reopen and remove them explicitly', async () => {
      await page.getByRole('button', { name: 'Remove Reference attachment.png', exact: true }).click();
      await page.getByRole('button', { name: 'Remove Reference attachment.pdf', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Add attachments', exact: true })).toHaveText('Drop files or add attachments');
      await page.getByLabel('Choose attachments').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('Local reproduction notes') });
      await expect(page.getByRole('button', { name: 'Remove notes.txt' })).toBeVisible();
      await expect(page.locator('.attachment').filter({ has: page.getByRole('button', { name: 'Remove notes.txt' }) }).locator('.file-extension')).toHaveText('TXT');
      await page.getByRole('button', { name: 'Close editor' }).click();
      await page.getByRole('button', { name: 'Reopen editor' }).click();
      await expect(page.getByRole('button', { name: 'Remove notes.txt' })).toBeVisible();
      await page.getByRole('button', { name: 'Remove notes.txt' }).click();
      const dropped = await page.evaluateHandle(() => {
        const transfer = new DataTransfer();
        transfer.items.add(new File(['Dropped reproduction notes'], 'dropped.txt', { type: 'text/plain' }));
        return transfer;
      });
      await page.locator('.composer').dispatchEvent('drop', { dataTransfer: dropped });
      await dropped.dispose();
      await expect(page.getByRole('button', { name: 'Remove dropped.txt' })).toBeVisible();
      await page.getByRole('button', { name: 'Remove dropped.txt' }).click();
      await page.getByLabel('Description', { exact: true }).evaluate((element) => {
        const transfer = new DataTransfer();
        transfer.items.add(new File(['Pasted reproduction notes'], 'pasted.txt', { type: 'text/plain' }));
        element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: transfer, bubbles: true, cancelable: true }));
      });
      await expect(page.getByRole('button', { name: 'Remove pasted.txt' })).toBeVisible();
    });

    await test.step('schema switching and local failure preserve the report', async () => {
      await page.getByRole('button', { name: 'Change', exact: true }).click();
      await page.getByLabel('Database', { exact: true }).selectOption('review');
      await expect(page.getByLabel('Project', { exact: true })).toHaveValue('chirp');
      await expect(page.getByLabel('Deadline', { exact: true })).toHaveCount(0);
      await expect(page.getByLabel('Assignee', { exact: true })).toHaveValue('');
      await expect(page.getByLabel('Post to #qa')).toBeChecked();
      await page.getByLabel('Post to #qa').uncheck();
      await page.getByLabel('Title', { exact: true }).focus();
      await page.keyboard.press('Control+Enter');
      await expect(page.getByRole('alert')).toHaveText('Your report is saved here. Try creating the card again.');
      await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
      await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Packing cube image overlaps the title');
      await expect(page.getByLabel('Post to #qa')).not.toBeChecked();
    });

    await test.step('high-density icons retain vector sources and their full control size',async()=>{
      const cdp=await context!.newCDPSession(page);
      await cdp.send('Emulation.setDeviceMetricsOverride',{width:1440,height:1024,deviceScaleFactor:2,mobile:false});
      await open();
      const cursor=page.getByRole('button',{name:'Move',exact:true}).locator('img');
      await expect(cursor).toBeVisible();
      expect(await cursor.evaluate((image:HTMLImageElement)=>({vector:image.currentSrc.endsWith('.svg'),width:image.getBoundingClientRect().width,height:image.getBoundingClientRect().height}))).toEqual({vector:true,width:28,height:28});
      const pdf=page.locator('.file-tile img');
      expect(await pdf.evaluate((image:HTMLImageElement)=>({vector:image.currentSrc.endsWith('.svg'),width:image.getBoundingClientRect().width,height:image.getBoundingClientRect().height}))).toEqual({vector:true,width:24,height:24});
      await cdp.send('Emulation.clearDeviceMetricsOverride');
    });

    await test.step('extension reload reopens the preview and worker without errors', async () => {
      await worker.evaluate('chrome.runtime.reload()').catch((error) => { if (!/closed|destroyed/i.test(String(error))) throw error; });
      page = await context!.newPage();
      await expect(async () => { await open(); }).toPass({ timeout: 5000 });
      const manifest = JSON.parse(await readFile('apps/extension/.output/chrome-mv3/manifest.json', 'utf8'));
      expect(manifest.action.default_popup).toBe('launch.html');
      expect(manifest.permissions).toEqual(['activeTab', 'storage', 'identity', 'scripting', 'notifications']);
      expect(errors).toEqual([]);
    });
  } finally {
    try { await context?.close(); } finally { await rm(profile, { recursive: true, force: true }); }
  }
});
