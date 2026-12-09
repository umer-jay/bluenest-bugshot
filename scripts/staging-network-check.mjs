// Native extension connectivity, without changing DNS/protocols unless explicitly comparing fallback.
// Keeps credentials in the browser; never creates reports or changes mappings/schema.
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const id = 'gmknjfdedebmobcefndohefichghmdfj';
// Native GET omits Origin: /auth/session must deny it; authenticated /proof/outputs and
// the real Settings schema read establish retained-connection validity, without relaxing auth.
const api = 'https://chirp-v2-staging.axel-ece.workers.dev';
const workspace = 'd6caf3b2-2c7d-453e-a7b3-091050cda9ac';
const source = '431d8c3b-a715-81fe-8efc-000bcd4e435e';
const output = resolve(process.env.CHIRP_NETWORK_DIR ?? 'secrets/chirp-staging/network-check-2026-12-10');
await mkdir(output, { recursive: true, mode: 0o700 });

async function observeNetwork(context) {
  const debug = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await debug.send('Target.getTargets');
  const target = targetInfos.find(t => t.type === 'service_worker' && t.url.startsWith('chrome-extension://' + id + '/'));
  if (!target) throw Error('Staging worker network target unavailable');
  const { sessionId } = await debug.send('Target.attachToTarget', { targetId: target.targetId, flatten: false });
  const requests = new Map();
  let nextId = 1;
  const listener = event => {
    if (event.sessionId !== sessionId) return;
    const { method, params: p } = JSON.parse(event.message);
    if (method === 'Network.requestWillBeSent') {
      const url = new URL(p.request.url);
      // Never persist request/response headers, bodies, query strings, auth or provider URLs.
      if (url.origin === api && ['/health', '/v1/auth/session', '/v1/proof/outputs', '/v1/direct/access'].includes(url.pathname))
        requests.set(p.requestId, { path: url.pathname, method: p.request.method });
    }
    const r = p?.requestId && requests.get(p.requestId);
    if (!r) return;
    if (method === 'Network.responseReceived') Object.assign(r, {
      status: p.response.status, protocol: p.response.protocol,
      remoteAddress: p.response.remoteIPAddress, remotePort: p.response.remotePort,
      connectionReused: p.response.connectionReused, fromDiskCache: Boolean(p.response.fromDiskCache),
    });
    if (method === 'Network.loadingFinished') r.complete = true;
    if (method === 'Network.loadingFailed') Object.assign(r, {
      complete: false, networkError: /^net::ERR_[A-Z0-9_]+$/.test(p.errorText) ? p.errorText : 'unclassified',
      canceled: Boolean(p.canceled), ...(p.blockedReason ? { blockedReason: p.blockedReason } : {}),
      ...(p.corsErrorStatus ? { corsError: p.corsErrorStatus.corsError } : {}),
    });
  };
  debug.on('Target.receivedMessageFromTarget', listener);
  await debug.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: nextId++, method: 'Network.enable' }) });
  return { requests, async close() { debug.off('Target.receivedMessageFromTarget', listener); await debug.detach(); } };
}

async function check(mode) {
  const diagnostic = mode === 'ipv4-fallback';
  const args = ['--load-extension=' + resolve('apps/extension/.output/chrome-mv3')];
  if (diagnostic) args.push('--disable-quic', '--disable-http2', '--host-resolver-rules=MAP chirp-v2-staging.axel-ece.workers.dev 104.21.90.161');
  const result = { mode, startedAt: new Date().toISOString(), dnsOverride: diagnostic, protocolsDisabled: diagnostic, checks: [], consoleErrors: 0 };
  const context = await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'), {
    channel: 'chromium', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args,
  });
  let network;
  try {
    context.on('console', message => { if (message.type() === 'error' && message.location().url.startsWith('chrome-extension://' + id + '/')) result.consoleErrors++; });
    context.on('weberror', () => result.consoleErrors++);
    const page = await context.newPage();
    await page.goto('chrome-extension://' + id + '/settings.html');
    const worker = context.serviceWorkers().find(w => w.url().startsWith('chrome-extension://' + id + '/')) ?? await context.waitForEvent('serviceworker', { timeout: 15000 });
    if (!worker.url().startsWith('chrome-extension://' + id + '/')) throw Error('Expected staging worker unavailable');
    network = await observeNetwork(context);
    // No body text, bearer, connection identity or provider response is returned to Node.
    const checks = await worker.evaluate(async ({ api, workspace }) => {
      const connection = (await chrome.storage.local.get('chirp:connection'))['chirp:connection'];
      if (!connection || connection.session.workspaceId !== workspace) return { retainedConnection: false, checks: [] };
      const checks = [];
      for (const path of ['/health', '/v1/auth/session', '/v1/proof/outputs']) {
        const start = performance.now();
        try {
          const response = await fetch(api + path, { headers: path === '/health' ? {} : { Authorization: 'Bearer ' + connection.credential }, credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
          const body = await response.json();
          const expectedStatus = path === '/v1/auth/session' ? 403 : 200;
          const valid = path === '/health' ? body.service === 'Chirp' : path === '/v1/auth/session' ? body.ok === false && body.error?.code === 'ORIGIN_DENIED' : body.outputVersion === 2 && body.directSendVersion === 1;
          checks.push({ path, status: response.status, expectedStatus, valid, elapsedMs: Math.round(performance.now() - start) });
        } catch (error) {
          checks.push({ path, errorClass: error instanceof Error ? error.name : 'unknown', error: error instanceof DOMException && error.name === 'TimeoutError' ? 'timeout' : 'network-or-response-error', elapsedMs: Math.round(performance.now() - start) });
        }
      }
      return { retainedConnection: true, checks };
    }, { api, workspace });
    Object.assign(result, checks);
    if (checks.retainedConnection && checks.checks.find(c => c.path === '/v1/proof/outputs')?.valid) {
      const started = Date.now();
      const schema = await Promise.race([page.evaluate(async source => {
        const result = await chrome.runtime.sendMessage({ type: 'SETTINGS_INSPECT', dataSourceId: source });
        return { ok: result?.ok === true, compatible: result?.review?.compatible === true, correctSource: result?.review?.id === source };
      }, source), new Promise((_, reject) => setTimeout(() => reject(Error('Owned source inspection exceeded 45 seconds')), 45000).unref())]);
      result.ownedSourceInspection = { ...schema, elapsedMs: Date.now() - started };
    }
    result.pass = result.retainedConnection === true && result.checks.length === 3 && result.checks.every(c => c.status === c.expectedStatus && c.valid) && result.ownedSourceInspection?.compatible === true && result.ownedSourceInspection?.correctSource === true && result.consoleErrors === 0;
    result.transport = Array.from(network.requests.values());
  } finally {
    await network?.close();
    await context.close();
  }
  result.finishedAt = new Date().toISOString();
  return result;
}

const normal = await check('ordinary-network');
const results = [normal];
if (!normal.pass) results.push(await check('ipv4-fallback'));
const report = { date: new Date().toISOString(), nativeExtension: true, retainedProfile: true, newCards: 0, mappingOrSchemaWrites: 0, results, limit: 'Connectivity and owned schema reads only. Auth-session native GET must be origin-denied. No ordinary-network upload/receipt, IPv6-family proof, new OAuth or broad reliability claim.' };
await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
console.log(JSON.stringify(report));
if (!normal.pass) process.exitCode = 1;
