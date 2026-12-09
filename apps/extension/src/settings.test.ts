import 'fake-indexeddb/auto';
import {beforeEach,it,expect,vi} from 'vitest';
import {fakeBrowser} from 'wxt/testing/fake-browser';
import {bugsProperties} from '@chirp/shared/setup';
import {handleSettingsMessage,settingsSender} from './settings-background';
import {preferredDestination,readCreation,savePreferredDestination} from './settings-store';
import {captureProof} from './proof';
import {readProof,writeProof} from './proof-store';
const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',workspaceName:'Test workspace',personName:'Test person'};
const expected={workspaceId:identity.workspaceId,notionUserId:identity.notionUserId};
const sourceId='11111111-1111-4111-8111-111111111111',parentId='22222222-2222-4222-8222-222222222222',databaseId='33333333-3333-4333-8333-333333333333';
const input={operationId:'66666666-6666-4666-8666-666666666666',parentPageId:parentId,title:'Owned Bugs',project:'Website QA'};
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII=';
beforeEach(async()=>{vi.restoreAllMocks();fakeBrowser.reset();vi.spyOn(fakeBrowser.storage.local,'setAccessLevel').mockResolvedValue(undefined);vi.spyOn(fakeBrowser.storage.session,'setAccessLevel').mockResolvedValue(undefined);await fakeBrowser.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:identity}});await new Promise<void>((ok,bad)=>{const r=indexedDB.deleteDatabase('chirp-proof');r.onsuccess=()=>ok();r.onerror=()=>bad(r.error);});});
function provider(){let lost=false,failRead=false,created=0,patches=0;let properties:any=Object.fromEntries(Object.entries(bugsProperties(input.project)).map(([name,v])=>[name,{id:name,type:Object.keys(v)[0],...v}]));
 const source=()=>({id:sourceId,title:[{plain_text:input.title}],properties});
 const network=vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{const u=new URL(String(url)),path=u.pathname;
  if(path==='/v1/site-mappings')return Response.json({workspaceId:identity.workspaceId,mappings:[]});
  if(u.hostname==='chirp-v2-staging.axel-ece.workers.dev')return Response.json(path.endsWith('/outputs')?{outputVersion:2,directSendVersion:1,dataSourceId:sourceId,project:'Default'}:{directVersion:1,accessToken:'synthetic-private-access',session:identity,dataSourceId:sourceId,project:'Default'});
  if(path==='/v1/databases'&&init?.method==='POST'){created++;const v=JSON.parse(String(init.body));expect(v.is_inline).toBe(true);expect(v.parent.page_id).toBe(parentId);expect(Object.keys(v.initial_data_source.properties)).toHaveLength(12);if(lost){lost=false;throw Error('synthetic lost create');}return Response.json({id:databaseId});}
  if(path==='/v1/databases/'+databaseId)return Response.json({id:databaseId,parent:{type:'page_id',page_id:parentId},data_sources:[{id:sourceId}]});
  if(path==='/v1/pages/'+parentId)return Response.json({id:parentId,parent:{type:'workspace'}});
  if(path==='/v1/data_sources/'+sourceId){if(failRead){failRead=false;return new Response('synthetic private provider error',{status:503});}if(init?.method==='PATCH'){patches++;const data=JSON.parse(String(init.body));for(const [name,v] of Object.entries(data.properties)){expect(properties[name]).toBeUndefined();properties[name]={id:name,type:Object.keys(v as object)[0],...(v as object)};}}return Response.json(source());}
  return Response.json({results:[],has_more:false,next_cursor:null});
 });return {network,get created(){return created;},get patches(){return patches;},loseCreate(){lost=true;},failRead(){failRead=true;},missing(){properties={Name:{id:'title',type:'title',title:{}}};}};
}
it('creates once, verifies full schema, selects the new source and safely repeats the same operation',async()=>{
 const p=provider();const result=await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected});expect(result.ok).toBe(true);expect(result.view?.selected).toEqual({dataSourceId:sourceId,project:input.project});expect((await readCreation(identity))?.state).toBe('ready');await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected});expect(p.created).toBe(1);expect(JSON.stringify(result)).not.toMatch(/synthetic-private-access|credential|refresh_token/);
});
it('does not blindly retry uncertain database creation, including after a new operation/window',async()=>{
 const p=provider();p.loseCreate();expect((await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected})).ok).toBe(false);expect((await readCreation(identity))?.state).toBe('uncertain');await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected});await handleSettingsMessage({type:'SETTINGS_CREATE',input:{...input,operationId:crypto.randomUUID()},expected});expect(p.created).toBe(1);
 const selected=await handleSettingsMessage({type:'SETTINGS_SELECT',expected,destination:{dataSourceId:sourceId,project:input.project}});expect(selected.ok).toBe(true);expect((await readCreation(identity))?.state).toBe('resolved');await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected});expect(p.created).toBe(1);
});
it('resumes a known created database after metadata failure without creating another',async()=>{
 const p=provider();p.failRead();expect((await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected})).ok).toBe(false);expect((await readCreation(identity))?.databaseId).toBe(databaseId);expect((await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected})).ok).toBe(true);expect(p.created).toBe(1);
});
it('repairs only missing columns and connects after the fresh check',async()=>{
 const p=provider();p.missing();const before=await handleSettingsMessage({type:'SETTINGS_INSPECT',dataSourceId:sourceId});expect(before.review?.missing).toHaveLength(11);expect((await handleSettingsMessage({type:'SETTINGS_REPAIR',expected,dataSourceId:sourceId,fingerprint:before.review!.fingerprint,project:input.project})).review?.compatible).toBe(true);expect(p.patches).toBe(1);
 expect((await handleSettingsMessage({type:'SETTINGS_SELECT',expected,destination:{dataSourceId:sourceId,project:input.project}})).ok).toBe(true);expect(await preferredDestination(identity)).toEqual({dataSourceId:sourceId,project:input.project});
});
it('rejects malformed messages/stale account mutations and enforces the exact Settings sender',async()=>{
 const p=provider();expect(settingsSender({id:fakeBrowser.runtime.id,url:fakeBrowser.runtime.getURL('/settings.html')})).toBe(true);expect(settingsSender({id:fakeBrowser.runtime.id,url:fakeBrowser.runtime.getURL('/settings.html')+'?other=1'})).toBe(false);expect(settingsSender({id:fakeBrowser.runtime.id,url:'https://example.com'})).toBe(false);
 expect((await handleSettingsMessage({type:'SETTINGS_CREATE',input,expected,token:'forbidden'})).ok).toBe(false);expect((await handleSettingsMessage({type:'SETTINGS_SELECT',expected:{...expected,notionUserId:crypto.randomUUID()},destination:{dataSourceId:sourceId,project:input.project}})).ok).toBe(false);expect(p.network).not.toHaveBeenCalled();
});
it('uses saved setup only for a new capture and never replaces an unfinished report',async()=>{
 const p=provider();await handleSettingsMessage({type:'SETTINGS_SELECT',expected,destination:{dataSourceId:sourceId,project:input.project}});
 vi.spyOn(fakeBrowser.runtime,'getManifest').mockReturnValue({manifest_version:3,name:'Chirp',version:'1.6.0',permissions:['activeTab','storage','identity'],host_permissions:['https://api.notion.com/*','https://chirp-v2-staging.axel-ece.workers.dev/*']});
 vi.spyOn(fakeBrowser.tabs,'query').mockResolvedValue([{id:9,windowId:1,url:'http://127.0.0.1:4173/fixture.html',width:1,height:1}] as any);vi.spyOn(fakeBrowser.tabs,'captureVisibleTab').mockImplementation(async()=>'data:image/png;base64,'+png);
 await captureProof();const saved=await readProof(9);expect(saved?.request.destination).toEqual({dataSourceId:sourceId,project:input.project});expect(saved?.request.destinationVersion).toBe(1);expect(saved?.delivery).toBe('direct');await expect(captureProof()).rejects.toThrow('unsent');expect((await readProof(9))?.request.chirpId).toBe(saved?.request.chirpId);
});
it('validates shared mapping destinations and pins workspace/person before mutation',async()=>{
 const p=provider();const result=await handleSettingsMessage({type:'SETTINGS_MAPPING_WRITE',expected,input:{action:'save',domain:'example.com',pathPrefix:'/',destination:{dataSourceId:sourceId,project:input.project},expectedRevision:0}});expect(result.ok).toBe(true);
 const mutation=p.network.mock.calls.find(([url,init])=>new URL(String(url)).pathname==='/v1/site-mappings'&&init?.method==='POST');expect(mutation).toBeDefined();
 const before=p.network.mock.calls.length;expect((await handleSettingsMessage({type:'SETTINGS_MAPPINGS',expected:{...expected,workspaceId:crypto.randomUUID()}})).ok).toBe(false);expect(p.network.mock.calls).toHaveLength(before);
 const failed=await handleSettingsMessage({type:'SETTINGS_MAPPING_WRITE',expected,input:{action:'save',domain:'example.com',pathPrefix:'/',destination:{dataSourceId:sourceId,project:'Not available'},expectedRevision:0}});expect(failed.ok).toBe(false);expect(p.network.mock.calls.filter(([url,init])=>new URL(String(url)).pathname==='/v1/site-mappings'&&init?.method==='POST')).toHaveLength(1);
});
it('applies the fresh shared mapping before personal defaults and retains it in an unfinished capture',async()=>{
 const p=provider();await handleSettingsMessage({type:'SETTINGS_SELECT',expected,destination:{dataSourceId:sourceId,project:input.project}});
 await savePreferredDestination(identity,{dataSourceId:sourceId,project:'Personal default'});
 const base=p.network.getMockImplementation()!;p.network.mockImplementation(async(url,init)=>new URL(String(url)).pathname==='/v1/site-mappings'?Response.json({workspaceId:identity.workspaceId,mappings:[{domain:'127.0.0.1',pathPrefix:'/fixture.html',destination:{dataSourceId:sourceId,project:input.project},revision:2}]}):base(url,init));
 vi.spyOn(fakeBrowser.runtime,'getManifest').mockReturnValue({manifest_version:3,name:'Chirp',version:'1.6.0',permissions:['activeTab','storage','identity'],host_permissions:['https://api.notion.com/*','https://chirp-v2-staging.axel-ece.workers.dev/*']});
 vi.spyOn(fakeBrowser.tabs,'query').mockResolvedValue([{id:9,windowId:1,url:'http://127.0.0.1:4173/fixture.html',width:1,height:1}] as any);vi.spyOn(fakeBrowser.tabs,'captureVisibleTab').mockImplementation(async()=>'data:image/png;base64,'+png);
 await captureProof();const saved=await readProof(9);expect(saved?.request.destination).toEqual({dataSourceId:sourceId,project:input.project});expect(saved?.request.destinationVersion).toBe(1);
 const calls=p.network.mock.calls.length;await expect(captureProof()).rejects.toThrow('unsent');expect(p.network.mock.calls).toHaveLength(calls);
});
it('captures a blank editable in-page draft while preserving a valid transport envelope and requiring unmapped confirmation',async()=>{
 const p=provider();vi.spyOn(fakeBrowser.runtime,'getManifest').mockReturnValue({manifest_version:3,name:'Chirp',version:'1.6.0',permissions:['activeTab','storage','identity','scripting','notifications'],host_permissions:['https://api.notion.com/*','https://chirp-v2-staging.axel-ece.workers.dev/*']});
 vi.spyOn(fakeBrowser.tabs,'query').mockResolvedValue([{id:9,windowId:1,url:'https://owned.test/page?token=must-not-save#secret',width:1,height:1}] as any);vi.spyOn(fakeBrowser.tabs,'captureVisibleTab').mockImplementation(async()=>'data:image/png;base64,'+png);
 const verify=vi.fn(async()=>undefined);await captureProof({tabId:9,verify});const saved=await readProof(9);expect(saved?.editor?.fields.title).toBe('');expect(saved?.request.title).toBe('Untitled screenshot');expect(saved?.requiresDestination).toBe(true);expect(saved?.request.page.url).toBe('https://owned.test/page');expect(verify).toHaveBeenCalledTimes(2);expect(JSON.stringify(saved)).not.toMatch(/must-not-save|#secret/);expect(p.created).toBe(0);
});
