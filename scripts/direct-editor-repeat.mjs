// Native reload/repeat guard for the already-sent owned staging report; never seeds credentials.
import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const status=JSON.parse(await readFile('secrets/chirp-staging/live-editor/status.json','utf8'));
const target=status.draft.request.chirpId,id='gmknjfdedebmobcefndohefichghmdfj';
let context;const errors=[];const requests=[];
try{
 context=await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'),{channel:'chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging','--disable-quic','--disable-http2','--host-resolver-rules=MAP chirp-v2-staging.axel-ece.workers.dev 104.21.90.161']});
 context.on('console',m=>{if(m.type()==='error')errors.push(m.text().replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,250));});context.on('weberror',e=>errors.push(e.error().message.replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,250)));
 context.on('request',r=>{const u=new URL(r.url());if(u.hostname==='api.notion.com')requests.push({method:r.method(),path:u.pathname});});
 const setup=await context.newPage();await setup.goto('chrome://extensions/');const changed=context.waitForEvent('serviceworker',{predicate:w=>w.url().startsWith('chrome-extension://'+id+'/')});await setup.evaluate(id=>new Promise((ok,bad)=>chrome.developerPrivate.reload(id,{failQuietly:true},()=>chrome.runtime.lastError?bad(Error('Reload failed')):ok())),id);const worker=await changed;
 const row=await worker.evaluate(async target=>{const db=await new Promise((ok,bad)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});try{const rows=await new Promise(ok=>{const r=db.transaction('drafts').objectStore('drafts').getAll();r.onsuccess=()=>ok(r.result)});const row=rows.find(r=>r.request.chirpId===target);if(!row||row.state!=='sent'||row.delivery!=='direct')throw Error('Sent direct draft unavailable');return {tabId:row.tabId,chirpId:row.request.chirpId,revision:row.editor.revision,pageUrl:row.pageUrl};}finally{db.close()}},target);
 const page=await context.newPage();await page.goto('chrome-extension://'+id+'/editor.html?tabId='+row.tabId+'&chirpId='+row.chirpId);await page.waitForLoadState('networkidle');
 const before=requests.length;const reply=await page.evaluate(async row=>chrome.runtime.sendMessage({type:'EDITOR_SEND',tabId:row.tabId,chirpId:row.chirpId,revision:row.revision}),row);
 if(!reply.ok||reply.view.state!=='sent'||reply.view.pageUrl!==row.pageUrl)throw Error('Repeat receipt mismatch');
 const result={reloaded:true,reusedStoredLogin:true,chirpId:row.chirpId,pageUrl:row.pageUrl,repeatProviderRequests:requests.slice(before),errors};
 await writeFile('secrets/chirp-staging/direct-editor/repeat.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 if(result.repeatProviderRequests.length||errors.length)throw Error('Repeat added provider traffic or errors');
}finally{await context?.close();}
