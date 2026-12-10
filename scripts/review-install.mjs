// Verify an exact pinned staging archive in a disposable profile; never touch retained login.
import { chromium, expect } from '@playwright/test';
import { readFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';
const directory = resolve(process.argv[2] ?? '');
const output = resolve(process.env.CHIRP_INSTALL_DIR ?? 'secrets/chirp-staging/review-install-2026-12-10');
const inventory = JSON.parse(await readFile(join(directory, 'inventory.json'), 'utf8'));
if (!/^[a-f0-9]{40}$/.test(inventory.sourceHead) || directory !== resolve('dist/staging-review', inventory.sourceHead.slice(0, 12))) throw Error('Expected pinned internal review directory');
const archive = join(directory, 'chirp-staging-review.zip');
const digest = createHash('sha256').update(await readFile(archive)).digest('hex');
if (digest !== inventory.archiveSha256) throw Error('Archive checksum mismatch');
await mkdir(output, { recursive: true, mode: 0o700 });
const root = await mkdtemp(join(tmpdir(), 'chirp-review-install-'));
let context, server;
const report = { sourceHead: inventory.sourceHead, archiveSha256: digest, archiveChecked: true, providerRequests: 0, errors: 0, complete: false };
try {
  execFileSync('python3', ['-c', `import json,zipfile,pathlib,sys,stat
archive,directory,inventory_path=sys.argv[1:]
inventory=json.loads(pathlib.Path(inventory_path).read_text())
expected={'chirp-staging-review/'+f['path'] for f in inventory['files']}
with zipfile.ZipFile(archive) as z:
 assert len(z.namelist())==len(expected) and set(z.namelist())==expected
 for item in z.infolist():
  p=pathlib.PurePosixPath(item.filename)
  assert not p.is_absolute() and '..' not in p.parts and chr(92) not in item.filename
  assert not item.is_dir() and not stat.S_ISLNK(item.external_attr>>16)
 z.extractall(directory)
`, archive, root, join(directory, 'inventory.json')]);
  const extracted = join(root, 'chirp-staging-review');
  for (const f of inventory.files) {
    const bytes = await readFile(join(extracted, f.path));
    if (bytes.length !== f.bytes || createHash('sha256').update(bytes).digest('hex') !== f.sha256) throw Error('Extracted member differs from inventory');
  }
  report.membersChecked = inventory.files.length;
  context = await chromium.launchPersistentContext(join(root, 'profile'), { channel: 'chromium', headless: true, viewport: { width: 1440, height: 1024 }, ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'] });
  context.on('console', m => { if (m.type() === 'error' && m.location().url.startsWith('chrome-extension:')) report.errors++; });
  context.on('weberror', () => report.errors++);
  context.on('request', request => { const host = new URL(request.url()).hostname; if (['api.notion.com', 'chirp-v2-staging.axel-ece.workers.dev'].includes(host)) report.providerRequests++; });
  const setup = await context.newPage(); await setup.goto('chrome://extensions/');
  await setup.evaluate(() => chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true }));
  await setup.close();
  const debug = await context.browser().newBrowserCDPSession();
  const { id } = await debug.send('Extensions.loadUnpacked', { path: extracted });
  if (id !== 'gmknjfdedebmobcefndohefichghmdfj') throw Error('Unexpected extension identity');
  report.extensionId = id;
  let worker = context.serviceWorkers().find(w => w.url().startsWith('chrome-extension://' + id + '/')) ?? await context.waitForEvent('serviceworker');
  const marker = await worker.evaluate(() => globalThis.__chirpReviewInstall ??= crypto.randomUUID());
  await worker.evaluate(() => chrome.runtime.reload()).catch(e => { if (!/closed|destroyed/i.test(String(e))) throw e; });
  const settings = await context.newPage(); await settings.goto('chrome-extension://' + id + '/settings.html');
  await expect.poll(async () => {
    for (const w of context.serviceWorkers()) {
      if (!w.url().startsWith('chrome-extension://' + id + '/')) continue;
      try { const next = await w.evaluate(() => globalThis.__chirpReviewInstall ??= crypto.randomUUID()); if (next !== marker) { worker = w; return true; } } catch { /* Reload replaced the worker. */ }
    }
    return false;
  }).toBe(true);
  const status = await settings.evaluate(() => chrome.runtime.sendMessage({ type: 'SETTINGS_STATUS' }));
  if (status?.ok !== true || status.view.session) throw Error('Fresh disconnected worker check failed');
  report.workerReloaded = true; report.workerResponded = true;
  await settings.close();
  server = createServer((_req, response) => response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><h1>Owned internal review fixture</h1><p>No client, personal or account information.</p>'));
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(0, '127.0.0.1', ok); });
  const page = await context.newPage(); await page.goto('http://127.0.0.1:' + server.address().port + '/'); await page.bringToFront();
  const { targetInfos } = await debug.send('Target.getTargets', { filter: [{ type: 'tab' }, { exclude: true }] });
  const target = targetInfos.find(t => t.type === 'tab' && t.url === page.url()); if (!target) throw Error('Owned source target absent');
  await debug.send('Extensions.triggerAction', { id, targetId: target.targetId });
  await expect.poll(() => page.frames().some(f => f.url().startsWith('chrome-extension://' + id + '/inpage.html?'))).toBe(true);
  const frame = page.frames().find(f => f.url().startsWith('chrome-extension://' + id + '/inpage.html?'));
  await expect(frame.getByRole('heading', { name: 'Connect to Notion', exact: true })).toBeVisible();
  await expect.poll(() => context.pages().some(p => p.url() === 'chrome-extension://' + id + '/launch.html')).toBe(false);
  await page.bringToFront(); report.toolbarDisconnected = true;
  await page.screenshot({ path: join(output, 'disconnected-toolbar.png') });
  const opened = context.waitForEvent('page'); await frame.getByRole('button', { name: 'Open Settings', exact: true }).click();
  const options = await opened; await options.waitForURL('chrome-extension://' + id + '/settings.html');
  await expect(options.getByRole('button', { name: 'Connect to Notion', exact: true })).toBeEnabled();
  await expect(page.locator('[data-chirp-host]')).toHaveCount(0); report.settingsOpened = true; report.hostDetached = true;
  report.complete = report.providerRequests === 0 && report.errors === 0;
} finally {
  await context?.close(); report.browserClosed = Boolean(context);
  await new Promise(ok => server?.listening ? server.close(ok) : ok()); report.serverClosed = true;
  await rm(root, { recursive: true, force: true }); report.temporaryProfileRemoved = true;
  await writeFile(join(output, 'install.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
  console.log(JSON.stringify(report));
}
if (!report.complete) process.exitCode = 1;
