// Interactive owned-fixture diagnostic. Real extension APIs and live staging; no seeded session.
// JSON-line commands over private process stdin. Callback URLs are never logged.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, mkdir, writeFile, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';
import { LiveAnnotationGuard } from './live-annotation-guard.ts';
const annotationGuard = new LiveAnnotationGuard();
process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';
const disposable = process.env.CHIRP_FRESH_PROFILE === '1';
// Stable local profile for normal staging checks; explicit fresh mode remains for OAuth isolation.
const profile = disposable ? await mkdtemp(join(tmpdir(), 'chirp-live-owned-')) : resolve('secrets/chirp-staging/browser-profile');
await mkdir(profile, { recursive: true, mode: 0o700 }); await chmod(profile, 0o700);
const output = resolve('secrets/chirp-staging', process.env.CHIRP_LIVE_KIND === 'profile-control' ? 'profile-control' : process.env.CHIRP_LIVE_KIND === 'd1' ? 'live-d1' : process.env.CHIRP_LIVE_KIND === 'cpu' ? 'live-cpu' : process.env.CHIRP_LIVE_KIND === 'dual' ? 'live-dual' : process.env.CHIRP_LIVE_KIND === 'editor' ? 'live-editor' : 'live-proof');
await mkdir(output, { recursive: true, mode: 0o700 });
const html = await readFile('tests/fixtures/fixture.html');
const server = createServer((req, res) => {
  if (req.url === '/favicon.ico') { res.writeHead(204).end(); return; }
  if (req.url !== '/fixture.html') { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(html);
});
let context, popup, editor, worker, debug, fixture, id, fixtureTabId, authUrl = '';
const apiMetrics = [];
const startedRequests = new WeakMap();
const errors = [];
let closed = false;
async function cleanup() {
  if (closed) return; closed = true;
  await worker?.evaluate("chrome.action.setPopup({popup:'launch.html'})").catch(()=>undefined);
  await context?.close(); server.close(); if (disposable) await rm(profile, { recursive: true, force: true });
}
process.once('SIGINT', () => { void cleanup().finally(() => process.exit(130)); });
process.once('SIGTERM', () => { void cleanup().finally(() => process.exit(143)); });
async function saved() {
  return worker.evaluate(async (tabId) => {
    if (!(await indexedDB.databases()).some(d => d.name === 'chirp-proof')) return null;
    const db = await new Promise((ok, bad) => { const q = indexedDB.open('chirp-proof'); q.onsuccess = () => ok(q.result); q.onerror = () => bad(q.error); });
    try {
      const row = await new Promise((ok, bad) => { const q = db.transaction('drafts').objectStore('drafts').get(tabId); q.onsuccess = () => ok(q.result); q.onerror = () => bad(q.error); }); if (!row) return null;
      const originalOutput = row.originalOutput ? { bytes:row.originalOutput.size, digest:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await row.originalOutput.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('') } : null;
      const bytes = new Uint8Array(await row.screenshot.arrayBuffer());
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      return {delivery:row.delivery??'relay',attachments:row.attachments??[], originalOutput, state: row.state, request: row.request, editor: row.editor || null, annotations:row.annotations || null, requestFrozen: !!row.requestFrozen, pageUrl: row.pageUrl || '', bytes: bytes.length, digest: Array.from(hash, v => v.toString(16).padStart(2, '0')).join('') };
    } finally { db.close(); }
  },fixtureTabId);
}
async function openAction() {
  await worker.evaluate("chrome.action.setPopup({popup:'proof.html'})");
  await fixture.bringToFront();
  const targets = await debug.send('Target.getTargets', { filter: [{ type: 'tab' }, { exclude: true }] });
  const target = targets.targetInfos.find(t => t.type === 'tab' && t.url === fixture.url());
  if (!target) throw Error('Owned fixture tab missing');
  const opened = context.waitForEvent('page', { timeout: 10000 });
  await debug.send('Extensions.triggerAction', { id, targetId: target.targetId });
  popup = await opened;
  fixtureTabId = await worker.evaluate(async()=> (await chrome.tabs.query({})).find(tab=>tab.url==='http://127.0.0.1:4173/fixture.html')?.id);
  if (!Number.isSafeInteger(fixtureTabId)) throw Error('Owned fixture tab ID missing');
  await popup.waitForURL(`chrome-extension://${id}/proof.html`);
}
try {
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(4173, '127.0.0.1', ok); });
  context = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: process.env.CHIRP_HEADED !== '1', viewport: { width: 1100, height: 780 }, deviceScaleFactor: 2, ignoreDefaultArgs: ['--disable-extensions'], args: ['--load-extension=' + resolve('apps/extension/.output/chrome-mv3'), '--enable-unsafe-extension-debugging', '--disable-quic', '--disable-http2', ...(process.env.CHIRP_NETLOG ? ['--log-net-log=' + join(output, 'netlog.json')] : []), ...(process.env.CHIRP_FORCE_IP ? ['--host-resolver-rules=MAP chirp-v2-staging.axel-ece.workers.dev ' + process.env.CHIRP_FORCE_IP] : [])] });
  context.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 200)); });
  context.on('weberror', error => errors.push(error.error().message.slice(0, 200)));
  context.on('requestfailed', req => errors.push(new URL(req.url()).origin + new URL(req.url()).pathname + ': ' + req.failure()?.errorText));
  context.on('response', res => { const req = res.request(); const u = new URL(req.url()); if (['https://chirp-v2-staging.axel-ece.workers.dev','https://api.notion.com'].includes(u.origin)) apiMetrics.push({ host:u.hostname,method: req.method(), path: u.pathname, status: res.status(), wallMs: Date.now() - (startedRequests.get(req) || Date.now()) }); });
  context.on('request', req => { startedRequests.set(req, Date.now()); const u = new URL(req.url()); if (u.origin + u.pathname === 'https://api.notion.com/v1/oauth/authorize') authUrl = req.url(); });
  const manifest = JSON.parse(await readFile('apps/extension/.output/chrome-mv3/manifest.json','utf8'));
  const expectedId = Array.from(createHash('sha256').update(Buffer.from(manifest.key,'base64')).digest().subarray(0,16),byte=>String.fromCharCode(97+(byte>>4),97+(byte&15))).join('');
  const setup = await context.newPage(); await setup.goto('chrome://extensions/');
  await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');
  const installed = await setup.evaluate(id=>new Promise(resolve=>chrome.developerPrivate.getExtensionsInfo({includeDisabled:true},items=>resolve(items.some(item=>item.id===id)))),expectedId);
  debug = await context.browser().newBrowserCDPSession();
  if (installed) {
    id=expectedId;
    // A retained profile can keep an older registered background script even when page assets
    // come from the new unpacked build. Arm the replacement listener before reloading.
    const replacement=context.waitForEvent('serviceworker',{predicate:worker=>worker.url().startsWith(`chrome-extension://${id}/`)});
    await setup.evaluate(id=>new Promise((ok,bad)=>chrome.developerPrivate.reload(id,{failQuietly:true},()=>chrome.runtime.lastError?bad(Error(chrome.runtime.lastError.message)):ok())),id);
    worker=await replacement;
  } else {
    ({ id } = await debug.send('Extensions.loadUnpacked', { path: resolve('apps/extension/.output/chrome-mv3') }));
    worker = context.serviceWorkers().find(worker=>worker.url().startsWith(`chrome-extension://${id}/`)) ?? await context.waitForEvent('serviceworker',{predicate:worker=>worker.url().startsWith(`chrome-extension://${id}/`)});
  }
  await setup.close();
  fixture = await context.newPage(); await fixture.goto('http://127.0.0.1:4173/fixture.html');
  let preservedPendingDrafts=0;
  while (true) {
    await openAction(); const prior=await saved();
    if (!prior||prior.state==='sent') break;
    if (++preservedPendingDrafts>8) throw Error('Existing unsent fixture drafts were preserved; no free test tab found.');
    // Browser tab IDs may be reused after restart. Never overwrite or send an older unfinished proof.
    await popup.close(); await fixture.close(); fixture=await context.newPage();
    await fixture.goto('http://127.0.0.1:4173/fixture.html');
  }
  console.log(JSON.stringify({ ready: true, extensionId: id, profileMode: disposable ? 'fresh' : 'saved', extensionLoadedAtStartup: installed, preservedPendingDrafts }));
  for await (const line of createInterface({ input: process.stdin })) {
    if (!line.trim()) continue;
    let action='';
    try {
      const cmd = JSON.parse(line); action=typeof cmd.action==='string'?cmd.action:''; let result;
      if (cmd.action === 'profile-check') result = await worker.evaluate(async()=>{
        const key='chirp:diagnostic-profile-continuity';const previous=(await chrome.storage.local.get(key))[key];
        if (!previous) await chrome.storage.local.set({[key]:true});
        return {retainedMarker:previous===true,storedConnectionPresent:Boolean((await chrome.storage.local.get('chirp:connection'))['chirp:connection'])};
      });
      else if (cmd.action === 'connect') {
        const status = await worker.evaluate(async()=>{
          const connection=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];
          if (!connection) return null;
          const response=await fetch('https://chirp-v2-staging.axel-ece.workers.dev/v1/proof/outputs',{headers:{Authorization:'Bearer '+connection.credential},signal:AbortSignal.timeout(15000),credentials:'omit',redirect:'error',cache:'no-store'});
          await response.text(); return response.status;
        });
        if (status===200) result={started:false,reusedConnection:true};
        else {
          if (status!==null&&status!==401) throw Error('Session check failed; preserve the saved connection and retry the network before signing in again.');
          if (process.env.CHIRP_HEADED!=='1') throw Error('Restart with CHIRP_HEADED=1 for visible sign-in; the saved profile was kept.');
          await popup.getByRole('button', { name: 'connect', exact: true }).click(); result = { started: true };
        }
      }
      else if(cmd.action==='direct-refresh')result=await worker.evaluate(async()=>{
        const connection=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];if(!connection)throw Error('Saved connection missing');
        const base='https://chirp-v2-staging.axel-ece.workers.dev/v1/direct/';
        const get=await fetch(base+'access',{method:'POST',headers:{Authorization:'Bearer '+connection.credential},credentials:'omit',redirect:'error'});if(!get.ok)throw Error('Direct access unavailable');const permit=await get.json();
        const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(permit.accessToken)));const fingerprint=btoa(String.fromCharCode(...digest)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
        const response=await fetch(base+'refresh',{method:'POST',headers:{Authorization:'Bearer '+connection.credential,'Content-Type':'application/json'},body:JSON.stringify({fingerprint}),credentials:'omit',redirect:'error'});
        return {status:response.status,refreshTokenExposed:false};
      });
      else if (cmd.action === 'probe') result = await worker.evaluate(async () => { try { const r = await fetch('https://chirp-v2-staging.axel-ece.workers.dev/health', { signal: AbortSignal.timeout(15000) }); return { status: r.status, body: (await r.text()).slice(0,200) }; } catch(e) { return { error: e.message }; } });
      else if (cmd.action === 'auth-url') {
        if (!authUrl) {
          const state = await worker.evaluate(async () => (await chrome.storage.session.get('chirp:login'))['chirp:login']?.state);
          if (state) { const u = new URL('https://api.notion.com/v1/oauth/authorize'); u.search = new URLSearchParams({ client_id: '430d872b-594c-8180-8c19-0037b199361d', redirect_uri: 'https://chirp-v2-staging.axel-ece.workers.dev/v1/auth/notion/callback', response_type: 'code', owner: 'user', state }).toString(); authUrl = u.href; }
        }
        result = { authorizationUrl: authUrl, pages: context.pages().filter(p => p !== fixture && p !== popup).map(p => ({ host: (() => { try { return new URL(p.url()).hostname; } catch { return ''; } })() })) }; }
      else if (cmd.action === 'auth-inspect') {
        const auth = context.pages().find(p => /notion\.(com|so)/.test(p.url()) && p !== popup);
        if (!auth) throw Error('Native auth window missing');
        result = await auth.evaluate(() => ({ text: document.body.innerText.slice(-4500), inputs: [...document.querySelectorAll('input')].map(e => ({ type: e.type, placeholder: e.placeholder, autocomplete: e.autocomplete, name: e.name })) }));
      }
      else if (cmd.action === 'auth-email') {
        const auth = context.pages().find(p => /notion\.(com|so)/.test(p.url()) && p !== popup);
        if (!auth || cmd.email !== 'umer@bluenestagency.com') throw Error('Unexpected test identity');
        await auth.locator('input[type="email"]').fill(cmd.email);
        await auth.getByRole('button', { name: /^Continue$/i }).click();
        result = { emailSubmitted: true };
      }
      else if (cmd.action === 'auth-code') {
        const auth = context.pages().find(p => /notion\.(com|so)/.test(p.url()) && p !== popup);
        if (!auth || typeof cmd.code !== 'string' || cmd.code.length > 128) throw Error('Invalid login code');
        await auth.locator('input[autocomplete="one-time-code"]').fill(cmd.code);
        await auth.getByRole('button', { name: /Continue|Log in|Verify/i }).click();
        result = { codeSubmitted: true };
      }
      else if (cmd.action === 'callback') {
        const u = new URL(cmd.url); if (u.origin !== `https://${id}.chromiumapp.org` || u.pathname !== '/chirp-auth') throw Error('Wrong callback');
        const auth = context.pages().find(p => /notion\.(com|so)/.test(p.url()) && p !== popup);
        if (!auth) throw Error('Native auth window missing');
        await auth.goto(u.href).catch(() => {}); result = { redirected: true };
      }
      else if (cmd.action === 'capture' || cmd.action === 'send') {
        if (cmd.action === 'send') { const draft = await saved(); if (!draft) throw Error('No saved report'); annotationGuard.assertSend(draft.request.chirpId); }
        if (popup.isClosed()) await openAction();
        await popup.getByRole('button', { name: cmd.action === 'send' ? 'Send / Retry' : 'capture', exact: true }).click(); result = { started: true };
      }
      else if (cmd.action === 'editor-open') {
        if (!popup || popup.isClosed()) await openAction();
        const opened = context.waitForEvent('page', { timeout: 10000 });
        await popup.getByRole('button', { name: 'Open saved editor', exact: true }).click();
        editor = await opened;
        await editor.waitForURL(u => u.pathname === '/editor.html');
        await editor.getByRole('dialog', { name: 'Report a bug' }).waitFor();
        result = { opened: true };
      }
      else if (cmd.action === 'editor-edit') {
        if (!editor || editor.isClosed() || typeof cmd.title !== 'string' || !cmd.title.trim() || cmd.title.length > 200 || typeof cmd.description !== 'string' || cmd.description.length > 2000 || !['Low','Medium','High','Critical'].includes(cmd.priority)) throw Error('Invalid editor command');
        if(cmd.deadline!==undefined&&(typeof cmd.deadline!=='string'||!/^($|\d{4}-\d{2}-\d{2})$/.test(cmd.deadline)))throw Error('Invalid deadline command');
        if(cmd.assigneeId!==undefined&&(typeof cmd.assigneeId!=='string'||!/^($|[a-fA-F0-9-]{36})$/.test(cmd.assigneeId)))throw Error('Invalid assignee command');
        const previous=await saved();const prior=previous?.editor?.fields??previous?.request;
        await editor.getByLabel('Title', { exact: true }).fill(cmd.title);
        await editor.getByLabel('Description', { exact: true }).fill(cmd.description);
        await editor.getByLabel('Priority', { exact: true }).selectOption(cmd.priority);
        if(cmd.deadline!==undefined)await editor.getByLabel('Deadline',{exact:true}).fill(cmd.deadline);
        if(cmd.assigneeId!==undefined)await editor.getByLabel('Assignee',{exact:true}).selectOption(cmd.assigneeId);
        const deadline=cmd.deadline??prior?.deadline,assigneeId=cmd.assigneeId??prior?.assigneeId;
        const expected = { title: cmd.title, description: cmd.description, priority: cmd.priority,...(deadline?{deadline}:{}),...(assigneeId?{assigneeId}:{}) };
        let confirmed = false;
        for (let i=0;i<40;i++) { const value = await saved(); if (JSON.stringify(value?.editor?.fields) === JSON.stringify(expected)) { confirmed = true; break; } await new Promise(ok => setTimeout(ok, 100)); }
        if (!confirmed) throw Error('Fields not confirmed saved');
        result = { saved: true, fields: expected };
      }
      else if (cmd.action === 'editor-annotate') {
        if (!editor || editor.isClosed()) throw Error('Editor missing');
        const draft = await saved(); if (!draft) throw Error('No saved report');
        annotationGuard.begin(draft.request.chirpId);
        const { exerciseAnnotations } = await import('../tests/e2e/annotation-actions.ts');
        const crop = await exerciseAnnotations(editor, async () => (await saved())?.annotations);
        annotationGuard.complete(draft.request.chirpId);
        result = { annotated:true,crop };
      }
      else if(cmd.action==='editor-attach-fixtures'){
        if(!editor||editor.isClosed())throw Error('Editor missing');
        const image=await readFile(join(output,'original-output.png'));
        const stream=Buffer.from('%'+ '0'.repeat(21*1024*1024)+'\n');
        let pdf=Buffer.from('%PDF-1.4\n');const offsets=[0];
        const objects=[Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>'),Buffer.concat([Buffer.from('<< /Length '+stream.length+' >>\nstream\n'),stream,Buffer.from('endstream')])];
        for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf=Buffer.concat([pdf,Buffer.from((i+1)+' 0 obj\n'),objects[i],Buffer.from('\nendobj\n')]);}
        const xref=pdf.length;pdf=Buffer.concat([pdf,Buffer.from('xref\n0 5\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')]);
        const fixtures=[{name:'reference.png',mimeType:'image/png',buffer:image},{name:'notes.txt',mimeType:'text/plain',buffer:Buffer.from('Owned Chirp attachment note.\n')},{name:'large-fixture.pdf',mimeType:'application/pdf',buffer:pdf}];
        for(const file of fixtures)await writeFile(join(output,file.name),file.buffer,{mode:0o600});
        await editor.getByLabel('Choose attachments',{exact:true}).setInputFiles(fixtures);
        let confirmed=false;for(let i=0;i<150;i++){if((await saved())?.attachments?.length===fixtures.length){confirmed=true;break;}await new Promise(ok=>setTimeout(ok,100));}
        if(!confirmed)throw Error('Attachments not confirmed saved');
        result={saved:true,files:fixtures.map(file=>({name:file.name,bytes:file.buffer.length,sha256:createHash('sha256').update(file.buffer).digest('hex')}))};
      }
      else if(cmd.action==='editor-destination'){
        if(!editor||editor.isClosed()||typeof cmd.dataSourceId!=='string'||!/^[a-fA-F0-9-]{36}$/.test(cmd.dataSourceId)||typeof cmd.project!=='string'||!cmd.project.trim()||cmd.project.length>100)throw Error('Invalid destination command');
        const previous=await saved();if(!previous||previous.requestFrozen||previous.state!=='draft')throw Error('Saved report is locked');
        if(previous.request.destination.dataSourceId!==cmd.dataSourceId){
          await editor.getByRole('button',{name:'Change',exact:true}).click();await editor.getByLabel('Database',{exact:true}).selectOption(cmd.dataSourceId);
          await editor.getByRole('button',{name:'Create card',exact:true}).waitFor({state:'visible'});
        }
        if(await editor.getByLabel('Project',{exact:true}).inputValue()!==cmd.project)await editor.getByLabel('Project',{exact:true}).selectOption(cmd.project);
        let confirmed=false;
        for(let i=0;i<600;i++){const next=await saved();if(next?.request.destination.dataSourceId===cmd.dataSourceId&&next.request.destination.project===cmd.project){confirmed=true;break;}await new Promise(ok=>setTimeout(ok,100));}
        if(!confirmed)throw Error('Destination not confirmed saved');result={saved:true,destination:{dataSourceId:cmd.dataSourceId,project:cmd.project}};
      }
      else if(cmd.action==='editor-options') {
        if(!editor||editor.isClosed())throw Error('Editor missing');
        await editor.getByLabel('Assignee',{exact:true}).waitFor({state:'visible'});
        result={people:await editor.getByLabel('Assignee',{exact:true}).locator('option').evaluateAll(options=>options.filter(option=>!option.disabled).map(option=>({id:option.value,name:option.textContent})).filter(option=>option.id))};
      }
      else if (cmd.action === 'editor-inspect') {
        if (!editor || editor.isClosed()) throw Error('Editor missing');
        result = { text: await editor.locator('body').innerText(), title: await editor.getByLabel('Title', { exact: true }).inputValue().catch(() => ''), description: await editor.getByLabel('Description', { exact: true }).inputValue().catch(() => ''), priority: await editor.getByLabel('Priority', { exact: true }).inputValue().catch(() => '') };
      }
      else if (cmd.action === 'editor-close') { await editor.getByRole('button', { name: 'Close editor', exact: true }).click(); await editor.getByRole('heading', { name: 'Screenshot saved' }).waitFor(); result = { closed: true }; }
      else if (cmd.action === 'editor-reopen') { await editor.getByRole('button', { name: 'Reopen editor', exact: true }).click(); await editor.getByRole('dialog').waitFor(); result = { reopened: true }; }
      else if (cmd.action === 'editor-send') {
        const draft = await saved(); if (!draft) throw Error('No saved report');
        annotationGuard.assertSend(draft.request.chirpId);
        await editor.getByRole('button', { name: /^(Create card|Retry)$/, exact: true }).click();
        let state = 'sending';
        for (let i=0;i<260;i++) { const value = await saved(); state = value?.state || ''; if (state === 'sent' || state === 'failed') break; await new Promise(ok => setTimeout(ok, 250)); }
        result = { state };
      }
      else if (cmd.action === 'editor-screenshot') {
        if (!editor || editor.isClosed() || !/^[a-z0-9-]{1,40}$/.test(cmd.label || '')) throw Error('Invalid screenshot command');
        await editor.locator('img').evaluateAll(async images => Promise.all(images.map(image => image.decode())));
        await editor.screenshot({ path: join(output, 'editor-' + cmd.label + '.png'), caret: 'hide' }); result = { saved: true };
      }
      else if (cmd.action === 'dump-image' || cmd.action === 'dump-original') {
        const encoded = await worker.evaluate(async (original) => {
          const db = await new Promise((ok,bad) => {const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});
          try {const row=await new Promise((ok,bad)=>{const r=db.transaction('drafts').objectStore('drafts').get(original.tabId);r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});if(!row)throw Error('No draft');const blob=original.original?row.originalOutput:row.screenshot;if(!blob)throw Error('No protected original');const bytes=new Uint8Array(await blob.arrayBuffer());let chars='';for(let i=0;i<bytes.length;i+=32768)chars+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(chars);}finally{db.close()}
        },{original:cmd.action==='dump-original',tabId:fixtureTabId});
        const bytes = Buffer.from(encoded, 'base64'); await writeFile(join(output, cmd.action==='dump-original'?'original-output.png':'captured.png'), bytes, {mode:0o600}); result = { saved: true, bytes: bytes.length };
      }
      else if (cmd.action === 'status') {
        const session = await worker.evaluate(async () => { const v = (await chrome.storage.local.get('chirp:connection'))['chirp:connection']; return v ? v.session : null; });
        const directProgress=await worker.evaluate(async tabId=>{const db=await new Promise((ok,bad)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});try{if(!db.objectStoreNames.contains('direct'))return null;const draft=await new Promise(ok=>{const r=db.transaction('drafts').objectStore('drafts').get(tabId);r.onsuccess=()=>ok(r.result)});if(!draft)return null;const row=await new Promise(ok=>{const r=db.transaction('direct').objectStore('direct').get(draft.request.chirpId);r.onsuccess=()=>ok(r.result)});return row?{id:row.id,hash:row.hash,retryAt:row.retryAt,files:row.files}:null;}finally{db.close()}},fixtureTabId);
        result = { directProgress,session, draft: await saved(), ui: popup.isClosed() ? 'closed' : await popup.locator('main').innerText(), apiMetrics, errorCount: errors.length, errors: errors.map(e => e.replace(/https?:\/\/[^\s]+/g, u => { try { const p = new URL(u); return p.origin + p.pathname; } catch { return '[URL]'; } })) };
        await writeFile(join(output, 'status.json'), JSON.stringify(result, null, 2), { mode: 0o600 });
      }
      else if (cmd.action === 'screenshot') {
        await fixture.screenshot({ path: join(output, 'owned-fixture.png') });
        if (!popup.isClosed()) await popup.screenshot({ path: join(output, 'proof-screen.png') });
        result = { saved: true };
      }
      else if (cmd.action === 'stop') { await cleanup(); console.log(JSON.stringify({ stopped: true })); process.exit(0); }
      else throw Error('Unknown action');
      console.log(JSON.stringify({ action: cmd.action, result }));
    } catch (error) { await writeFile(join(output,'diagnostic-error.json'),JSON.stringify({action,error:String(error?.stack??error).slice(0,8000)}),{mode:0o600}); console.log(JSON.stringify({ error: 'Live diagnostic command failed; callback/credentials withheld.' })); }
  }
} finally { await cleanup(); }
