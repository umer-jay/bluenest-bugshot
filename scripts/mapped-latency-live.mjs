// Actual configured-site performance sample. Only a unique local fixture mapping/card is created.
// Retained staging credentials stay in-browser; ordinary networking, no auth seeding or API mocks.
import { chromium, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { requestTiming } from './request-timing.mjs';
process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';
const id = 'gmknjfdedebmobcefndohefichghmdfj';
const workspace = 'd6caf3b2-2c7d-453e-a7b3-091050cda9ac';
const source = '431d8c3b-a715-81fe-8efc-000bcd4e435e';
const output = resolve(process.env.CHIRP_MAPPED_DIR ?? 'secrets/chirp-staging/mapped-latency-2026-12-10');
const prefix = '/chirp-latency-' + crypto.randomUUID().replaceAll('-', '');
const destination = { dataSourceId: source, project: 'Destination B' };
const title = '[TEST] Chirp configured-site latency';
await mkdir(output, { recursive: true, mode: 0o700 });
const result = { startedAt: new Date().toISOString(), ordinaryNetwork: true, ownedSyntheticPage: true, realProvider: true, complete: false, extensionErrors: 0, newCardsExpected: 1 };
let context, worker, settings, page, server, timing, mapping, mappingAttempted=false, expected, beforeMappings, original;
async function progress(stage) { console.log(JSON.stringify({ stage })); }
async function action(message) {
  const r = await Promise.race([
    settings.evaluate(message => chrome.runtime.sendMessage(message), message),
    new Promise((_, reject) => setTimeout(() => reject(Error('Owned staging action timeout')), 75000).unref()),
  ]);
  if (!r?.ok) throw Error('Owned staging action rejected');
  return r;
}
async function currentWorker(previous) {
  await expect.poll(async () => {
    for (const candidate of context.serviceWorkers()) {
      if (!candidate.url().startsWith('chrome-extension://' + id + '/')) continue;
      try {
        const marker = await candidate.evaluate(() => globalThis.__chirpMappedLatency ??= crypto.randomUUID());
        if (marker !== previous) { worker = candidate; return true; }
      } catch { /* The old context is destroyed by reload. */ }
    }
    return false;
  }, { timeout: 15000 }).toBe(true);
}
async function drafts() {
  return worker.evaluate(async () => {
    const db = await new Promise((ok, bad) => { const r = indexedDB.open('chirp-proof'); r.onupgradeneeded = () => { r.transaction.abort(); bad(Error('Retained database absent')); }; r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft read failed')); });
    try {
      const values = await new Promise((ok, bad) => { const r = db.transaction('drafts', 'readonly').objectStore('drafts').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft read failed')); });
      const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
      async function canonical(value) {
        if (value instanceof Blob) return { size: value.size, type: value.type, sha256: await hash(await value.arrayBuffer()), ...(value instanceof File ? { name: value.name, lastModified: value.lastModified } : {}) };
        if (Array.isArray(value)) return Promise.all(value.map(canonical));
        if (value && typeof value === 'object') return Object.fromEntries(await Promise.all(Object.keys(value).sort().map(async key => [key, await canonical(value[key])])));
        return value;
      }
      return Promise.all(values.map(async d => ({ tabId: d.tabId, id: d.request.chirpId, sha256: await hash(new TextEncoder().encode(JSON.stringify(await canonical(d)))) })));
    } finally { db.close(); }
  });
}
async function capture(tabId) {
  return worker.evaluate(async tabId => {
    const db = await new Promise((ok, bad) => { const r = indexedDB.open('chirp-proof'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft read failed')); });
    try {
      const d = await new Promise((ok, bad) => { const r = db.transaction('drafts', 'readonly').objectStore('drafts').get(tabId); r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft read failed')); });
      if (!d) return null;
      const image = async blob => { const b = await blob.arrayBuffer(); return { bytes: b.byteLength, sha256: Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b)), n => n.toString(16).padStart(2, '0')).join('') }; };
      return { chirpId: d.request.chirpId, destination: d.request.destination, requiresDestination: d.requiresDestination ?? false, delivery: d.delivery, state: d.state, captureImage: await image(d.screenshot), originalImage: await image(d.originalOutput ?? d.screenshot), sanitizedUrl: d.request.page.url };
    } finally { db.close(); }
  }, tabId);
}
try {
  context = await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'), { channel: 'chromium', headless: true, viewport: { width: 1440, height: 1024 }, deviceScaleFactor: 1, ignoreDefaultArgs: ['--disable-extensions'], args: ['--load-extension=' + resolve('apps/extension/.output/chrome-mv3'), '--enable-unsafe-extension-debugging'] });
  context.on('console', m => { if (m.type() === 'error' && m.location().url.startsWith('chrome-extension://' + id + '/')) result.extensionErrors++; });
  context.on('weberror', () => result.extensionErrors++);
  const bootstrap = await context.newPage(); await bootstrap.goto('chrome-extension://' + id + '/settings.html'); await currentWorker();
  const marker = await worker.evaluate(() => globalThis.__chirpMappedLatency);
  await worker.evaluate(() => chrome.runtime.reload()).catch(e => { if (!/closed|destroyed/i.test(String(e))) throw e; });
  await bootstrap.close().catch(() => undefined);
  settings = await context.newPage(); await settings.goto('chrome-extension://' + id + '/settings.html'); await currentWorker(marker);
  const status = (await action({ type: 'SETTINGS_STATUS' })).view;
  if (status.session?.workspaceId !== workspace) throw Error('Retained owned login unavailable');
  expected = { workspaceId: workspace, notionUserId: status.session.notionUserId }; result.loginReused = true; result.extensionReloaded = true;
  original = await drafts(); beforeMappings = (await action({ type: 'SETTINGS_MAPPINGS', expected })).mappings;
  if (beforeMappings.some(m => m.domain === '127.0.0.1' && m.pathPrefix === prefix)) throw Error('Test mapping unexpectedly exists');
  await writeFile(join(output, 'mapping-intent.json'), JSON.stringify({ domain: '127.0.0.1', pathPrefix: prefix, destination, expectedRevision: 0 }, null, 2) + '\n', { mode: 0o600 });
  await progress('create-owned-path-mapping'); mappingAttempted = true;
  const saved = await action({ type: 'SETTINGS_MAPPING_WRITE', expected, input: { action: 'save', domain: '127.0.0.1', pathPrefix: prefix, destination, expectedRevision: 0 } });
  mapping = saved.mappings.find(m => m.domain === '127.0.0.1' && m.pathPrefix === prefix);
  if (!mapping || JSON.stringify(mapping.destination) !== JSON.stringify(destination)) throw Error('Owned mapping not confirmed');
  const html = await readFile('tests/fixtures/fixture.html');
  server = createServer((req, res) => req.url === prefix + '/fixture.html' ? res.writeHead(200, { 'Content-Type': 'text/html' }).end(html) : res.writeHead(404).end());
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(0, '127.0.0.1', ok); });
  const url = 'http://127.0.0.1:' + server.address().port + prefix + '/fixture.html';
  let tabId;
  for (let i = 0; i < 40; i++) {
    page = await context.newPage(); await page.goto(url); await page.bringToFront();
    tabId = await worker.evaluate(async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0]?.id);
    if (Number.isInteger(tabId) && !original.some(d => d.tabId === tabId)) break;
    await page.close(); if (i === 39) throw Error('No unused draft tab available');
  }
  await page.getByRole('heading', { name: 'Chirp screenshot proof', exact: true }).waitFor();
  timing = await requestTiming(context, id); timing.phase('capture-and-fields');
  const debug = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await debug.send('Target.getTargets', { filter: [{ type: 'tab' }, { exclude: true }] });
  const target = targetInfos.find(t => t.type === 'tab' && t.url === url); if (!target) throw Error('Owned source target missing');
  await progress('timed-native-flow');
  const started = performance.now(); await debug.send('Extensions.triggerAction', { id, targetId: target.targetId });
  await expect.poll(() => page.frames().some(f => f.url().startsWith('chrome-extension://' + id + '/inpage.html?')), { timeout: 10000 }).toBe(true);
  const frameAttachedMs = performance.now() - started;
  const frame = page.frames().find(f => f.url().startsWith('chrome-extension://' + id + '/inpage.html?'));
  await frame.getByRole('heading', { name: 'Capture a screenshot', exact: true }).waitFor();
  const pickerReadyMs = performance.now() - started;
  await expect.poll(() => context.pages().some(p => p.url() === 'chrome-extension://' + id + '/launch.html')).toBe(false); await page.bringToFront();
  await frame.getByRole('button', { name: 'Visible area', exact: true }).click();
  await frame.getByRole('dialog').waitFor({ timeout: 60000 });
  await expect(frame.getByRole('heading', { name: 'Where should this report go?', exact: true })).toHaveCount(0);
  await frame.getByText('Loading report fields…', { exact: true }).waitFor({ state: 'hidden', timeout: 60000 });
  await frame.getByLabel('Assignee', { exact: true }).locator('option[value="' + expected.notionUserId + '"]').waitFor({ state: 'attached' });
  await expect(frame.getByRole('button', { name: 'Create card', exact: true })).toBeEnabled();
  const editorReadyMs = performance.now() - started;
  await frame.getByLabel('Title', { exact: true }).fill(title);
  await frame.getByLabel('Assignee', { exact: true }).selectOption(expected.notionUserId);
  timing.phase('submit'); const sendStarted = performance.now();
  await frame.getByRole('button', { name: 'Create card', exact: true }).click();
  await frame.getByRole('heading', { name: 'Card created', exact: true }).waitFor({ timeout: 180000 });
  const finished = performance.now(); timing.phase('after-send');
  result.latency = { clock: 'Node monotonic wall time', initialPageLoadAndMappingSetupExcluded: true, configuredSite: true, automaticDestinationIncluded: true, automatedTitleAndAssigneeIncluded: true, screenshotOutsideTimedPath: true, frameAttachedMs, pickerReadyMs, editorReadyMs, sendMs: finished - sendStarted, totalMs: finished - started, targets: { popupMs: 1000, cardMs: 15000 } };
  result.performanceSampleMet = frameAttachedMs < 1000 && pickerReadyMs < 1000 && finished - started < 15000;
  result.sentUrl = await frame.getByRole('link', { name: 'Open in Notion', exact: true }).getAttribute('href');
  const savedCapture = await capture(tabId);
  if (!savedCapture || savedCapture.requiresDestination || savedCapture.delivery !== 'direct' || savedCapture.state !== 'sent' || JSON.stringify(savedCapture.destination) !== JSON.stringify(destination)) throw Error('Mapped report destination/state mismatch');
  Object.assign(result, savedCapture, { sentPerson: expected.notionUserId, expectedTitle: title });
  await page.screenshot({ path: join(output, 'sent.png') });
  await frame.getByRole('button', { name: 'Close Chirp', exact: true }).click(); await page.locator('[data-chirp-host]').waitFor({ state: 'detached' });
  const final = await drafts(); result.previousDrafts = { count: original.length, unchanged: original.every(old => final.some(d => d.id === old.id && d.tabId === old.tabId && d.sha256 === old.sha256)) };
  result.personalPreferenceUnchanged = JSON.stringify((await action({ type: 'SETTINGS_STATUS' })).view.selected) === JSON.stringify(status.selected);
  result.complete = result.previousDrafts.unchanged && result.personalPreferenceUnchanged && result.extensionErrors === 0;
} catch (error) {
  result.failureClass = error instanceof Error ? error.name : 'unknown'; result.failure = 'Owned configured-site assertion or transport failure; inspect ignored local log.';
  console.error(error); process.exitCode = 1;
} finally {
  if (mappingAttempted && settings && expected) {
    try {
      // A lost save reply may still have created the row. Recover only this unique intent and
      // its initial revision/destination; never delete a changed row or another mapping.
      if (!mapping) {
        const catalog = (await action({ type: 'SETTINGS_MAPPINGS', expected })).mappings;
        const candidate = catalog.find(m => m.domain === '127.0.0.1' && m.pathPrefix === prefix);
        if (candidate && (candidate.revision !== 1 || JSON.stringify(candidate.destination) !== JSON.stringify(destination))) throw Error('Test mapping changed; preserve for manual review');
        mapping = candidate;
      }
      if (mapping) await action({ type: 'SETTINGS_MAPPING_WRITE', expected, input: { action: 'remove', domain: mapping.domain, pathPrefix: mapping.pathPrefix, expectedRevision: mapping.revision } });
      const remaining = (await action({ type: 'SETTINGS_MAPPINGS', expected })).mappings;
      result.ownedMappingRemoved = !remaining.some(m => m.domain === '127.0.0.1' && m.pathPrefix === prefix);
      result.otherMappingsUnchanged = JSON.stringify(remaining) === JSON.stringify(beforeMappings);
    } catch { result.cleanupNeeded = true; result.complete = false; process.exitCode = 1; }
  }
  if (timing) { result.requestTimings = timing.result(); await timing.close().catch(() => undefined); }
  await context?.close(); result.browserClosed = Boolean(context);
  await new Promise(ok => server?.listening ? server.close(ok) : ok()); result.serverClosed = true;
  result.complete = result.complete && result.ownedMappingRemoved === true && result.otherMappingsUnchanged === true;
  if (!result.complete || !result.performanceSampleMet) process.exitCode = 1;
  result.finishedAt = new Date().toISOString();
  await writeFile(join(output, 'evidence.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 });
  console.log(JSON.stringify(result));
}
