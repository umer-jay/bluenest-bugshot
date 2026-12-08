import {
  test,
  expect,
  chromium,
  type Page,
  type Worker,
} from '@playwright/test';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

declare const chrome: {
  tabs: { captureVisibleTab(): Promise<string> };
  storage: Record<
    'local' | 'session',
    {
      setAccessLevel(options: {
        accessLevel: 'TRUSTED_CONTEXTS';
      }): Promise<void>;
      set(items: Record<string, unknown>): Promise<void>;
    }
  >;
  identity: { getRedirectURL(path: string): string };
};
const api = 'https://chirp-v2-staging.axel-ece.workers.dev';
const identity = {
  workspaceId: '55555555-5555-4555-8555-555555555555',
  notionUserId: '44444444-4444-4444-8444-444444444444',
  workspaceName: 'Synthetic test',
  personName: 'Synthetic person',
};
const destination = {
  dataSourceId: '11111111-1111-4111-8111-111111111111',
  project: 'Test',
};
async function saved(worker: Worker) {
  return worker.evaluate(async () => {
    if (
      !(await indexedDB.databases()).some(
        (database) => database.name === 'chirp-proof',
      )
    )
      return null;
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('chirp-proof', 1);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    try {
      const rows = await new Promise<
        Array<{
          request: {
            chirpId: string;
            page: { url: string };
            capture: { width: number; height: number; pixelRatio: number };
          };
          screenshot: Blob;
          state: string;
          pageUrl?: string;
        }>
      >((resolve, reject) => {
        const r = db.transaction('drafts').objectStore('drafts').getAll();
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
      const row = rows[0];
      if (!row) return null;
      const bitmap = await createImageBitmap(row.screenshot);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const drawing = canvas.getContext('2d');
      if (!drawing) throw Error('Missing screenshot pixel reader');
      drawing.drawImage(bitmap, 0, 0);
      bitmap.close();
      const firstPixel = Array.from(drawing.getImageData(0, 0, 1, 1).data);
      const bytes = await row.screenshot.arrayBuffer();
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      return {
        request: row.request,
        state: row.state,
        pageUrl: row.pageUrl || '',
        firstPixel,
        bytes: bytes.byteLength,
        digest: btoa(String.fromCharCode(...hash))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, ''),
      };
    } finally {
      db.close();
    }
  });
}

test('approved native capture and IndexedDB draft survive extension reload and retry exact bytes', async () => {
  test.setTimeout(45_000);
  // Chrome exposes action popups as 'other' targets; include them in this owned test driver.
  const oldAttachOther = process.env.PW_CHROMIUM_ATTACH_TO_OTHER;
  process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';
  const profile = await mkdtemp(join(tmpdir(), 'chirp-proof-native-'));
  const html = await readFile(resolve('tests/fixtures/fixture.html'));
  const server = createServer((request, response) => {
    if (
      new URL(request.url || '/', 'http://127.0.0.1:4173').pathname !==
      '/fixture.html'
    ) {
      response.writeHead(404);
      response.end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'text/html',
      'Cache-Control': 'no-store',
    });
    response.end(html);
  });
  let context;
  let listening = false;
  const errors: string[] = [];
  let failedUpload = true;
  let uploaded: Buffer | undefined;
  let outgoingReport: unknown;
  let originalId = '';
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(4173, '127.0.0.1', () => {
        listening = true;
        resolve();
      });
    });
    context = await chromium.launchPersistentContext(profile, {
      channel: 'chromium',
      headless: process.env.CHIRP_HEADED !== '1',
      viewport: { width: 1100, height: 780 },
      ignoreDefaultArgs: ['--disable-extensions'],
      args: ['--enable-unsafe-extension-debugging'],
    });
    context.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    context.on('weberror', (error) => errors.push(error.error().message));
    await context.route(api + '/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname === '/v1/proof/config') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(destination),
        });
        return;
      }
      if (url.pathname.startsWith('/v1/assets/')) {
        if (failedUpload) {
          failedUpload = false;
          await route.fulfill({
            status: 503,
            contentType: 'application/json',
            body: '{"ok":false}',
          });
          return;
        }
        uploaded = request.postDataBuffer()!;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            assetId: url.pathname.split('/').pop(),
            bytes: uploaded.length,
            digest: createHash('sha256').update(uploaded).digest('base64url'),
          }),
        });
        return;
      }
      if (url.pathname === '/v1/chirps') {
        outgoingReport = request.postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            chirpId: originalId,
            pageUrl: 'https://app.notion.com/chirp-local-proof',
          }),
        });
        return;
      }
      await route.abort();
      throw Error('Unexpected staging request in native test.');
    });
    const setup = await context.newPage();
    await setup.goto('chrome://extensions/');
    await setup.evaluate(
      'chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})',
    );
    await setup.close();
    const browser = context.browser();
    if (!browser) throw Error('Missing persistent browser');
    const debug = await browser.newBrowserCDPSession();
    const loaded = await debug.send('Extensions.loadUnpacked', {
      path: resolve('apps/extension/.output/chrome-mv3'),
    });
    let worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    expect(
      await worker.evaluate(
        'chrome.runtime.getManifest().action.default_popup',
      ),
    ).toBe('proof.html');
    const fixture = await context.newPage();
    await fixture.goto(
      'http://127.0.0.1:4173/fixture.html?email=synthetic-private-marker#token=synthetic-secret-marker',
    );
    await fixture.bringToFront();
    const before = await worker.evaluate(async () => {
      try {
        await chrome.tabs.captureVisibleTab();
        return true;
      } catch {
        return false;
      }
    });
    expect(before).toBe(false);
    const redirect = await worker.evaluate(
      async ({ identity }) => {
        await chrome.storage.local.setAccessLevel({
          accessLevel: 'TRUSTED_CONTEXTS',
        });
        await chrome.storage.session.setAccessLevel({
          accessLevel: 'TRUSTED_CONTEXTS',
        });
        await chrome.storage.local.set({
          'chirp:connection': { credential: 'a'.repeat(43), session: identity },
        });
        return chrome.identity.getRedirectURL('chirp-auth');
      },
      { identity },
    );
    expect(redirect).toBe(`https://${loaded.id}.chromiumapp.org/chirp-auth`);
    const targets = await debug.send('Target.getTargets', {
      filter: [{ type: 'tab' }, { exclude: true }],
    });
    const target = targets.targetInfos.find(
      (info) => info.type === 'tab' && info.url === fixture.url(),
    )?.targetId;
    if (!target)
      throw Error(
        'No fixture tab target: ' +
          JSON.stringify(
            targets.targetInfos.map((info) => ({
              type: info.type,
              url: info.url,
            })),
          ),
      );
    async function openAction(): Promise<Page> {
      await fixture.bringToFront();
      const popup = context!
        .waitForEvent('page', { timeout: 10000 })
        .catch(() => null);
      let actionError: unknown;
      const action = debug
        .send('Extensions.triggerAction', { id: loaded.id, targetId: target! })
        .catch((error) => {
          actionError = error;
        });
      const page = await popup;
      if (actionError) throw actionError;
      if (!page)
        throw Error(
          'Action did not open an extension popup page: ' +
            JSON.stringify(
              (
                await debug.send('Target.getTargets', { filter: [{}] })
              ).targetInfos.map((info) => ({ type: info.type, url: info.url })),
            ),
        );
      await action;
      await page.waitForURL(`chrome-extension://${loaded.id}/proof.html`, {
        timeout: 10000,
      });
      return page;
    }
    let popup = await openAction();
    await popup.getByRole('button', { name: 'capture', exact: true }).click();
    await expect.poll(async () => (await saved(worker))?.state).toBe('draft');
    const first = (await saved(worker))!;
    originalId = first.request.chirpId;
    expect(first.bytes).toBeGreaterThan(1000);
    expect(first.firstPixel).toEqual([238, 242, 255, 255]);
    expect(first.request.page.url).toBe('http://127.0.0.1:4173/fixture.html');
    await popup.getByRole('button', { name: 'Send / Retry' }).click();
    await expect.poll(async () => (await saved(worker))?.state).toBe('failed');
    expect((await saved(worker))?.digest).toBe(first.digest);
    await popup.close();
    const closed = new Promise<void>((resolve) =>
      worker.once('close', () => resolve()),
    );
    await worker.evaluate('chrome.runtime.reload()').catch((error) => {
      if (!/closed|destroyed/i.test(String(error))) throw error;
    });
    await closed;
    popup = await openAction();
    worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    const restored = (await saved(worker))!;
    expect(restored.digest).toBe(first.digest);
    expect(restored.request.chirpId).toBe(originalId);
    await popup.getByRole('button', { name: 'Send / Retry' }).click();
    await expect.poll(async () => (await saved(worker))?.state).toBe('sent');
    expect(uploaded).toBeDefined();
    expect(createHash('sha256').update(uploaded!).digest('base64url')).toBe(
      first.digest,
    );
    expect(uploaded!.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(uploaded!.readUInt32BE(16)).toBe(
      first.request.capture.width * first.request.capture.pixelRatio,
    );
    expect(uploaded!.readUInt32BE(20)).toBe(
      first.request.capture.height * first.request.capture.pixelRatio,
    );
    expect(JSON.stringify(outgoingReport)).not.toMatch(
      /synthetic-private-marker|synthetic-secret-marker/,
    );
    await expect(
      popup.getByRole('link', { name: 'Open in Notion' }),
    ).toHaveAttribute('href', 'https://app.notion.com/chirp-local-proof');
    expect(errors).toEqual([]);
  } finally {
    await context?.close();
    if (listening) {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    await rm(profile, { recursive: true, force: true });
    if (oldAttachOther === undefined)
      delete process.env.PW_CHROMIUM_ATTACH_TO_OTHER;
    else process.env.PW_CHROMIUM_ATTACH_TO_OTHER = oldAttachOther;
  }
});
