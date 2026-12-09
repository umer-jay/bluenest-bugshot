// Resume only the exact owned failed report; never captures or allocates another Chirp ID.
import { chromium, expect } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const folder = resolve(process.env.CHIRP_RETRY_DIR ?? 'secrets/chirp-staging/receipt-retry-2026-12-10');
const evidence = JSON.parse(await readFile(join(folder, 'evidence.json'), 'utf8'));
const mode = evidence.modes[0];
if (evidence.modes.length !== 1 || mode.receiptLoss?.dropped !== 1 || mode.receiptLoss.serverStatus !== 200 || !mode.failedDraftPreserved) throw Error('Expected owned failed-receipt evidence');
const id = 'gmknjfdedebmobcefndohefichghmdfj';
const context = await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'), { channel: 'chromium', headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: ['--load-extension=' + resolve('apps/extension/.output/chrome-mv3')] });
let worker;
const result = { chirpId: mode.chirpId, tabId: mode.tabId, allocatedNewReport: false, complete: false };
try {
  let page = await context.newPage();
  await page.goto('chrome-extension://' + id + '/settings.html');
  worker = context.serviceWorkers().find(w => w.url().startsWith('chrome-extension://' + id + '/')) ?? await context.waitForEvent('serviceworker');
  const prior=await worker.evaluate(()=>globalThis.__chirpRetryInstance??=crypto.randomUUID());
  await worker.evaluate(()=>chrome.runtime.reload()).catch(e=>{if(!/closed|destroyed/i.test(String(e)))throw e;});
  await page.close().catch(()=>undefined);page=await context.newPage();await page.goto('chrome-extension://' + id + '/settings.html');
  await expect.poll(async()=>{for(const w of context.serviceWorkers()){if(!w.url().startsWith('chrome-extension://'+id+'/'))continue;try{if(await w.evaluate(()=>globalThis.__chirpRetryInstance??=crypto.randomUUID())!==prior){worker=w;return true;}}catch{}}return false;},{timeout:10000}).toBe(true);
  result.extensionReloadVerified=true;
  await worker.evaluate(async({tabId,chirpId})=>{
    const c=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];if(c?.session.workspaceId!=='d6caf3b2-2c7d-453e-a7b3-091050cda9ac')throw Error('Owned workspace required');
    const db=await new Promise((ok,bad)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});
    try{const d=await new Promise((ok,bad)=>{const r=db.transaction('drafts').objectStore('drafts').get(tabId);r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});if(d?.request.chirpId!==chirpId||d?.request.destination.dataSourceId!=='431d8c3b-a715-81fe-8efc-000bcd4e435e'||d?.identity.notionUserId!==c.session.notionUserId)throw Error('Exact owned report required');}finally{db.close()}
  },{tabId:mode.tabId,chirpId:mode.chirpId});
  await worker.evaluate(({chirpId}) => {
    // Only safe transport metadata is retained. The original fetch gets its untouched arguments.
    const original = globalThis.fetch;
    globalThis.__chirpRetryTransport = [];
    globalThis.__chirpRetryRestore = () => { globalThis.fetch = original; };
    globalThis.fetch = async (...args) => {
      const u = new URL(typeof args[0] === 'string' ? args[0] : args[0].url);
      const path = u.hostname === 'chirp-v2-staging.axel-ece.workers.dev' ? u.pathname : u.hostname === 'api.notion.com' ? u.pathname.replace(/[a-f0-9-]{36}/gi, ':id') : null;
      try { const r = await original(...args); const entry={ path, method: args[1]?.method ?? 'GET', status: r.status };
        if (u.origin==='https://api.notion.com' && u.pathname==='/v1/data_sources/431d8c3b-a715-81fe-8efc-000bcd4e435e/query' && args[1]?.method==='POST') {
          const input=JSON.parse(args[1].body);if(input.filter?.rich_text?.equals===chirpId){
            const data=await r.clone().json();entry.query={hasMore:data.has_more,rows:data.results.map(p=>({id:p.id,url:p.url,parent:p.parent,properties:{'Reported by':{people:p.properties?.['Reported by']?.people?.map(x=>({id:x.id}))},'Chirp ID':p.properties?.['Chirp ID']}}))};
          }
        }
        if (path) globalThis.__chirpRetryTransport.push(entry); return r; }
      catch (e) { if (path) globalThis.__chirpRetryTransport.push({ path, error: e instanceof Error ? e.name : 'unknown' }); throw e; }
    };
  },{chirpId:mode.chirpId});
  await page.goto(`chrome-extension://${id}/editor.html?tabId=${mode.tabId}&chirpId=${mode.chirpId}`);
  await page.getByRole('button', { name: 'Retry', exact: true }).waitFor({ timeout: 30000 });
  await page.getByText('Loading report fields…', { exact: true }).waitFor({ state: 'hidden', timeout: 30000 });
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect.poll(() => page.getByRole('button', { name: 'Retry', exact: true }).count()).toBe(0);
  const state = await Promise.race([
    page.getByRole('heading', { name: 'Card created', exact: true }).waitFor({ timeout: 90000 }).then(() => 'sent'),
    page.getByRole('button', { name: 'Retry', exact: true }).waitFor({ timeout: 90000 }).then(() => 'failed'),
  ]);
  result.state = state;
  if (state === 'sent') {
    result.pageUrl = await page.getByRole('link', { name: 'Open in Notion', exact: true }).getAttribute('href');
    result.complete = result.pageUrl === mode.receiptLoss.pageUrl;
  }
  await page.screenshot({ path: join(folder, 'resume.png') });
} catch (error) {
  result.failure = error instanceof Error ? error.name : 'unknown';
} finally {
  if (worker) result.transport = await worker.evaluate(() => { globalThis.__chirpRetryRestore?.(); return globalThis.__chirpRetryTransport; }).catch(() => []);
  await context.close();
  await writeFile(join(folder, 'resume.json'), JSON.stringify(result, null, 2), { mode: 0o600 });
}
console.log(JSON.stringify(result));
if (!result.complete) process.exitCode = 1;
