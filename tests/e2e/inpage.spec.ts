import {test,expect,chromium} from '@playwright/test';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createServer} from 'node:http';
test('native toolbar opens an isolated extension frame on the page and closes it without a new report or tab',async()=>{
 const profile=await mkdtemp(join(tmpdir(),'chirp-inpage-'));let context;const errors:string[]=[];
 const server=createServer((_req,res)=>res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':"default-src 'self'; style-src 'unsafe-inline'; frame-src 'none'"}).end('<!doctype html><style>*{font:40px monospace!important;background:red!important}iframe{display:none!important}</style><h1 id="fixture">Owned host</h1><input value="synthetic-private" />'));
 await new Promise<void>(ok=>server.listen(0,'127.0.0.1',ok));const port=(server.address() as any).port;
 try{
  context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,viewport:{width:1440,height:1024},ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']});
  context.on('weberror',e=>errors.push(e.error().message));const setup=await context.newPage();await setup.goto('chrome://extensions/');await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');await setup.close();const debug=await context.browser()!.newBrowserCDPSession();const {id}=await debug.send('Extensions.loadUnpacked',{path:resolve('apps/extension/.output/chrome-mv3')});
  const fixture=await context.newPage();await fixture.goto('http://127.0.0.1:'+port+'/');await fixture.bringToFront();const before=await fixture.locator('#fixture').evaluate(e=>({font:getComputedStyle(e).font,color:getComputedStyle(e).backgroundColor}));const targets=await debug.send('Target.getTargets',{filter:[{type:'tab'},{exclude:true}]});const target=targets.targetInfos.find(t=>t.type==='tab'&&t.url===fixture.url());if(!target)throw Error('Fixture target absent');await debug.send('Extensions.triggerAction',{id,targetId:target.targetId});
  await expect.poll(()=>fixture.frames().filter(f=>f.url().startsWith('chrome-extension://'+id+'/inpage.html?')).length).toBe(1);const frame=fixture.frames().find(f=>f.url().startsWith('chrome-extension://'+id+'/inpage.html?'))!;
  await expect(frame.getByRole('heading',{name:'Connect to Notion',exact:true})).toBeVisible();expect(await fixture.evaluate(()=>document.querySelector('[data-chirp-host]')?.shadowRoot)).toBeNull();expect(await fixture.locator('iframe').count()).toBe(0);expect(await fixture.locator('#fixture').evaluate(e=>({font:getComputedStyle(e).font,color:getComputedStyle(e).backgroundColor}))).toEqual(before);
  await frame.getByRole('button',{name:'Close Chirp',exact:true}).click();await expect(fixture.locator('[data-chirp-host]')).toHaveCount(0);expect(fixture.url()).toBe('http://127.0.0.1:'+port+'/');expect(context.pages().filter(p=>p.url().startsWith('chrome-extension://'))).toHaveLength(0);expect(errors).toEqual([]);
 }finally{await context?.close();await new Promise<void>(ok=>server.close(()=>ok()));await rm(profile,{recursive:true,force:true});}
});
