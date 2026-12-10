// Read-only public-client popup acceptance. No capture, auth seeding, site writes or card send.
import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';
const clients = {
  poubel: { url: 'https://poubel.com/products/evil-eye-charm-silver', heading: 'Evil Eye Charm' },
  lexxola: { url: 'https://lexxola.com/products/carmen-black-black', heading: 'Carmen | Black & Black', close: 'escape' },
  pastael: { url: 'https://pastael.co.uk/products/compressible-packing-cubes?variant=51117423788363', heading: 'Packing Cubes' },
};
const client = process.argv[2] ?? 'poubel';
if (!Object.hasOwn(clients, client)) throw Error('Use an explicitly reviewed public client');
const config = clients[client], id = 'gmknjfdedebmobcefndohefichghmdfj';
const output = resolve(process.env.CHIRP_CLIENT_POPUP_DIR ?? 'secrets/chirp-staging/' + client + '-popup-2026-12-10');
await mkdir(output, { recursive: true, mode: 0o700 });
const result = { startedAt: new Date().toISOString(), client, url: config.url, ordinaryNetwork: true, retainedProfile: true, captures: 0, providerRequests: 0, extensionErrors: 0, siteErrors: 0, complete: false };
let context, worker, page, phase = 'startup';
const deadline = setTimeout(() => { result.timedOut = true; void context?.close().catch(() => undefined); }, 90000).unref();
async function runningWorker(previous) {
  await expect.poll(async () => {
    for (const w of context.serviceWorkers()) {
      if (!w.url().startsWith('chrome-extension://' + id + '/')) continue;
      try { const mark = await w.evaluate(() => globalThis.__chirpClientPopup ??= crypto.randomUUID()); if (mark !== previous) { worker = w; return true; } } catch { /* Reload destroys the prior worker. */ }
    }
    return false;
  }, { timeout: 15000 }).toBe(true);
}
async function drafts() {
  return worker.evaluate(async () => {
    const db = await new Promise((ok, bad) => { const r = indexedDB.open('chirp-proof'); r.onupgradeneeded = () => { r.transaction.abort(); bad(Error('Retained database unavailable')); }; r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft read failed')); });
    try {
      const values = await new Promise((ok, bad) => { const r = db.transaction('drafts', 'readonly').objectStore('drafts').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft read failed')); });
      const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
      async function canonical(v) {
        if (v instanceof Blob) return { size: v.size, type: v.type, sha256: await hash(await v.arrayBuffer()), ...(v instanceof File ? { name: v.name, lastModified: v.lastModified } : {}) };
        if (Array.isArray(v)) return Promise.all(v.map(canonical));
        if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.keys(v).sort().map(async k => [k, await canonical(v[k])])));
        return v;
      }
      return Promise.all(values.map(async d => ({ tabId: d.tabId, id: d.request.chirpId, sha256: await hash(new TextEncoder().encode(JSON.stringify(await canonical(d)))) })));
    } finally { db.close(); }
  });
}
async function styles() {
  return page.evaluate(() => ({ x: scrollX, y: scrollY, htmlStyle: document.documentElement.getAttribute('style'), bodyStyle: document.body.getAttribute('style'), samples: ['body', 'h1', 'main', 'header'].map(selector => { const e = document.querySelector(selector); if (!e) return { selector, absent: true }; const s = getComputedStyle(e); return { selector, fontFamily: s.fontFamily, fontSize: s.fontSize, color: s.color, backgroundColor: s.backgroundColor, display: s.display, boxSizing: s.boxSizing }; }) }));
}
try {
  context = await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'), { channel: 'chromium', headless: true, viewport: { width: 1440, height: 1024 }, deviceScaleFactor: 1, ignoreDefaultArgs: ['--disable-extensions'], args: ['--load-extension=' + resolve('apps/extension/.output/chrome-mv3'), '--enable-unsafe-extension-debugging'] });
  context.on('request', r => { if (['api.notion.com', 'chirp-v2-staging.axel-ece.workers.dev'].includes(new URL(r.url()).hostname)) result.providerRequests++; });
  context.on('console', m => { if (m.type() === 'error' && m.location().url.startsWith('chrome-extension://' + id + '/')) result.extensionErrors++; });
  context.on('weberror', e => { if (e.page()?.url().startsWith('chrome-extension://' + id + '/') || e.error().stack?.includes('chrome-extension://' + id + '/')) result.extensionErrors++; else { result.siteErrors++; result.siteErrorSamples ??= []; if (result.siteErrorSamples.length < 10) result.siteErrorSamples.push({ phase, name: /^[A-Za-z0-9_]{1,80}$/.test(e.error().name) ? e.error().name : 'Error', attribution: 'site-or-unclassified' }); } });
  const boot = await context.newPage(); await boot.goto('chrome-extension://' + id + '/settings.html'); await runningWorker();
  const old = await worker.evaluate(() => globalThis.__chirpClientPopup);
  await worker.evaluate(() => chrome.runtime.reload()).catch(e => { if (!/closed|destroyed/i.test(String(e))) throw e; }); await boot.close().catch(() => undefined);
  const settings = await context.newPage(); await settings.goto('chrome-extension://' + id + '/settings.html'); await runningWorker(old);
  const status = await settings.evaluate(() => chrome.runtime.sendMessage({ type: 'SETTINGS_STATUS' }));
  if (status?.ok !== true || status.view.session?.workspaceId !== 'd6caf3b2-2c7d-453e-a7b3-091050cda9ac') throw Error('Retained owned login unavailable');
  const original = await drafts(); result.previousDraftCount = original.length; result.loginReused = true; result.workerReloaded = true;
  await worker.evaluate(() => { const capture = chrome.tabs.captureVisibleTab.bind(chrome.tabs); globalThis.__chirpClientCaptures = 0; chrome.tabs.captureVisibleTab = (...args) => { globalThis.__chirpClientCaptures++; return capture(...args); }; });
  let tabId;
  for (let n = 0; n < 40; n++) {
    phase = 'source-load'; page = await context.newPage(); const response = await page.goto(config.url, { waitUntil: 'domcontentloaded', timeout: 60000 }); result.httpStatus = response?.status(); await page.bringToFront();
    tabId = await worker.evaluate(async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0]?.id);
    if (Number.isInteger(tabId) && !original.some(d => d.tabId === tabId)) break;
    await page.close(); if (n === 39) throw Error('No unused source tab available');
  }
  if (result.httpStatus !== 200 || new URL(page.url()).hostname !== new URL(config.url).hostname) throw Error('Reviewed public source did not load');
  await page.getByRole('heading', { name: config.heading, exact: true, level: 1 }).waitFor({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  result.page = await page.evaluate(() => { const s = globalThis.Shopify; return { shopifyPresent: Boolean(s?.shop), shop: typeof s?.shop === 'string' ? s.shop : null, themeId: s?.theme?.id ?? null, themeRole: s?.theme?.role ?? null, domElements: document.querySelectorAll('*').length, scripts: document.scripts.length, stylesheets: document.styleSheets.length, resourceEntries: performance.getEntriesByType('resource').length, totalHeight: document.documentElement.scrollHeight }; });
  result.page.themeFingerprint = createHash('sha256').update(JSON.stringify([result.page.shop, result.page.themeId])).digest('hex'); delete result.page.shop; delete result.page.themeId;
  if (!result.page.shopifyPresent) throw Error('Shopify storefront metadata absent');
  phase = 'source-ready'; const before = await styles();
  const debug = await context.browser().newBrowserCDPSession(); const { targetInfos } = await debug.send('Target.getTargets', { filter: [{ type: 'tab' }, { exclude: true }] }); const target = targetInfos.find(t => t.type === 'tab' && t.url === page.url()); if (!target) throw Error('Native source target absent');
  phase = 'popup-opening'; const start = performance.now(); await debug.send('Extensions.triggerAction', { id, targetId: target.targetId });
  await expect.poll(() => page.frames().some(f => f.url().startsWith('chrome-extension://' + id + '/inpage.html?'))).toBe(true); result.frameAttachedMs = performance.now() - start;
  const frame = page.frames().find(f => f.url().startsWith('chrome-extension://' + id + '/inpage.html?')); await frame.getByRole('heading', { name: 'Capture a screenshot', exact: true }).waitFor(); result.pickerReadyMs = performance.now() - start; phase = 'popup-open';
  await expect.poll(() => context.pages().some(p => p.url() === 'chrome-extension://' + id + '/launch.html')).toBe(false); await page.bringToFront();
  const during = await styles(); result.sourceStylesDuringUnchanged = JSON.stringify(before) === JSON.stringify(during);
  result.closedShadow = await page.evaluate(() => document.querySelector('[data-chirp-host]')?.shadowRoot === null);
  result.directChirpIframeCount = await page.locator('iframe[src^="chrome-extension://' + id + '/"]').count();
  await frame.evaluate(() => document.fonts.ready); result.popupFont = await frame.getByRole('button', { name: 'Full page', exact: true }).evaluate(b => getComputedStyle(b).fontFamily);
  await page.screenshot({ path: join(output, 'popup.png') });
  result.closeInput = config.close === 'escape' ? 'native Escape' : 'native Cancel button';
  if (config.close === 'escape') await page.keyboard.press('Escape');
  else await frame.getByRole('button', { name: 'Cancel capture', exact: true }).click();
  await page.locator('[data-chirp-host]').waitFor({ state: 'detached' }); result.hostRemoved = true; phase = 'after-close';
  result.sourceStylesAfterUnchanged = JSON.stringify(before) === JSON.stringify(await styles());
  const summary = page.locator('summary').filter({ hasText: /Product Details|Description|Delivery/i }).first();
  if (await summary.count() && await summary.isVisible()) {
    const wasOpen = await summary.evaluate(e => e.closest('details')?.open); await summary.click(); const nowOpen = await summary.evaluate(e => e.closest('details')?.open);
    result.siteControl = { kind: 'details-summary', toggled: typeof wasOpen === 'boolean' && nowOpen === !wasOpen };
    if (!result.siteControl.toggled) throw Error('Public details control did not toggle');
  } else result.siteControl = { kind: 'not-observed', toggled: false };
  await page.screenshot({ path: join(output, 'after-close.png') });
  const after = await drafts(); result.draftsUnchanged = JSON.stringify(original) === JSON.stringify(after);
  result.captures = await worker.evaluate(() => globalThis.__chirpClientCaptures);
  result.sessionRemoved = await worker.evaluate(async tabId => !Object.hasOwn(await chrome.storage.session.get('chirp:inpage:' + tabId), 'chirp:inpage:' + tabId), tabId);
  result.complete = result.frameAttachedMs < 1000 && result.pickerReadyMs < 1000 && result.sourceStylesDuringUnchanged && result.sourceStylesAfterUnchanged && result.closedShadow && result.directChirpIframeCount === 0 && /Inter.?Tight/.test(result.popupFont) && result.draftsUnchanged && result.sessionRemoved && result.captures === 0 && result.providerRequests === 0 && result.extensionErrors === 0;
} catch (e) { result.failureClass = e instanceof Error ? e.name : 'unknown'; result.failure = 'Read-only client popup assertion failed; inspect ignored local log.'; console.error(e); process.exitCode = 1; }
finally { clearTimeout(deadline); if (page && !result.complete) await page.screenshot({ path: join(output, 'failure.png') }).catch(() => undefined); await context?.close(); result.browserClosed = Boolean(context); result.finishedAt = new Date().toISOString(); await writeFile(join(output, 'evidence.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 }); console.log(JSON.stringify(result)); }
if (!result.complete) process.exitCode = 1;
