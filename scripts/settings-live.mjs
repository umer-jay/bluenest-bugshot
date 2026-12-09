// Real retained-profile Settings check. Mutates only named owned staging databases under the
// established staging parent. No login seeding, new permission or production database changes.
import {chromium} from '@playwright/test';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const output=resolve('secrets/chirp-staging/settings-live'),id='gmknjfdedebmobcefndohefichghmdfj';
const parentId='430d8c3b-a715-818f-8aaa-c45e0e74145d',existingId='431d8c3b-a715-81fe-8efc-000bcd4e435e';
await mkdir(output,{recursive:true,mode:0o700});
let context,worker,page;const metrics=[],errors=[],result={date:'2026-12-09',realProvider:true,ownedStagingOnly:true,metrics,errors};
async function launch(){
 context=await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'),{channel:'chromium',headless:process.env.CHIRP_HEADED!=='1',viewport:{width:1100,height:1000},ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging','--disable-quic','--disable-http2','--host-resolver-rules=MAP chirp-v2-staging.axel-ece.workers.dev 104.21.90.161']});
 context.on('console',m=>{if(m.type()==='error')errors.push(m.text().replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,250));});context.on('weberror',e=>errors.push(e.error().message.replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,250)));
 const starts=new WeakMap();context.on('request',r=>starts.set(r,Date.now()));context.on('response',r=>{const u=new URL(r.url());if(['api.notion.com','chirp-v2-staging.axel-ece.workers.dev'].includes(u.hostname))metrics.push({host:u.hostname,path:u.pathname,method:r.request().method(),status:r.status(),wallMs:Date.now()-(starts.get(r.request())??Date.now())});});
 const setup=await context.newPage();await setup.goto('chrome://extensions/');const changed=context.waitForEvent('serviceworker',{predicate:w=>w.url().startsWith('chrome-extension://'+id+'/')});await setup.evaluate(id=>new Promise((ok,bad)=>chrome.developerPrivate.reload(id,{failQuietly:true},()=>chrome.runtime.lastError?bad(Error('Extension reload failed')):ok())),id);worker=await changed;await setup.close();
 page=await context.newPage();await page.goto('chrome-extension://'+id+'/settings.html');await page.getByRole('heading',{name:'Settings',exact:true}).waitFor();
 const start=Date.now();while(Date.now()-start<15000){const v=await page.evaluate(()=>chrome.runtime.sendMessage({type:'SETTINGS_STATUS'}));if(v.ok&&v.view.session)return v.view;await page.waitForTimeout(250);}throw Error('Saved staging login unavailable; no reset or fresh consent requested.');
}
async function savedReports(){return worker.evaluate(async()=>{if(!(await indexedDB.databases()).some(d=>d.name==='chirp-proof'))return [];const db=await new Promise((ok,bad)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});try{return await new Promise(ok=>{const r=db.transaction('drafts').objectStore('drafts').getAll();r.onsuccess=()=>ok(r.result.map(d=>({id:d.request.chirpId,destination:d.request.destination,state:d.state,delivery:d.delivery??'relay'})).sort((a,b)=>a.id.localeCompare(b.id)))});}finally{db.close()}});}
async function quiet(){await page.getByRole('status').filter({hasText:'Working…'}).waitFor({state:'hidden',timeout:60000});}
async function loadDatabase(source){for(let i=0;i<12;i++){await page.getByRole('button',{name:'Load databases',exact:true}).click();await quiet();if(await page.getByLabel('Database',{exact:true}).locator(`option[value="${source}"]`).count())return;await page.waitForTimeout(1000);}throw Error('Owned database not listed yet; existing drafts preserved.');}
try{
 const initial=await launch();result.loginReused=true;result.initialSelection=initial.selected;result.originalReports=await savedReports();
 // Seed the deliberately incomplete fixture through the same real person's access in trusted SW
 // memory. This is fixture setup, not a claim that the product creation UI uses an incomplete schema.
 let fixture;try{fixture=JSON.parse(await readFile(join(output,'repair-fixture.json'),'utf8'));}catch{}
 if(!fixture){
  await writeFile(join(output,'repair-fixture.json'),JSON.stringify({state:'creating'}),{mode:0o600});
  fixture=await worker.evaluate(async parentId=>{const c=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];const auth=await fetch('https://chirp-v2-staging.axel-ece.workers.dev/v1/direct/access',{method:'POST',headers:{Authorization:'Bearer '+c.credential},credentials:'omit',redirect:'error'});if(!auth.ok)throw Error('Fixture authorization unavailable');const p=await auth.json();const r=await fetch('https://api.notion.com/v1/databases',{method:'POST',headers:{Authorization:'Bearer '+p.accessToken,'Notion-Version':'2026-12-01','Content-Type':'application/json'},body:JSON.stringify({parent:{type:'page_id',page_id:parentId},title:[{type:'text',text:{content:'[TEST] Chirp Settings repair fixture'}}],is_inline:true,initial_data_source:{properties:{Name:{title:{}}}}}),credentials:'omit',redirect:'error'});if(!r.ok)throw Error('Owned repair fixture creation failed (HTTP '+r.status+')');const v=await r.json();if(v.data_sources?.length!==1)throw Error('Repair fixture data source unavailable; check the known created database before retrying');return {state:'ready',databaseId:v.id,dataSourceId:v.data_sources[0].id};},parentId);
  await writeFile(join(output,'repair-fixture.json'),JSON.stringify(fixture),{mode:0o600});
 }
 if(fixture.state!=='ready')throw Error('An earlier fixture creation is uncertain; inspect it before repeating.');result.repairFixture=fixture;
 await loadDatabase(existingId);await page.getByLabel('Database',{exact:true}).selectOption(existingId);await page.getByRole('button',{name:'Check database',exact:true}).click();await quiet();await page.getByLabel('Project',{exact:true}).selectOption('Destination B');await page.getByRole('button',{name:'Use this database',exact:true}).click();await quiet();result.existingConnected=await page.evaluate(()=>chrome.runtime.sendMessage({type:'SETTINGS_STATUS'}));
 if(result.existingConnected.view.selected.dataSourceId!==existingId)throw Error('Existing selection mismatch');
 let main;try{main=JSON.parse(await readFile(join(output,'created-main.json'),'utf8'));}catch{}
 if(!main){
  await page.getByRole('button',{name:'Create new',exact:true}).click();await page.getByRole('button',{name:'Load pages',exact:true}).click();await quiet();await page.getByLabel('Parent page',{exact:true}).selectOption(parentId);await page.getByLabel('Database name',{exact:true}).fill('[TEST] Chirp Settings created database');await page.getByLabel('Initial project',{exact:true}).fill('Setup QA');await page.getByRole('button',{name:'Create database',exact:true}).click();await quiet();
  const state=await page.evaluate(()=>chrome.runtime.sendMessage({type:'SETTINGS_STATUS'}));if(!state.ok||state.view.creation?.state!=='ready'||state.view.selected?.dataSourceId!==state.view.creation.dataSourceId)throw Error('Product database creation/selection not confirmed');main=state.view;await writeFile(join(output,'created-main.json'),JSON.stringify(main),{mode:0o600});
 }
 result.createdAndSelected=main;try{await readFile(join(output,'created.png'));}catch{await page.screenshot({path:join(output,'created.png'),fullPage:true});}
 await page.getByRole('button',{name:'Connect existing',exact:true}).click();await loadDatabase(fixture.dataSourceId);await page.getByLabel('Database',{exact:true}).selectOption(fixture.dataSourceId);await page.getByRole('button',{name:'Check database',exact:true}).click();await quiet();
 result.beforeRepair=await page.evaluate(dataSourceId=>chrome.runtime.sendMessage({type:'SETTINGS_INSPECT',dataSourceId}),fixture.dataSourceId);
 await page.screenshot({path:join(output,'missing-columns.png'),fullPage:true});
 await page.getByLabel('Initial project for the missing Project column',{exact:true}).fill('Setup QA');await page.getByRole('button',{name:'Add the missing columns',exact:true}).click();await quiet();
 result.afterRepair=await page.evaluate(dataSourceId=>chrome.runtime.sendMessage({type:'SETTINGS_INSPECT',dataSourceId}),fixture.dataSourceId);
 result.repairPermissionStatus=metrics.filter(m=>m.path==='/v1/data_sources/'+fixture.dataSourceId&&m.method==='PATCH').at(-1)?.status;
 result.repairVerified=result.afterRepair.review?.compatible===true&&result.afterRepair.review?.missing.length===0;
 if(result.repairVerified){await page.getByLabel('Project',{exact:true}).selectOption('Setup QA');await page.getByRole('button',{name:'Use this database',exact:true}).click();await quiet();}
 result.repairMessage=await page.getByRole('status').innerText();await page.screenshot({path:join(output,result.repairVerified?'repaired.png':'repair-blocked.png'),fullPage:true});
 result.beforeRestart=await page.evaluate(()=>chrome.runtime.sendMessage({type:'SETTINGS_STATUS'}));result.reportsUnchanged=JSON.stringify(await savedReports())===JSON.stringify(result.originalReports);if(!result.reportsUnchanged)throw Error('Settings changed a saved report');
 await context.close();context=undefined;const restarted=await launch();result.afterRestart=restarted;result.preferenceSurvivesRestart=JSON.stringify(restarted.selected)===JSON.stringify(result.beforeRestart.view.selected);if(!result.preferenceSurvivesRestart)throw Error('Saved choice changed after restart');
 result.complete=result.repairVerified&&result.preferenceSurvivesRestart;
}catch(e){result.complete=false;result.failure=e.message?.replace(/https?:\/\/[^\s]+/g,'[URL]');process.exitCode=1;
}finally{await context?.close();await writeFile(join(output,'evidence.json'),JSON.stringify(result,null,2),{mode:0o600});console.log(JSON.stringify({complete:result.complete,failure:result.failure,loginReused:result.loginReused,repairVerified:result.repairVerified,repairPermissionStatus:result.repairPermissionStatus,preferenceSurvivesRestart:result.preferenceSurvivesRestart,reportsUnchanged:result.reportsUnchanged,errors:errors.length,output}));}
