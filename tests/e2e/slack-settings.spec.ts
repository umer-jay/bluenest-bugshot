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

test('Slack Settings loads on demand, retries paging, saves defaults and handles a stale mapping safely',async()=>{
 const profile=await mkdtemp(join(tmpdir(),'chirp-slack-ui-'));let context;
 const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',workspaceName:'Synthetic workspace',personName:'Synthetic person'};
 const requests:{path:string;method:string;body?:unknown}[]=[],errors:string[]=[];
 let revision=1,slack:any=null,initialFailure=true,pageFailure=true,stale=true;
 const row=()=>({domain:'example.com',pathPrefix:'/',revision,destination:{dataSourceId:'11111111-1111-4111-8111-111111111111',project:'QA'},slack});
 try{
  context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']});
  context.on('console',m=>{if(m.type()==='error')errors.push(m.text());});context.on('weberror',e=>errors.push(e.error().message));
  await context.route('https://api.notion.com/**',()=>{throw Error('Slack setup must not call Notion');});
  await context.route('https://chirp-v2-staging.axel-ece.workers.dev/**',async route=>{
   const request=route.request(),path=new URL(request.url()).pathname,body=request.postDataJSON();requests.push({path,method:request.method(),...(body?{body}:{})});
   let reply:unknown,status=200;
   if(path==='/v1/slack/channels'){
    if(initialFailure){initialFailure=false;status=503;reply={ok:false};}
    else if(request.headers()['x-chirp-cursor']==='page2'&&pageFailure){pageFailure=false;status=503;reply={ok:false};}
    else reply={teamId:'T123',channels:request.headers()['x-chirp-cursor']?[{id:'C456',name:'dev'}]:[{id:'C123',name:'qa'}],nextCursor:request.headers()['x-chirp-cursor']?'':'page2'};
   }else if(path==='/v1/slack/mappings'){
    if(request.method()==='POST'){
     if(body.slack===null&&stale){stale=false;status=409;reply={ok:false};}
     else{expect(body.expectedRevision).toBe(revision);slack=body.slack?{...body.slack,channel:{id:'C456',name:'actual-dev'}}:null;revision++;}
    }
    if(!reply)reply={version:2,workspaceId:identity.workspaceId,mappings:[row()]};
   }else if(path==='/v1/auth/session'&&request.method()==='DELETE')reply={ok:true};
   else throw Error('Unexpected UI request '+path);
   await route.fulfill({status,contentType:'application/json',body:JSON.stringify(reply),headers:{'Access-Control-Allow-Origin':'*'}});
  });
  const setup=await context.newPage();await setup.goto('chrome://extensions/');await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');await setup.close();const debug=await context.browser()!.newBrowserCDPSession();const {id}=await debug.send('Extensions.loadUnpacked',{path:resolve('apps/extension/.output/chrome-mv3')});
  const settings=await context.newPage();await settings.goto('chrome-extension://'+id+'/settings.html');const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
  await worker.evaluate(async identity=>{await (globalThis as any).chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});await (globalThis as any).chrome.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:identity}});},identity);
  await settings.reload();await expect(settings.getByRole('button',{name:'Disconnect',exact:true})).toBeVisible();expect(requests).toEqual([]);
  const section=settings.locator('section').filter({has:settings.getByRole('heading',{name:'Slack notifications',exact:true})});
  await section.getByRole('button',{name:'Load Slack setup',exact:true}).click();await expect(section.getByRole('status')).toContainText('Slack setup is unavailable');await expect(section.getByLabel('Saved site mapping',{exact:true})).toHaveCount(0);
  await section.getByRole('button',{name:'Load Slack setup',exact:true}).click();await expect(section.getByLabel('Saved site mapping',{exact:true})).toBeVisible();
  await section.getByLabel('Saved site mapping',{exact:true}).selectOption({label:'example.com · QA'});await section.getByLabel('Slack channel',{exact:true}).selectOption('C123');await expect(section.getByLabel('Post to this channel by default',{exact:true})).toBeChecked();
  await section.getByRole('button',{name:'Load more channels',exact:true}).click();await expect(section.getByRole('status')).toContainText('Slack setup is unavailable');expect(await section.getByLabel('Slack channel',{exact:true}).inputValue()).toBe('C123');
  await section.getByRole('button',{name:'Load more channels',exact:true}).click();await expect(section.getByRole('button',{name:'Load more channels',exact:true})).toHaveCount(0);
  await section.getByLabel('Slack channel',{exact:true}).selectOption('C456');await section.getByLabel('Post to this channel by default',{exact:true}).uncheck();await section.getByRole('button',{name:'Save Slack preference',exact:true}).click();await expect(section.getByRole('status')).toContainText('Slack preference saved');expect(slack.enabled).toBe(false);await expect(section.getByRole('option',{name:'#actual-dev',exact:true})).toHaveCount(1);
  await settings.screenshot({path:test.info().outputPath('slack-preference-saved.png'),fullPage:true});
  await section.getByLabel('Slack channel',{exact:true}).selectOption('');await section.getByRole('button',{name:'Save Slack preference',exact:true}).click();await expect(section.getByRole('status')).toContainText('This mapping changed');expect(revision).toBe(2);expect(slack.enabled).toBe(false);
  await section.getByRole('button',{name:'Reload Slack setup',exact:true}).click();await expect(section.getByLabel('Slack channel',{exact:true})).toHaveValue('C456');
  await section.getByLabel('Slack channel',{exact:true}).selectOption('');await section.getByRole('button',{name:'Save Slack preference',exact:true}).click();await expect(section.getByRole('status')).toContainText('Slack preference saved');expect(slack).toBeNull();expect(revision).toBe(3);
  await settings.getByRole('button',{name:'Disconnect',exact:true}).click();await expect(settings.getByRole('heading',{name:'Slack notifications',exact:true})).toHaveCount(0);await expect(settings.getByRole('button',{name:'Connect to Notion',exact:true})).toBeVisible();
  expect(errors).toEqual([]);await writeFile(test.info().outputPath('slack-ui.json'),JSON.stringify({scope:'actual extension UI/worker; synthetic API responses only',requests,expectedInjectedStatuses:[503,503,409],unexpectedErrors:errors,finalRevision:revision,finalSlack:slack,disconnectClearsUi:true},null,2)+'\n');
 }finally{try{await context?.close();}finally{await rm(profile,{recursive:true,force:true});}}
});
