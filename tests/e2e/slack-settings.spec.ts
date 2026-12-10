import { test,expect,chromium } from '@playwright/test';
import { mkdtemp,rm,writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';

test('only the exact Settings page invokes explicit Slack setup actions; startup stays quiet',async()=>{
 const profile=await mkdtemp(join(tmpdir(),'chirp-slack-settings-'));let context;
 const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',workspaceName:'Synthetic workspace',personName:'Synthetic person'};
 const expected={workspaceId:identity.workspaceId,notionUserId:identity.notionUserId};
 const requests:{path:string;method:string}[]=[],errors:string[]=[];
 try{
  context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']});
  context.on('console',m=>{if(m.type()==='error')errors.push(m.text());});context.on('weberror',e=>errors.push(e.error().message));
  await context.route('https://chirp-v2-staging.axel-ece.workers.dev/**',async route=>{
   const path=new URL(route.request().url()).pathname;requests.push({path,method:route.request().method()});
   expect(route.request().headers().authorization).toBe('Bearer '+'a'.repeat(43));
   const body=path==='/v1/slack/channels'?{teamId:'T123',channels:[{id:'C123',name:'qa'}],nextCursor:''}:path==='/v1/slack/mappings'?{version:2,workspaceId:identity.workspaceId,mappings:[]}:null;
   expect(body).not.toBeNull();await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body),headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await context.route('https://api.notion.com/**',()=>{throw Error('Slack setup must not request Notion tokens or metadata');});
  const setup=await context.newPage();await setup.goto('chrome://extensions/');await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');await setup.close();
  const debug=await context.browser()!.newBrowserCDPSession();const {id}=await debug.send('Extensions.loadUnpacked',{path:resolve('apps/extension/.output/chrome-mv3')});
  const settings=await context.newPage();await settings.goto('chrome-extension://'+id+'/settings.html');await expect(settings.getByRole('heading',{name:'Settings',exact:true})).toBeVisible();
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');await worker.evaluate(async identity=>{await (globalThis as any).chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});await (globalThis as any).chrome.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:identity}});},identity);
  await settings.reload();await expect(settings.getByRole('button',{name:'Disconnect',exact:true})).toBeVisible();expect(requests).toEqual([]);
  const channels=await settings.evaluate(expected=>(globalThis as any).chrome.runtime.sendMessage({type:'SETTINGS_SLACK_CHANNELS',expected}),expected);expect(channels).toMatchObject({ok:true,slackChannels:{teamId:'T123',channels:[{id:'C123',name:'qa'}]}});
  const mappings=await settings.evaluate(expected=>(globalThis as any).chrome.runtime.sendMessage({type:'SETTINGS_SLACK_MAPPINGS',expected,teamId:'T123'}),expected);expect(mappings).toMatchObject({ok:true,slackMappings:{version:2,workspaceId:identity.workspaceId,mappings:[]}});expect(JSON.stringify([channels,mappings])).not.toMatch(/credential|accessToken|refreshToken/);
  const other=await context.newPage();await other.goto('chrome-extension://'+id+'/popup.html');
  const blocked=await other.evaluate(async expected=>{try{return await (globalThis as any).chrome.runtime.sendMessage({type:'SETTINGS_SLACK_CHANNELS',expected});}catch{return null;}},expected);expect(blocked?.ok).not.toBe(true);
  expect(requests).toEqual([{path:'/v1/slack/channels',method:'GET'},{path:'/v1/slack/mappings',method:'GET'}]);expect(errors).toEqual([]);
  await settings.screenshot({path:test.info().outputPath('settings.png'),fullPage:true});
  await writeFile(test.info().outputPath('slack-settings.json'),JSON.stringify({scope:'credential-free mock API; actual extension Settings sender/worker',requests,untrustedSenderAccepted:false,startupSlackRequests:0,errors},null,2)+'\n');
 }finally{try{await context?.close();}finally{await rm(profile,{recursive:true,force:true});}}
});
