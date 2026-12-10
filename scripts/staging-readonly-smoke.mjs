// Explicit staging rollout readback: retained auth stays in-browser; no reports/mapping/schema writes.
import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';
const id = 'gmknjfdedebmobcefndohefichghmdfj';
const api = 'https://chirp-v2-staging.axel-ece.workers.dev';
const workspace = 'd6caf3b2-2c7d-453e-a7b3-091050cda9ac';
const source = '431d8c3b-a715-81fe-8efc-000bcd4e435e';
const output = resolve(process.env.CHIRP_READONLY_DIR ?? 'secrets/chirp-staging/slack-rollout-2026-12-10/native');
await mkdir(output, { recursive: true, mode: 0o700 });
const report = { startedAt: new Date().toISOString(), ordinaryNetwork: true, reloaded: false, newReports: 0, mappingOrSchemaWrites: 0, extensionErrors: 0, pass: false };
const context = await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'), {
  channel: 'chromium', headless: true, viewport: { width: 1440, height: 1024 },
  ignoreDefaultArgs: ['--disable-extensions'], args: ['--load-extension=' + resolve('apps/extension/.output/chrome-mv3')],
});
let worker;
async function currentWorker(previous) {
  await expect.poll(async () => {
    for (const candidate of context.serviceWorkers()) {
      if (!candidate.url().startsWith('chrome-extension://' + id + '/')) continue;
      try {
        const marker = await candidate.evaluate(() => globalThis.__chirpReadOnlyInstance ??= crypto.randomUUID());
        if (marker !== previous) { worker = candidate; return true; }
      } catch { /* Extension reload destroys its old execution context. */ }
    }
    return false;
  }, { timeout: 15000 }).toBe(true);
}
async function draftDigest() {
  return worker.evaluate(async () => {
    const db = await new Promise((ok, bad) => {
      const r = indexedDB.open('chirp-proof');
      // Fail without creating a database if the expected retained profile is absent.
      r.onupgradeneeded = () => { r.transaction.abort(); bad(Error('Retained draft database absent')); };
      r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft database unavailable'));
    });
    try {
      const drafts = await new Promise((ok, bad) => {
        const r = db.transaction('drafts', 'readonly').objectStore('drafts').getAll();
        r.onsuccess = () => ok(r.result); r.onerror = () => bad(Error('Draft read failed'));
      });
      const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
      async function canonical(value) {
        if (value instanceof Blob) return { blobSha256: await hash(await value.arrayBuffer()), size: value.size, type: value.type, ...(value instanceof File ? { name: value.name, lastModified: value.lastModified } : {}) };
        if (Array.isArray(value)) return Promise.all(value.map(canonical));
        if (value && typeof value === 'object') return Object.fromEntries(await Promise.all(Object.keys(value).sort().map(async key => [key, await canonical(value[key])])));
        return value;
      }
      return { count: drafts.length, sha256: await hash(new TextEncoder().encode(JSON.stringify(await canonical(drafts)))) };
    } finally { db.close(); }
  });
}
try {
  context.on('console', m => { if (m.type() === 'error' && m.location().url.startsWith('chrome-extension://' + id + '/')) report.extensionErrors++; });
  context.on('weberror', () => report.extensionErrors++);
  const bootstrap = await context.newPage();
  await bootstrap.goto('chrome-extension://' + id + '/settings.html');
  await currentWorker();
  const marker = await worker.evaluate(() => globalThis.__chirpReadOnlyInstance);
  const before = await draftDigest();
  await worker.evaluate(() => chrome.runtime.reload()).catch(e => { if (!/closed|destroyed/i.test(String(e))) throw e; });
  await bootstrap.close().catch(() => undefined);
  const page = await context.newPage();
  await page.goto('chrome-extension://' + id + '/settings.html');
  await currentWorker(marker); report.reloaded = true;
  report.api = await worker.evaluate(async ({ api, workspace }) => {
    const connection = (await chrome.storage.local.get('chirp:connection'))['chirp:connection'];
    if (connection?.session?.workspaceId !== workspace) return { retainedConnection: false };
    const checks = []; const mappingBodies = [];
    for (const [path, version] of [['/health'], ['/v1/proof/outputs'], ['/v1/site-mappings'], ['/v1/site-mappings', '2'], ['/v1/slack/channels'], ['/v1/slack/mappings']]) {
      const response = await fetch(api + path, { headers: { ...(path === '/health' ? {} : { Authorization: 'Bearer ' + connection.credential }), ...(version ? { 'X-Chirp-Mapping-Version': version } : {}) }, credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
      const body = await response.json();
      const disabled = path.startsWith('/v1/slack/');
      const valid = disabled ? response.status === 503 && body.ok === false && body.error?.code === 'UNAVAILABLE' : response.status === 200 && (path === '/health' ? body.service === 'Chirp' : path === '/v1/proof/outputs' ? body.outputVersion === 2 && body.directSendVersion === 1 : Array.isArray(body.mappings));
      if (path === '/v1/site-mappings') mappingBodies.push(JSON.stringify(body));
      checks.push({ path, ...(version ? { requestedVersion: version } : {}), status: response.status, valid });
    }
    return { retainedConnection: true, checks, legacyMappingBodiesEqual: mappingBodies.length === 2 && mappingBodies[0] === mappingBodies[1] };
  }, { api, workspace });
  const inspection = await page.evaluate(async source => {
    const r = await chrome.runtime.sendMessage({ type: 'SETTINGS_INSPECT', dataSourceId: source });
    return { ok: r?.ok === true, compatible: r?.review?.compatible === true, correctSource: r?.review?.id === source };
  }, source);
  report.ownedSourceInspection = inspection;
  await page.getByRole('button', { name: 'Load Slack setup', exact: true }).click();
  const section = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Slack notifications', exact: true }) });
  await expect(section.getByRole('status')).toHaveText('Slack setup is unavailable. Your saved reports are kept.', { timeout: 20000 });
  await expect(section.getByRole('button', { name: 'Save Slack preference', exact: true })).toHaveCount(0);
  await section.screenshot({ path: join(output, 'slack-disabled.png') });
  report.settingsUnavailable = true;
  const after = await draftDigest();
  report.drafts = { count: before.count, unchanged: JSON.stringify(before) === JSON.stringify(after) };
  report.pass = report.api.retainedConnection === true && report.api.checks.length === 6 && report.api.checks.every(c => c.valid) && report.api.legacyMappingBodiesEqual && Object.values(inspection).every(Boolean) && report.drafts.unchanged && report.extensionErrors === 0;
} catch (error) {
  // Persist no raw URL/provider body or authentication material.
  report.failureClass = error instanceof Error ? error.name : 'unknown';
  report.failure = 'Read-only staging assertion or network check failed; inspect locally before publishing.';
  throw error;
} finally {
  await context.close(); report.browserClosed = true; report.finishedAt = new Date().toISOString();
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
  console.log(JSON.stringify(report));
}
if (!report.pass) process.exitCode = 1;
