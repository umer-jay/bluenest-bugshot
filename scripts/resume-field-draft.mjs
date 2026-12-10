// Resume the exact owned local draft after the field-test driver's close-locator failure.
// Never captures, sends, modifies Notion, seeds auth, or creates a second report ID.
import {chromium,expect} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {requestTiming} from './request-timing.mjs';
const folder=resolve('secrets/chirp-staging/field-retry-2026-12-10');
const original=JSON.parse(await readFile(folder+'/evidence.json','utf8')),mode=original.modes?.[0];
if(!mode?.fieldFailure?.nativeRetrySucceeded||!mode.fieldFailure.connectionRetained||!mode.chirpId)throw Error('Exact field-retry evidence required');
const id='gmknjfdedebmobcefndohefichghmdfj';
const result={originalDriverFailure:original.failure,chirpId:mode.chirpId,errors:[],newCapture:false,newCard:false};
const context=await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'),{channel:'chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--load-extension='+resolve('apps/extension/.output/chrome-mv3')]});
let observer;
try{
 context.on('console',m=>{if(m.type()==='error')result.errors.push('browser-console-error');});context.on('weberror',()=>result.errors.push('browser-page-error'));
 const page=await context.newPage();await page.goto('chrome-extension://'+id+'/settings.html');
 const worker=context.serviceWorkers().find(w=>w.url().startsWith('chrome-extension://'+id+'/'))??await context.waitForEvent('serviceworker');
 async function inspect(){return worker.evaluate(async({tabId,chirpId,hash})=>{
  const c=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];
  const db=await new Promise(ok=>{const q=indexedDB.open('chirp-proof');q.onsuccess=()=>ok(q.result)});
  try{const all=await new Promise(ok=>{const q=db.transaction('drafts').objectStore('drafts').getAll();q.onsuccess=()=>ok(q.result)}),d=all.find(d=>d.tabId===tabId);
   if(c?.session.workspaceId!=='d6caf3b2-2c7d-453e-a7b3-091050cda9ac'||d?.request.chirpId!==chirpId||d?.request.destination.dataSourceId!=='431d8c3b-a715-81fe-8efc-000bcd4e435e'||d.identity.notionUserId!==c.session.notionUserId||d.state!=='draft'||d.requestFrozen)throw Error('Exact owned unsent draft required');
   const digest=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
   if(await digest(d.screenshot)!==hash||await digest(d.originalOutput??d.screenshot)!==hash)throw Error('Saved screenshots changed');
   return {fields:d.editor?.fields,identity:{workspaceId:c.session.workspaceId,notionUserId:c.session.notionUserId},others:all.filter(x=>x.request.chirpId!==chirpId).map(x=>({id:x.request.chirpId,state:x.state,fields:x.editor?.fields??null,destination:x.request.destination})).sort((a,b)=>a.id.localeCompare(b.id))};
  }finally{db.close()}
 },{tabId:mode.tabId,chirpId:mode.chirpId,hash:mode.rawCapture.sha256});}
 const before=await inspect();observer=await requestTiming(context,id);
 await page.goto('chrome-extension://'+id+'/editor.html?tabId='+mode.tabId+'&chirpId='+mode.chirpId);
 await expect(page.getByRole('button',{name:'Create card',exact:true})).toBeEnabled({timeout:30000});
 await expect(page.getByLabel('Title',{exact:true})).toHaveValue(before.fields.title);
 await page.getByRole('button',{name:'Close editor',exact:true}).click();await page.getByRole('heading',{name:'Screenshot saved',exact:true}).waitFor();
 await page.getByRole('button',{name:'Reopen editor',exact:true}).click();await expect(page.getByLabel('Title',{exact:true})).toHaveValue(before.fields.title);
 await page.getByRole('button',{name:'Close editor',exact:true}).click();await page.getByRole('heading',{name:'Screenshot saved',exact:true}).waitFor();
 const after=await inspect();result.sameDraftAndIdentity=JSON.stringify(before.fields)===JSON.stringify(after.fields)&&JSON.stringify(before.identity)===JSON.stringify(after.identity);result.otherReportsUnchanged=JSON.stringify(before.others)===JSON.stringify(after.others);result.otherReportCount=before.others.length;result.closeReopenVerified=true;
 result.transport=observer.result();result.noMediaOrCardRequests=!result.transport.some(x=>x.path.includes('/file_uploads')||x.path==='/v1/pages');
 result.complete=result.sameDraftAndIdentity&&result.otherReportsUnchanged&&result.noMediaOrCardRequests&&!result.errors.length;
 if(!result.complete)process.exitCode=1;
}finally{await observer?.close().catch(()=>undefined);await context.close();await writeFile(folder+'/resume.json',JSON.stringify(result,null,2),{mode:0o600});console.log(JSON.stringify({complete:result.complete,closeReopen:result.closeReopenVerified,otherReportsUnchanged:result.otherReportsUnchanged,noMediaOrCard:result.noMediaOrCardRequests,errors:result.errors.length}));}
