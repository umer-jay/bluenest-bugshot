import { test, expect, chromium, type BrowserContext } from '@playwright/test';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

test('restricted native tabs request the correct notification without injection, capture, auth or a report', async () => {
  test.setTimeout(60000);
  const root = await mkdtemp(join(tmpdir(), 'chirp-restricted-'));
  let context: BrowserContext | undefined;
  let ownId = "";
  const errors: {name:string;message:string;source:string}[] = [];
  const browserErrors: {name:string;message:string;source:string}[] = [];
  const results: unknown[] = [];
  try {
    const companion = join(root, 'companion'); await mkdir(companion);
    await writeFile(join(companion, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: 'Chirp restricted-page test fixture', version: '0.0.0' }));
    await writeFile(join(companion, 'page.html'), '<!doctype html><title>Restricted extension fixture</title><h1>Restricted extension test page</h1><p>Owned native test fixture; no permissions or background script.</p>');
    context = await chromium.launchPersistentContext(join(root, 'profile'), {
      channel: 'chromium', headless: true, viewport: { width: 1100, height: 780 },
      ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'],
    });
    context.on('weberror', e => {const url=e.page()?.url()??'',error=e.error(),entry={name:error.name,message:error.message.slice(0,180),source:url};if((url.startsWith('chrome://')||url.startsWith('https://chromewebstore.google.com/'))&&(!ownId||!error.stack?.includes(ownId)))browserErrors.push(entry);else errors.push(entry);});
    const setup = await context.newPage(); await setup.goto('chrome://extensions/');
    await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');
    // Keep an owned tab alive: closing the last tab can terminate a persistent Chrome window.
    const debug = await context.browser()!.newBrowserCDPSession();
    const { id } = await debug.send('Extensions.loadUnpacked', { path: resolve('apps/extension/.output/chrome-mv3') });
    ownId=id;
    const other = await debug.send('Extensions.loadUnpacked', { path: companion });
    const worker = context.serviceWorkers().find(w => w.url().startsWith('chrome-extension://' + id + '/')) ?? await context.waitForEvent('serviceworker');
    await worker.evaluate(() => {
      const c = (globalThis as any).chrome;
      const probe = (globalThis as any).__restrictedProbe = { notifications: [] as any[], injections: 0, captures: 0, auth: 0, providerFetches: 0 };
      const create = c.notifications.create.bind(c.notifications);
      c.notifications.create = async (...args: any[]) => {
        const options = typeof args[0] === 'string' ? args[1] : args[0];
        const result = { title: options.title, message: options.message, type: options.type, localIcon: options.iconUrl === c.runtime.getURL('/icons/128.png'), accepted: false, listed: false };
        const notificationId = await create(...args); result.accepted = typeof notificationId === 'string';
        result.listed = Object.hasOwn(await c.notifications.getAll(), notificationId);
        await c.notifications.clear(notificationId); probe.notifications.push(result); return notificationId;
      };
      for (const [object, method, counter] of [[c.scripting, 'executeScript', 'injections'], [c.tabs, 'captureVisibleTab', 'captures'], [c.identity, 'launchWebAuthFlow', 'auth']] as const) {
        const original = object[method].bind(object); object[method] = (...args: any[]) => { probe[counter]++; return original(...args); };
      }
      const fetcher = globalThis.fetch;
      globalThis.fetch = async (...args) => { const url = new URL(typeof args[0] === 'string' ? args[0] : args[0] instanceof URL ? args[0].href : args[0].url); if (['api.notion.com', 'chirp-v2-staging.axel-ece.workers.dev'].includes(url.hostname)) probe.providerFetches++; return fetcher(...args); };
    });
    const cases = [
      { name: 'Chrome settings', url: 'chrome://settings/', syntheticBody: false },
      { name: 'Other extension', url: `chrome-extension://${other.id}/page.html`, syntheticBody: false },
      ...(process.env.CHIRP_RESTRICTED_LIVE_STORE==='1' ? [{name:'Live Web Store',url:'https://chromewebstore.google.com/',syntheticBody:false}] : []),
    ];
    for (let index = 0; index < cases.length; index++) {
      const item = cases[index]!; const page = await context.newPage();
      const response=await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: 15000 });if(item.name==='Live Web Store')expect(response?.status()).toBe(200);await page.bringToFront();
      const before = page.url();
      const targets = await debug.send('Target.getTargets', { filter: [{ type: 'tab' }, { exclude: true }] });
      const target = targets.targetInfos.find(t => t.type === 'tab' && t.url === before); expect(target).toBeDefined();
      await debug.send('Extensions.triggerAction', { id, targetId: target!.targetId });
      await expect.poll(() => worker.evaluate(() => (globalThis as any).__restrictedProbe.notifications.length)).toBe(index + 1);
      if(item.name==='Live Web Store')expect(new URL(page.url()).origin).toBe('https://chromewebstore.google.com');else expect(page.url()).toBe(before);
      expect(page.frames().filter(f => f.url().includes('/inpage.html?'))).toHaveLength(0);
      await expect.poll(() => context!.pages().filter(p => p.url().startsWith(`chrome-extension://${id}/launch.html`)).length).toBe(0);
      if (item.name === 'Other extension') await page.screenshot({ path: test.info().outputPath('restricted-extension.png') });
      results.push({ ...item, actualUrl:before,loadedStatus:response?.status()??null,sourceUnchanged:page.url()===before,chirpFrameCount:0 }); await page.close();
    }
    const probe = await worker.evaluate(async () => {
      const c = (globalThis as any).chrome;
      const session = await c.storage.session.get(null), local = await c.storage.local.get(null);
      const databases = await indexedDB.databases(); let reports = 0;
      if (databases.some(d => d.name === 'chirp-proof')) {
        const db = await new Promise<IDBDatabase>((ok, bad) => { const r = indexedDB.open('chirp-proof'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
        try { if (db.objectStoreNames.contains('drafts')) reports = await new Promise<number>(ok => { const r = db.transaction('drafts').objectStore('drafts').count(); r.onsuccess = () => ok(r.result); }); } finally { db.close(); }
      }
      return { ...(globalThis as any).__restrictedProbe, permission: await c.notifications.getPermissionLevel(), reports, connected: Boolean(local['chirp:connection']), inpageSessions: Object.keys(session).filter(k => k.startsWith('chirp:inpage:')).length };
    });
    expect(probe.notifications).toHaveLength(cases.length);
    for (const n of probe.notifications) expect(n).toMatchObject({ title: 'Chirp', message: 'Chirp can’t capture this page.', type: 'basic', localIcon: true, accepted: true });
    expect(probe).toMatchObject({ injections: 0, captures: 0, auth: 0, providerFetches: 0, reports: 0, connected: false, inpageSessions: 0, permission: 'granted' });
    await writeFile(test.info().outputPath('restricted-results.json'), JSON.stringify({ nativeApi: true, osToast: 'Not visually observed in headless mode', cases: results, probe, errors, browserErrors }, null, 2));
    expect(errors).toEqual([]);
  } finally { await context?.close(); await rm(root, { recursive: true, force: true }); }
});
