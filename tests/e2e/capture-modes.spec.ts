import { bugsProperties } from '../../packages/shared/src/setup';
import {test,expect,chromium,type BrowserContext,type Page,type Frame,type Worker,type CDPSession} from '@playwright/test';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createServer} from 'node:http';
import {PNG} from 'pngjs';
import {inputDiagnostics} from './input-diagnostics';
import {nativeDiagnostics} from './native-diagnostics';
import {saveRegionMismatch} from './region-diagnostics';
const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',workspaceName:'Synthetic workspace',personName:'Synthetic person'};
const destination={dataSourceId:'11111111-1111-4111-8111-111111111111',project:'Test'};
const html=(height:number,gutter=false)=>`<!doctype html><style>html,body{margin:0;padding:0}html{scrollbar-gutter:${gutter?'stable':'auto'}}${gutter?'::-webkit-scrollbar{width:15px}':''}body{height:${height}px;background:repeating-linear-gradient(0deg,#ff0000 0px,#ff0000 100px,#00ff00 100px,#00ff00 200px,#0000ff 200px,#0000ff 300px)}#marker{position:absolute;left:100px;top:120px;width:160px;height:90px;background:#f0f}#bottom{position:absolute;left:30px;top:${height-40}px;width:200px;height:40px;background:#123456}</style><div id="marker"></div><div id="bottom"></div>`;
async function setup(dpr:number,zoom:number,height=2200,gutter=false){
 const profile=await mkdtemp(join(tmpdir(),'chirp-modes-')),server=createServer((_req,res)=>res.writeHead(200,{'Content-Type':'text/html'}).end(html(height,gutter)));await new Promise<void>(ok=>server.listen(0,'127.0.0.1',ok));const port=(server.address() as any).port;
 const context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,viewport:null,ignoreDefaultArgs:['--disable-extensions',...(gutter?['--hide-scrollbars']:[])],args:['--enable-unsafe-extension-debugging','--window-size=800,600','--force-device-scale-factor='+dpr]});
 const diagnostics=nativeDiagnostics(context,test.info());await diagnostics.ready;
 const stages:string[]=[];const mark=(stage:string)=>{stages.push(stage);diagnostics.mark(stage);};
 await context.route('https://chirp-v2-staging.axel-ece.workers.dev/**',async route=>{const path=new URL(route.request().url()).pathname;const body=path==='/v1/site-mappings'?{workspaceId:identity.workspaceId,mappings:[]}:path==='/v1/proof/outputs'?{...destination,outputVersion:2,directSendVersion:1}:null;if(!body)throw Error('Unexpected backend request '+path);await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body),headers:{'Access-Control-Allow-Origin':'*'}});});
 await context.route('https://api.notion.com/**',()=>{throw Error('Capture-only test must not call Notion');});
 const page=await context.newPage();await page.goto('chrome://extensions/');await page.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');await page.close();const debug=await context.browser()!.newBrowserCDPSession();const {id}=await debug.send('Extensions.loadUnpacked',{path:resolve('apps/extension/.output/chrome-mv3')});const own=await context.newPage();await own.goto('chrome-extension://'+id+'/settings.html');const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');await worker.evaluate(async identity=>{await (globalThis as any).chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});await (globalThis as any).chrome.storage.session.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});await (globalThis as any).chrome.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:identity}});},identity);await own.close();
 const fixture=await context.newPage();await fixture.goto('http://127.0.0.1:'+port+'/');await fixture.bringToFront();const tabId=await worker.evaluate(async()=> (await (globalThis as any).chrome.tabs.query({active:true,currentWindow:true}))[0].id);await worker.evaluate(async({tabId,zoom})=>{await (globalThis as any).chrome.tabs.setZoom(tabId,zoom);},{tabId,zoom});await fixture.waitForTimeout(150);
 async function trigger(){mark('toolbar-trigger');await fixture.bringToFront();const targets=await debug.send('Target.getTargets',{filter:[{type:'tab'},{exclude:true}]}),target=targets.targetInfos.find(t=>t.type==='tab'&&t.url===fixture.url());if(!target)throw Error('Missing native target');await debug.send('Extensions.triggerAction',{id,targetId:target.targetId});mark('toolbar-trigger-returned');}
 async function open(expectedHeading='Capture a screenshot'){mark('waiting-frame:'+expectedHeading);await trigger();await expect.poll(()=>fixture.frames().some(f=>f.url().startsWith('chrome-extension://'+id+'/inpage.html?'))).toBe(true);const frame=fixture.frames().find(f=>f.url().startsWith('chrome-extension://'+id+'/inpage.html?'))!;mark('frame-found:'+expectedHeading);await frame.getByRole('heading',{name:expectedHeading,exact:true}).waitFor();mark('heading-ready:'+expectedHeading);await expect.poll(()=>context.pages().some(page=>page.url()==='chrome-extension://'+id+'/launch.html')).toBe(false);mark('launch-popup-closed');await fixture.bringToFront();mark('source-front-ready');return frame;}
 async function saved(reader:Worker=worker){return reader.evaluate(async tabId=>{const db=await new Promise<IDBDatabase>((ok,bad)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)});try{if(!db.objectStoreNames.contains('drafts'))return null;const v:any=await new Promise(ok=>{const r=db.transaction('drafts').objectStore('drafts').get(tabId);r.onsuccess=()=>ok(r.result)});if(!v)return null;const b=new Uint8Array(await v.screenshot.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return {png:btoa(s),request:v.request,requiresDestination:v.requiresDestination};}finally{db.close()}},tabId);}
 async function cleanup(){await diagnostics.finish();await context.close();mark('browser-closed');await diagnostics.save();await new Promise<void>(ok=>server.close(()=>ok()));mark('server-closed');await diagnostics.save();await rm(profile,{recursive:true,force:true});}
 return {context,fixture,worker,debug,id,tabId,open,trigger,saved,cleanup,mark,stages};
}
// Full-page button input must retain native pointer delivery; the control below detects clicks
// that silently return while another element covers the target.
async function clickFullPage(frame:Frame,timeout=5000){
 await frame.getByRole('button',{name:'Full page',exact:true}).click({timeout});
}
// Independent CDP surface before any overlay. No clip: Playwright's viewport clipping uses
// rounded CSS dimensions under browser zoom and can omit device pixels. No rescale/tolerance.
async function independentViewport(page:Page){
 const control=await page.context().newCDPSession(page);
 try{const {data}=await control.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});return PNG.sync.read(Buffer.from(data,'base64'));}
 finally{await control.detach();}
}
// captureVisibleTab immediately after Cancel can return the previous composited picker frame
// even after its host has detached. Preserve that raw failure; take the oracle before any overlay.
for(const {dpr,zoom,gutter} of [{dpr:1,zoom:1,gutter:false},{dpr:2,zoom:1.25,gutter:false},{dpr:1,zoom:1,gutter:true},{dpr:2,zoom:1.25,gutter:true}])test(`region preserves exact viewport pixels at DPR${dpr} and zoom${zoom}${gutter?' with a stable scrollbar gutter':''}`,async()=>{
 const s=await setup(dpr,zoom,2200,gutter);try{await expect(s.fixture.locator('[data-chirp-host]')).toHaveCount(0);const before=await independentViewport(s.fixture);if(dpr===2&&zoom===1.25&&!gutter)await writeFile(test.info().outputPath('independent-source.png'),PNG.sync.write(before));const frame=await s.open();await frame.getByRole('button',{name:'Select region',exact:true}).click();const area=await frame.getByLabel('Select screenshot region',{exact:true}).boundingBox();if(!area)throw Error('Region surface missing');if(gutter){const source=await s.fixture.evaluate(()=>({width:innerWidth,client:document.documentElement.clientWidth}));expect(source.client).toBeLessThan(source.width);expect(area.width).toBe(source.width);}await s.fixture.mouse.move(area.x+area.width*.25,area.y+area.height*.2);await s.fixture.mouse.down();await s.fixture.mouse.move(area.x+area.width*.75,area.y+area.height*.7,{steps:4});await expect.poll(async()=> (await frame.locator('.capture-selection').boundingBox())?.width??0).toBeGreaterThan(2);await s.fixture.mouse.up();await frame.getByRole('heading',{name:'Where should this report go?',exact:true}).waitFor();const saved=await s.saved();if(!saved)throw Error('No capture saved');const actual=PNG.sync.read(Buffer.from(saved.png,'base64')),x=Math.floor(before.width*.25),y=Math.floor(before.height*.2),width=Math.ceil(before.width*.75)-x,height=Math.ceil(before.height*.7)-y;await saveRegionMismatch(before,actual,{x,y,width,height},test.info().outputPath('region-comparison'));expect([actual.width,actual.height]).toEqual([width,height]);for(let row=0;row<height;row++)expect(actual.data.subarray(row*width*4,(row+1)*width*4).equals(before.data.subarray(((row+y)*before.width+x)*4,((row+y)*before.width+x+width)*4))).toBe(true);expect(saved.requiresDestination).toBe(true);await frame.getByRole('button',{name:'Close Chirp',exact:true}).click();await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached',timeout:5000});}finally{await s.cleanup();}
});
test('full-page stitching exactly matches independent full-document pixels and restores scroll/styles',async()=>{
 const s=await setup(1,1,2200);try{await s.fixture.evaluate(()=>{document.documentElement.style.setProperty('scroll-behavior','smooth');document.documentElement.style.setProperty('overflow-anchor','auto');window.scrollTo({top:137,behavior:'instant'});});const original=await s.fixture.evaluate(()=>({x:scrollX,y:scrollY,style:document.documentElement.getAttribute('style')}));const reference=PNG.sync.read(await s.fixture.screenshot({fullPage:true}));const frame=await s.open();await clickFullPage(frame);await frame.getByRole('heading',{name:'Where should this report go?',exact:true}).waitFor({timeout:30000});const saved=await s.saved();if(!saved)throw Error('No full-page capture');const actual=PNG.sync.read(Buffer.from(saved.png,'base64'));expect([actual.width,actual.height]).toEqual([reference.width,reference.height]);expect(actual.data.equals(reference.data)).toBe(true);const restored=await s.fixture.evaluate(()=>({x:scrollX,y:scrollY,style:document.documentElement.getAttribute('style')}));expect(restored).toEqual(original);}finally{await s.cleanup();}
});
// Independent Chrome full-document screenshot includes each fixed/sticky fixture once.
async function movingElements(page:Page){
 await page.evaluate(()=>{
  const fixed=document.createElement('div');fixed.id='fixed-once';fixed.setAttribute('style','position: fixed; top: 0px; left: 0px; width: 300px; height: 25px; background: rgb(15, 220, 220); z-index: 20;');
  fixed.innerHTML='<div style="visibility:visible!important;width:100%;height:100%;background:inherit"></div>';document.body.append(fixed);
  const section=document.createElement('section');section.style.cssText='position:absolute;top:700px;left:400px;width:200px;height:1300px';
  section.innerHTML='<div id="sticky-once" style="position:sticky;top:0px;height:32px;background:#aabbcc"></div>';document.body.append(section);
  const local=document.createElement('div');local.style.cssText='position:absolute;top:1500px;left:20px;transform:translateZ(0);width:100px;height:80px';
  local.innerHTML='<div style="position:fixed;top:0;left:0;width:100px;height:80px;background:#eedd22"></div>';document.body.append(local);
 });
}
async function movingStyles(page:Page){return page.locator('#fixed-once,#sticky-once').evaluateAll(es=>es.map(e=>({id:e.id,style:e.getAttribute('style')})));}
test('full-page capture includes fixed and sticky content once and restores exact inline styles',async()=>{
 const s=await setup(1,1,2200);
 try{
  await movingElements(s.fixture);await s.fixture.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  const styles=await movingStyles(s.fixture),reference=PNG.sync.read(await s.fixture.screenshot({fullPage:true}));
  await s.fixture.evaluate(()=>window.scrollTo({top:137,behavior:'instant'}));
  const frame=await s.open();await clickFullPage(frame);
  await frame.getByRole('heading',{name:'Where should this report go?',exact:true}).waitFor();
  const saved=await s.saved();if(!saved)throw Error('Full-page capture missing');
  const actual=PNG.sync.read(Buffer.from(saved.png,'base64'));
  expect([actual.width,actual.height]).toEqual([reference.width,reference.height]);expect(actual.data.equals(reference.data)).toBe(true);
  expect(await movingStyles(s.fixture)).toEqual(styles);expect(await s.fixture.evaluate(()=>scrollY)).toBe(137);
 }finally{await s.cleanup();}
});
test('canceling an active full-page capture restores the page and saves no partial draft',async()=>{
 const s=await setup(1,1,10000);try{await movingElements(s.fixture);const styles=await movingStyles(s.fixture);await s.fixture.evaluate(()=>window.scrollTo({top:137,behavior:'instant'}));const before=await s.fixture.evaluate(()=>({y:scrollY,style:document.documentElement.getAttribute('style')}));const frame=await s.open();await clickFullPage(frame);await expect.poll(()=>s.fixture.evaluate(()=>scrollY)).toBeGreaterThan(500);await s.fixture.keyboard.press('Escape');await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached'});await expect.poll(()=>s.fixture.evaluate(()=>scrollY)).toBe(before.y);await expect.poll(async()=>await s.saved()).toBeNull();expect(await s.fixture.evaluate(()=>document.documentElement.getAttribute('style'))).toBe(before.style);expect(await movingStyles(s.fixture)).toEqual(styles);}finally{await s.cleanup();}
});

test('cancel preserves site style mutations made between full-page tiles',async()=>{
 const s=await setup(1,1,10000);
 let input:Awaited<ReturnType<typeof inputDiagnostics>>|undefined;let completed=false;
 try{
  await movingElements(s.fixture);const frame=await s.open();
  const target=frame.getByRole('button',{name:'Full page',exact:true});
  input=await inputDiagnostics(s.context,s.fixture,frame,target,test.info(),'native-full-page');await input.snapshot('before-full-page');
  s.mark('full-page-click-start');await clickFullPage(frame);s.mark('full-page-click-returned');
  try{await expect.poll(()=>s.fixture.evaluate(()=>scrollY)).toBeGreaterThan(500);}catch(error){await input.snapshot('scroll-timeout');throw error;}
  s.mark('full-page-scroll-observed');
  await s.fixture.locator('#fixed-once').evaluate(e=>{const s=(e as HTMLElement).style;s.setProperty('background-color','rgb(1, 2, 3)');s.setProperty('opacity','0.5');});
  await expect.poll(()=>s.fixture.evaluate(()=>scrollY)).toBeGreaterThan(1500);
  await s.fixture.keyboard.press('Escape');await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached'});
  expect(await s.fixture.locator('#fixed-once').evaluate(e=>({opacity:(e as HTMLElement).style.opacity,background:(e as HTMLElement).style.backgroundColor,position:(e as HTMLElement).style.position}))).toEqual({opacity:'0.5',background:'rgb(1, 2, 3)',position:'fixed'});
  expect(await s.saved()).toBeNull();completed=true;
 }finally{try{await input?.save(!completed);}finally{await s.cleanup();}}
});

test('oversized pages fail visibly and immediately restore scroll and original attributes',async()=>{
 const s=await setup(1,1,20000);try{await s.fixture.evaluate(()=>window.scrollTo({top:137,behavior:'instant'}));const before=await s.fixture.evaluate(()=>({y:scrollY,style:document.documentElement.getAttribute('style')}));const frame=await s.open();await clickFullPage(frame);await expect(frame.getByRole('alert')).toContainText('too many captures');expect(await s.saved()).toBeNull();expect(await s.fixture.evaluate(()=>({y:scrollY,style:document.documentElement.getAttribute('style')}))).toEqual(before);}finally{await s.cleanup();}
});
test('source watchdog restores the page after native service-worker termination without a partial draft',async()=>{
 const s=await setup(1,1,10000);let control:CDPSession|undefined;
 try{
  const inspector=await s.context.newPage();await inspector.goto('chrome-extension://'+s.id+'/popup.html');
  control=await s.context.newCDPSession(inspector);
  const versions=new Map<string,{versionId:string;runningStatus:string;status:string}>();
  control.on('ServiceWorker.workerVersionUpdated',data=>{for(const v of data.versions)if(v.scriptURL.startsWith('chrome-extension://'+s.id+'/'))versions.set(v.versionId,v);});
  await control.send('ServiceWorker.enable');
  await expect.poll(()=>[...versions.values()].some(v=>v.runningStatus==='running'&&v.status==='activated')).toBe(true);
  await movingElements(s.fixture);const styles=await movingStyles(s.fixture);
  await s.fixture.evaluate(()=>window.scrollTo({top:137,behavior:'instant'}));
  const frame=await s.open();
  await clickFullPage(frame);
  await expect.poll(()=>s.fixture.evaluate(()=>scrollY)).toBeGreaterThan(500);
  const current=[...versions.values()].find(v=>v.runningStatus==='running'&&v.status==='activated');
  if(!current)throw Error('Missing running extension worker');
  await control.send('ServiceWorker.stopWorker',{versionId:current.versionId});
  await expect.poll(()=>versions.get(current.versionId)?.runningStatus).toBe('stopped');
  await expect.poll(()=>s.fixture.evaluate(()=>({y:scrollY,style:document.documentElement.getAttribute('style'),display:document.querySelector<HTMLElement>('[data-chirp-host]')?.style.display})),{timeout:10000}).toEqual({y:137,style:null,display:'block'});
  expect(await movingStyles(s.fixture)).toEqual(styles);
  const own=await s.context.newPage();await own.goto('chrome-extension://'+s.id+'/settings.html');
  const next=s.context.serviceWorkers().find(w=>w.url().startsWith('chrome-extension://'+s.id+'/'))??await s.context.waitForEvent('serviceworker');
  const count=await next.evaluate(async tabId=>{const db=await new Promise<IDBDatabase>(ok=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result)});try{if(!db.objectStoreNames.contains('drafts'))return 0;return await new Promise<number>(ok=>{const r=db.transaction('drafts').objectStore('drafts').count(tabId);r.onsuccess=()=>ok(r.result)});}finally{db.close()}},s.tabId);
  expect(count).toBe(0);
 }finally{await control?.detach().catch(()=>undefined);await s.cleanup();}
});

test('pending destination draft keeps its original source and warns after same-tab navigation',async()=>{
 const s=await setup(1,1,1200);
 let input:Awaited<ReturnType<typeof inputDiagnostics>>|undefined;let completed=false;
 try{
  const frame=await s.open();await frame.getByRole('button',{name:'Visible area',exact:true}).click();
  await frame.getByRole('heading',{name:'Where should this report go?',exact:true}).waitFor();
  await expect(frame.locator('aside.saved-status')).toHaveCount(0);
  const before=await s.saved();if(!before)throw Error('Saved draft missing');expect(before.requiresDestination).toBe(true);
  const next=new URL('/another-page?synthetic-private=value#fragment',s.fixture.url()).href;
  s.mark('navigation-away-start');await s.fixture.goto(next);s.mark('navigation-away-ready');const reopened=await s.open('Where should this report go?');
  s.mark('reopened-draft-read-start');const after=await s.saved();expect(after).toEqual(before);s.mark('reopened-draft-retained');
  await expect(reopened.getByText('This saved screenshot is from '+before.request.page.url+'. Its original page and destination are kept.',{exact:true})).toBeVisible();
  s.mark('source-warning-visible');await s.fixture.screenshot({path:test.info().outputPath('pending-draft-navigation.png')});s.mark('warning-screenshot-saved');
  await s.context.exposeBinding('__pendingCloseClick',()=>{s.mark('close-reopened-dom-click');});
  await reopened.getByRole('button',{name:'Close Chirp',exact:true}).evaluate(button=>{
   button.addEventListener('click',()=>{void (globalThis as any).__pendingCloseClick().catch(()=>undefined);},{once:true,capture:true});
  });
  input=await inputDiagnostics(s.context,s.fixture,reopened,reopened.getByRole('button',{name:'Close Chirp',exact:true}),test.info());
  await input.snapshot('before-close');
  s.mark('close-reopened-start');await reopened.getByRole('button',{name:'Close Chirp',exact:true}).click();s.mark('close-reopened-click-returned');
  const sessionPresent=await s.worker.evaluate(async tabId=>{const key='chirp:inpage:'+tabId;return Boolean((await (globalThis as any).chrome.storage.session.get(key))[key]);},s.tabId);
  s.mark(sessionPresent?'close-page-session-present':'close-page-session-removed');
  try{await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached',timeout:5000});}
  catch(error){
   const stillPresent=await s.worker.evaluate(async tabId=>{const key='chirp:inpage:'+tabId;return Boolean((await (globalThis as any).chrome.storage.session.get(key))[key]);},s.tabId);
   s.mark(stillPresent?'close-timeout-session-present':'close-timeout-session-removed');await input.snapshot('close-timeout').catch(()=>s.mark('input-snapshot-unavailable'));throw error;
  }
  s.mark('reopened-host-detached');
  s.mark('closed-draft-read-start');expect(await s.saved()).toEqual(before);s.mark('closed-draft-retained');
  s.mark('navigation-original-start');await s.fixture.goto(before.request.page.url);s.mark('navigation-original-ready');const originalPage=await s.open('Where should this report go?');
  await expect(originalPage.locator('aside.saved-status')).toHaveCount(0);expect(await s.saved()).toEqual(before);s.mark('original-source-restored');completed=true;
 }finally{try{await input?.save(!completed);}finally{await s.cleanup();}}
});

test('dismissed pending draft is hidden and cannot be overwritten by another person or workspace',async()=>{
 const s=await setup(1,1,1200);
 try{
  const frame=await s.open();await frame.getByRole('button',{name:'Visible area',exact:true}).click();
  await frame.getByRole('heading',{name:'Where should this report go?',exact:true}).waitFor();
  const original=await s.saved();if(!original)throw Error('Saved draft missing');
  await frame.getByRole('button',{name:'Close Chirp',exact:true}).click();await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached'});
  for(const changed of [{...identity,notionUserId:'77777777-7777-4777-8777-777777777777'},{...identity,workspaceId:'88888888-8888-4888-8888-888888888888'}]){
   // Synthetic fixture identity only; the retained real staging profile is never opened.
   await s.worker.evaluate(async session=>{await (globalThis as any).chrome.storage.local.set({'chirp:connection':{credential:'b'.repeat(43),session}});},changed);
   await s.trigger();
   const popupUrl='chrome-extension://'+s.id+'/launch.html';
   await expect.poll(()=>s.context.pages().some(p=>p.url()===popupUrl)).toBe(true);
   const blocked=s.context.pages().find(p=>p.url()===popupUrl)!;
   await expect(blocked.locator('#status')).toContainText('your saved reports are kept');
   await expect(blocked.locator('#settings')).toBeVisible();
   await expect.poll(()=>blocked.evaluate(()=>innerWidth)).toBeGreaterThanOrEqual(300);
   expect(await blocked.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}))).toMatchObject({width:320,scroll:320});
   const action=blocked.locator('#settings');await action.focus();await expect(action).toBeFocused();
   expect((await action.boundingBox())!.width).toBeGreaterThanOrEqual(280);
   expect(s.fixture.frames().some(f=>f.url().startsWith('chrome-extension://'+s.id+'/inpage.html?'))).toBe(false);
   await expect(blocked.getByText(original.request.page.url,{exact:false})).toHaveCount(0);
   expect(await s.saved()).toEqual(original);
   await blocked.screenshot({path:test.info().outputPath(changed.notionUserId===identity.notionUserId?'workspace-blocked.png':'person-blocked.png')});
   await blocked.close();
  }
  await s.worker.evaluate(async session=>{await (globalThis as any).chrome.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session}});},identity);
  const recovered=await s.open('Where should this report go?');expect(await s.saved()).toEqual(original);
  await recovered.getByRole('button',{name:'Close Chirp',exact:true}).click();await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached'});expect(await s.saved()).toEqual(original);
 }finally{await s.cleanup();}
});

test('pending destination survives worker restart on the same tab without replacing its saved capture',async()=>{
 const s=await setup(1,1,1200);let control:CDPSession|undefined;
 try{
  const frame=await s.open();await frame.getByRole('button',{name:'Visible area',exact:true}).click();
  await frame.getByRole('heading',{name:'Where should this report go?',exact:true}).waitFor();
  const before=await s.saved();if(!before)throw Error('Missing pending capture');expect(before.requiresDestination).toBe(true);
  await frame.getByRole('button',{name:'Close Chirp',exact:true}).click();
  await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached'});
  const inspector=await s.context.newPage();await inspector.goto('chrome-extension://'+s.id+'/popup.html');
  control=await s.context.newCDPSession(inspector);
  const versions=new Map<string,{versionId:string;runningStatus:string;status:string}>();
  control.on('ServiceWorker.workerVersionUpdated',data=>{for(const v of data.versions)if(v.scriptURL.startsWith('chrome-extension://'+s.id+'/'))versions.set(v.versionId,v);});
  await control.send('ServiceWorker.enable');
  await expect.poll(()=>[...versions.values()].some(v=>v.runningStatus==='running'&&v.status==='activated')).toBe(true);
  const running=[...versions.values()].find(v=>v.runningStatus==='running'&&v.status==='activated');if(!running)throw Error('Missing running worker');
  s.mark('pending-worker-stop-start');await control.send('ServiceWorker.stopWorker',{versionId:running.versionId});
  await expect.poll(()=>versions.get(running.versionId)?.runningStatus).toBe('stopped');s.mark('pending-worker-stopped');
  const reopened=await s.open('Where should this report go?');
  await expect.poll(()=>[...versions.values()].some(v=>v.runningStatus==='running'&&v.status==='activated')).toBe(true);s.mark('pending-worker-running-again');
  // CDP proves stop/restart; the Playwright Worker wrapper can survive that restart.
  const next=s.context.serviceWorkers().find(w=>w.url().startsWith('chrome-extension://'+s.id+'/'))??await s.context.waitForEvent('serviceworker');
  expect(await s.saved(next)).toEqual(before);
  await expect(reopened.locator('aside.saved-status')).toHaveCount(0);
  await s.fixture.screenshot({path:test.info().outputPath('pending-destination-recovered.png')});
  s.mark('pending-same-capture-recovered');
 }finally{await control?.detach().catch(()=>undefined);await s.cleanup();}
});

test('switching the active tab during full-page capture restores source and saves no partial report',async()=>{
 const s=await setup(1,1,10000);
 try{
  await movingElements(s.fixture);const styles=await movingStyles(s.fixture);
  await s.fixture.evaluate(()=>window.scrollTo({top:137,behavior:'instant'}));
  const original=await s.fixture.evaluate(()=>({y:scrollY,style:document.documentElement.getAttribute('style')}));
  const other=await s.context.newPage();await other.goto('about:blank');await s.fixture.bringToFront();
  const frame=await s.open();await clickFullPage(frame);
  await expect.poll(()=>s.fixture.evaluate(()=>scrollY)).toBeGreaterThan(500);
  s.mark('active-tab-switch-start');await other.bringToFront();
  await expect(frame.getByRole('alert')).toContainText('The active tab changed.');s.mark('active-tab-switch-refused');
  expect(await s.fixture.evaluate(()=>({y:scrollY,style:document.documentElement.getAttribute('style')}))).toEqual(original);
  expect(await movingStyles(s.fixture)).toEqual(styles);expect(await s.saved()).toBeNull();
  await expect(frame.getByRole('button',{name:'Full page',exact:true})).toBeEnabled();
  await s.fixture.bringToFront();await s.fixture.screenshot({path:test.info().outputPath('tab-switch-refusal.png')});
  s.mark('active-tab-no-partial-restored');
 }finally{await s.cleanup();}
});

test('native open waits for its successful launch popup to close before declaring the frame ready',async()=>{
 const s=await setup(1,1,1200);let release!:()=>void,held=false,opened=false;
 const gate=new Promise<void>(resolve=>{release=resolve;});let opening:Promise<unknown>|undefined;
 try{
  await s.context.exposeBinding('__holdSuccessfulLaunch',()=>{held=true;return gate;});
  await s.context.addInitScript(()=>{
   if(location.protocol!=='chrome-extension:'||location.pathname!=='/launch.html')return;
   const runtime=(globalThis as any).chrome.runtime,send=runtime.sendMessage.bind(runtime);
   runtime.sendMessage=async(...args:unknown[])=>{const reply=await send(...args);if((args[0] as any)?.type==='INPAGE_OPEN'&&reply?.ok)await (globalThis as any).__holdSuccessfulLaunch();return reply;};
  });
  opening=s.open().then(frame=>{opened=true;return frame;});
  await expect.poll(()=>held&&s.stages.includes('heading-ready:Capture a screenshot')).toBe(true);
  expect(s.context.pages().some(page=>page.url()==='chrome-extension://'+s.id+'/launch.html')).toBe(true);
  expect(opened).toBe(false);
  release();await opening;
  expect(s.context.pages().some(page=>page.url()==='chrome-extension://'+s.id+'/launch.html')).toBe(false);
  const frame=s.fixture.frames().find(frame=>frame.url().startsWith('chrome-extension://'+s.id+'/inpage.html?'))!;
  await frame.getByRole('button',{name:'Cancel capture',exact:true}).click();
  await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached',timeout:5000});
  expect(await s.saved()).toBeNull();s.mark('controlled-bootstrap-ready-and-native-cancel');
 }finally{release();await opening?.catch(()=>undefined);await s.cleanup();}
});

test('captures negotiated Slack metadata with the existing lookup and no Slack provider call',async()=>{
 const s=await setup(1,1,1200);const calls:string[]=[];
 const slack={teamId:'T123',channel:{id:'C123',name:'qa'},enabled:false};
 try{
  await s.context.route('https://chirp-v2-staging.axel-ece.workers.dev/**',async route=>{
   const path=new URL(route.request().url()).pathname;calls.push(path);
   const body=path==='/v1/site-mappings'?{version:2,workspaceId:identity.workspaceId,mappings:[{domain:'127.0.0.1',pathPrefix:'/',destination,revision:2,slack}]}:path==='/v1/proof/outputs'?{...destination,outputVersion:2,directSendVersion:1}:path==='/v1/direct/access'?{...destination,directVersion:1,accessToken:'synthetic-access',session:identity}:null;
   if(path==='/v1/site-mappings')expect(route.request().headers()['x-chirp-mapping-version']).toBe('2');
   if(!body)throw Error('Unexpected capture request '+path);await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body),headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await s.context.unroute('https://api.notion.com/**');
  await s.context.route('https://api.notion.com/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   const properties=Object.fromEntries(Object.entries(bugsProperties(destination.project)).map(([name,v])=>[name,{id:name,type:Object.keys(v)[0],...v}]));
   const body=path==='/v1/data_sources/'+destination.dataSourceId?{id:destination.dataSourceId,title:[{plain_text:'Synthetic Bugs'}],properties}:path==='/v1/users'?{results:[{object:'user',id:identity.notionUserId,type:'person',name:'Synthetic person',person:{}}],has_more:false,next_cursor:null}:null;
   if(!body)throw Error('Unexpected metadata request '+path);await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body),headers:{'Access-Control-Allow-Origin':'*'}});
  });
  const picker=await s.open();await picker.getByRole('button',{name:'Visible area',exact:true}).click();
  await expect.poll(async()=>Boolean(await s.saved())).toBe(true);
  const readSnapshot=()=>s.worker.evaluate(async tabId=>{const db=await new Promise<IDBDatabase>(resolve=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>resolve(r.result);});try{return await new Promise<any>(resolve=>{const r=db.transaction('drafts').objectStore('drafts').get(tabId);r.onsuccess=()=>resolve({slackPreference:r.result.slackPreference,request:r.result.request,requiresDestination:r.result.requiresDestination,revision:r.result.editor?.revision??0});});}finally{db.close();}},s.tabId);
  const stored=await readSnapshot();
  expect(stored.slackPreference).toEqual({...slack,destination});expect(stored.request).not.toHaveProperty('slackPreference');expect(stored.requiresDestination).toBe(false);expect(calls.filter(p=>p==='/v1/site-mappings')).toHaveLength(1);expect(calls.some(p=>p.startsWith('/v1/slack/'))).toBe(false);
  const editor=s.fixture.frames().find(frame=>frame.url().startsWith('chrome-extension://'+s.id+'/inpage.html?'))!;
  const toggle=editor.getByRole('checkbox',{name:'Post to #qa',exact:true});await expect(toggle).toBeVisible();await expect(toggle).not.toBeChecked();await expect(editor.getByText('Slack posting is not available yet. This choice is saved with the report.',{exact:true})).toBeVisible();
  await toggle.check();await expect.poll(async()=>s.worker.evaluate(async tabId=>{const db=await new Promise<IDBDatabase>(resolve=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>resolve(r.result);});try{return await new Promise<boolean>(resolve=>{const r=db.transaction('drafts').objectStore('drafts').get(tabId);r.onsuccess=()=>resolve(r.result.slackPreference.enabled);});}finally{db.close();}},s.tabId)).toBe(true);
  await expect(editor.getByText('All changes saved. Full capture attaches without drawings; pixelated areas stay hidden in both images.',{exact:true})).toBeVisible();
  const notice=editor.getByText('Slack posting is not available yet. This choice is saved with the report.',{exact:true});
  const overlap=await notice.evaluate(el=>{const status=(el.getRootNode() as ShadowRoot).querySelector('.saved-status');if(!status)throw Error('Missing status panel');const a=el.getBoundingClientRect(),b=status.getBoundingClientRect();return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));});expect(overlap).toBe(0);
  await s.fixture.screenshot({path:test.info().outputPath('slack-toggle.png')});
  await editor.getByRole('button',{name:'Close editor',exact:true}).click();await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached',timeout:5000});
  await s.trigger();await expect.poll(()=>s.fixture.frames().some(frame=>frame.url().startsWith('chrome-extension://'+s.id+'/inpage.html?'))).toBe(true);await expect.poll(()=>s.context.pages().some(page=>page.url()==='chrome-extension://'+s.id+'/launch.html')).toBe(false);await s.fixture.bringToFront();
  const reopened=s.fixture.frames().find(frame=>frame.url().startsWith('chrome-extension://'+s.id+'/inpage.html?'))!;await expect(reopened.getByRole('checkbox',{name:'Post to #qa',exact:true})).toBeChecked();
  await reopened.getByRole('checkbox',{name:'Post to #qa',exact:true}).uncheck();await expect.poll(async()=>(await readSnapshot()).slackPreference.enabled).toBe(false);const final=await readSnapshot();expect(final.request).toEqual(stored.request);expect(final.revision).toBe(stored.revision+2);expect(slack.enabled).toBe(false);expect(calls.filter(path=>path==='/v1/site-mappings')).toHaveLength(1);expect(calls.some(path=>path.startsWith('/v1/slack/'))).toBe(false);
  await import('node:fs/promises').then(fs=>fs.writeFile(test.info().outputPath('slack-capture.json'),JSON.stringify({scope:'actual native capture/IDB/editor toggle; mock APIs only',stored,final,providerDefault:slack.enabled,noticeStatusOverlap:overlap,workerPaths:calls},null,2)+'\n'));
 }finally{await s.cleanup();}
});


test('full-page native input refuses a covered button and then captures after it is uncovered',async()=>{
 const s=await setup(1,1,10000);
 try{
  const frame=await s.open();const button=frame.getByRole('button',{name:'Full page',exact:true});
  await button.evaluate(b=>{
   const probe=(globalThis as any).__fullPageInput={clicks:0,trusted:false};b.addEventListener('click',e=>{probe.clicks++;probe.trusted=e.isTrusted;},true);
   const r=b.getBoundingClientRect(),mask=document.createElement('div');mask.id='native-input-mask';mask.style.cssText=`position:fixed;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;background:red;z-index:2147483647`;
   const root=b.getRootNode();(root instanceof ShadowRoot?root:document.body).append(mask);
  });
  await expect(clickFullPage(frame,500)).rejects.toThrow(/Timeout/);
  expect(await frame.evaluate(()=>(globalThis as any).__fullPageInput)).toEqual({clicks:0,trusted:false});
  expect(await s.fixture.evaluate(()=>scrollY)).toBe(0);expect(await s.saved()).toBeNull();
  await frame.locator('#native-input-mask').evaluate(e=>e.remove());
  await clickFullPage(frame);await expect.poll(()=>s.fixture.evaluate(()=>scrollY)).toBeGreaterThan(500);
  expect(await frame.evaluate(()=>(globalThis as any).__fullPageInput)).toEqual({clicks:1,trusted:true});
  await s.fixture.keyboard.press('Escape');await s.fixture.locator('[data-chirp-host]').waitFor({state:'detached'});
  expect(await s.saved()).toBeNull();expect(await s.fixture.evaluate(()=>scrollY)).toBe(0);
 }finally{await s.cleanup();}
});
