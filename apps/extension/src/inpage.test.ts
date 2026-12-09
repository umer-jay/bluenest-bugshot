import {metadataNotion} from './direct-metadata';
import {sharedMappings} from './site-mappings';
import {bugsProperties} from '@chirp/shared/setup';
vi.mock('./direct-metadata',()=>({metadataNotion:vi.fn()}));
vi.mock('./site-mappings',()=>({sharedMappings:vi.fn(),mappedDestination:vi.fn()}));
import 'fake-indexeddb/auto';
import {beforeEach,it,expect,vi} from 'vitest';
import {fakeBrowser} from 'wxt/testing/fake-browser';
import {allowedPage,authorizedFrame,handleInPage,closePage,inpageMessageSchema} from './inpage';
import {writeProof,readProof} from './proof-store';
import {sendSavedProof} from './proof';
import {report} from '../../../packages/shared/src/test-fixture';
const nonce='a'.repeat(43),url='https://example.test/path?private=value',tabId=9;
const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',workspaceName:'Test',personName:'Person'};
const state={nonce,tabId,sourceDocumentId:'source-document',url};
const sender=()=>({id:fakeBrowser.runtime.id,url:fakeBrowser.runtime.getURL('/inpage.html')+'?nonce='+nonce,origin:'chrome-extension://'+fakeBrowser.runtime.id,frameId:2,documentId:'frame-document',tab:{id:tabId}});
beforeEach(async()=>{vi.restoreAllMocks();fakeBrowser.reset();Object.defineProperty(fakeBrowser.runtime,'id',{configurable:true,value:'b'.repeat(32)});vi.spyOn(fakeBrowser.runtime,'getURL').mockImplementation(p=>'chrome-extension://'+fakeBrowser.runtime.id+'/'+String(p).replace(/^\//,''));await fakeBrowser.storage.session.set({['chirp:inpage:'+tabId]:state});vi.spyOn(fakeBrowser.scripting,'executeScript').mockResolvedValue([{documentId:state.sourceDocumentId,frameId:0,result:{url,width:100,height:100}}] as any);await fakeBrowser.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:identity}});});
it('restricts HTTP(S) source pages and bounded in-page requests',()=>{
 expect(allowedPage('https://example.test')).toBe(true);for(const u of ['chrome://settings','https://chromewebstore.google.com/detail/test','chrome-extension://id/page','file:///private','javascript:alert(1)'])expect(allowedPage(u)).toBe(false);
 expect(inpageMessageSchema.safeParse({type:'INPAGE_BOOT',nonce,credential:'forbidden'}).success).toBe(false);expect(inpageMessageSchema.safeParse({type:'INPAGE_BOOT',nonce:'short'}).success).toBe(false);
});
it('binds a nonce to source tab and one real extension iframe document, rejecting spoofed/top/other frames',async()=>{
 const s=sender();for(const changed of [{origin:'https://evil.test'},{frameId:0},{documentId:undefined},{tab:{id:10}},{url:s.url+'&tabId=9'},{id:'c'.repeat(32)}])expect(await authorizedFrame({...s,...changed},true)).toBeNull();expect(fakeBrowser.scripting.executeScript).not.toHaveBeenCalled();
 expect(await authorizedFrame(s)).toBeNull();expect((await authorizedFrame(s,true))?.frameDocumentId).toBe(s.documentId);expect(await authorizedFrame({...s,documentId:'new-frame'})).toBeNull();expect(await authorizedFrame(s)).not.toBeNull();
});
it('rejects same-URL document replacement before frame data access and removes a closed session',async()=>{
 await authorizedFrame(sender(),true);vi.mocked(fakeBrowser.scripting.executeScript).mockResolvedValueOnce([{documentId:'replacement',result:{url}}] as any);await expect(handleInPage({type:'INPAGE_BOOT',nonce},sender())).rejects.toThrow('source page changed');
 vi.spyOn(fakeBrowser.tabs,'sendMessage').mockResolvedValue(undefined);await closePage(state);expect((await fakeBrowser.storage.session.get('chirp:inpage:'+tabId))['chirp:inpage:'+tabId]).toBeUndefined();expect(fakeBrowser.tabs.sendMessage).toHaveBeenCalledWith(tabId,{type:'CHIRP_HOST_CLOSE',nonce},{documentId:state.sourceDocumentId});
});
it('a pending destination is durable and blocks sending before authentication, upload or freezing',async()=>{
 const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
 await writeProof({tabId,requiresDestination:true,identity,state:'draft',screenshot:new Blob([bytes],{type:'image/png'}),request:{...report,priority:'Medium',transportVersion:1,screenshot:{assetId:report.screenshot.assetId,contentType:'image/png',bytes:bytes.length}}});const network=vi.spyOn(globalThis,'fetch');await expect(sendSavedProof(tabId)).rejects.toThrow('Choose a database');expect(network).not.toHaveBeenCalled();expect((await readProof(tabId))?.requestFrozen).toBeUndefined();expect((await readProof(tabId))?.state).toBe('draft');
});

it('confirms an unmapped destination only after validation and preserves pending state on teammate conflict',async()=>{
 const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));const source=report.destination.dataSourceId;
 await writeProof({tabId,requiresDestination:true,identity,state:'draft',screenshot:new Blob([bytes],{type:'image/png'}),request:{...report,priority:'Medium',transportVersion:1,screenshot:{assetId:report.screenshot.assetId,contentType:'image/png',bytes:bytes.length}}});
 vi.mocked(metadataNotion).mockResolvedValue(async()=>({id:source,title:[{plain_text:'Owned Bugs'}],properties:Object.fromEntries(Object.entries(bugsProperties('QA')).map(([name,p])=>[name,{id:name,type:Object.keys(p)[0],...p}]))}));
 await authorizedFrame(sender(),true);const message={type:'INPAGE_CHOOSE',nonce,chirpId:report.chirpId,destination:{dataSourceId:source,project:'QA'},remember:true};vi.mocked(sharedMappings).mockResolvedValue({workspaceId:identity.workspaceId,mappings:[{domain:new URL(report.page.url).hostname,pathPrefix:'/',revision:1,destination:{dataSourceId:crypto.randomUUID(),project:'Someone else'}}]});
 await expect(handleInPage(message,sender())).rejects.toThrow('teammate mapped');expect((await readProof(tabId))?.requiresDestination).toBe(true);
 vi.mocked(fakeBrowser.scripting.executeScript).mockResolvedValue([{documentId:state.sourceDocumentId,result:{url:'https://example.test/changed-route'}}] as any);
 expect(await handleInPage({...message,remember:false},sender())).toEqual({ok:true});const saved=await readProof(tabId);expect(saved?.requiresDestination).toBe(false);expect(saved?.request.destination).toEqual(message.destination);expect(saved?.requestFrozen).toBeUndefined();
});

it('keeps the pinned report accessible after same-document same-origin navigation while strict capture guards reject the changed URL',async()=>{
 await authorizedFrame(sender(),true);vi.mocked(fakeBrowser.scripting.executeScript).mockResolvedValue([{documentId:state.sourceDocumentId,result:{url:'https://example.test/another-path'}}] as any);expect(await authorizedFrame(sender())).not.toBeNull();
 const {verifySource}=await import('./inpage');await expect(verifySource(state)).rejects.toThrow('source page changed');
});

it('does not expose another connected person’s saved target or page URL in frame bootstrap',async()=>{
 const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));await writeProof({tabId,requiresDestination:true,identity,state:'draft',screenshot:new Blob([bytes],{type:'image/png'}),request:{...report,priority:'Medium',transportVersion:1,screenshot:{assetId:report.screenshot.assetId,contentType:'image/png',bytes:bytes.length}}});
 await fakeBrowser.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:{...identity,notionUserId:crypto.randomUUID()}}});const result=await handleInPage({type:'INPAGE_BOOT',nonce},sender());expect(result).toMatchObject({ok:true,target:null,capturedUrl:'',requiresDestination:false,capturedElsewhere:false});expect(JSON.stringify(result)).not.toContain(report.chirpId);
});

it('cancellation requires the bound iframe or exact source document and matching capture nonce',async()=>{
 const {cancelInPageCapture}=await import('./inpage');vi.stubGlobal('navigator',{locks:{request:async(_name:string,fn:()=>unknown)=>fn()}});
 try{await authorizedFrame(sender(),true);await fakeBrowser.storage.session.set({['chirp:inpage:'+tabId]:{...state,frameDocumentId:'frame-document',phase:'capturing',captureJob:'job'}});vi.spyOn(fakeBrowser.tabs,'sendMessage').mockResolvedValue(undefined);
 const source={id:fakeBrowser.runtime.id,frameId:0,documentId:state.sourceDocumentId,tab:{id:tabId}};
 await expect(cancelInPageCapture({type:'INPAGE_CANCEL_CAPTURE',nonce},{...source,documentId:'other'})).rejects.toThrow('capture session changed');await expect(cancelInPageCapture({type:'INPAGE_CANCEL_CAPTURE',nonce:'c'.repeat(43)},sender())).rejects.toThrow('capture session changed');expect((await fakeBrowser.storage.session.get('chirp:inpage:'+tabId))['chirp:inpage:'+tabId]).toBeDefined();
 expect(await cancelInPageCapture({type:'INPAGE_CANCEL_CAPTURE',nonce},source)).toEqual({ok:true});expect((await fakeBrowser.storage.session.get('chirp:inpage:'+tabId))['chirp:inpage:'+tabId]).toBeUndefined();expect(fakeBrowser.tabs.sendMessage).toHaveBeenCalledWith(tabId,{type:'CHIRP_HOST_CLOSE',nonce},{documentId:state.sourceDocumentId});
 }finally{vi.unstubAllGlobals();}
});
it('bootstrap cleans a persisted interrupted capture job before returning the saved view',async()=>{
 await authorizedFrame(sender(),true);await fakeBrowser.storage.session.set({['chirp:inpage:'+tabId]:{...state,frameDocumentId:'frame-document',phase:'capturing',captureJob:'interrupted-job'}});await handleInPage({type:'INPAGE_BOOT',nonce},sender());const current=(await fakeBrowser.storage.session.get('chirp:inpage:'+tabId))['chirp:inpage:'+tabId] as any;expect(current.captureJob).toBeUndefined();expect(fakeBrowser.scripting.executeScript).toHaveBeenCalledWith(expect.objectContaining({target:{tabId,documentIds:[state.sourceDocumentId]},args:['interrupted-job','finish',0]}));
});
