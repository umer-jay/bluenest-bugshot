import {controlCapturePage} from './capture-page';
import {capturePixels} from './capture-engine';
import {captureChoiceSchema} from './capture-geometry';
import { browser } from 'wxt/browser';
import { z } from 'zod';
import { randomOpaque,samePerson } from '@chirp/shared/auth';
import { selectedDestinationSchema } from '@chirp/shared/destinations';
import { getConnection } from './auth';
import { captureProof } from './proof';
import { readProof,writeProof } from './proof-store';
import { mountInPageHost,sourcePageProbe,focusInPageHost } from './inpage-host';
import { sharedMappings } from './site-mappings';
import { inspectSetupSource } from '@chirp/shared/setup';
import { metadataNotion } from './direct-metadata';
const nonce=z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const sessionSchema=z.object({nonce,tabId:z.number().int().nonnegative(),sourceDocumentId:z.string().min(1),url:z.url(),frameDocumentId:z.string().optional(),captureJob:z.string().optional(),phase:z.enum(['picker','capturing','editor']).optional()});
type Session=z.infer<typeof sessionSchema>;
const key=(id:number)=>'chirp:inpage:'+id;
export const inpageMessageSchema=z.discriminatedUnion('type',[
 z.strictObject({type:z.literal('INPAGE_CAPTURE'),nonce,choice:captureChoiceSchema}),
 z.strictObject({type:z.literal('INPAGE_CANCEL_CAPTURE'),nonce}),
 z.strictObject({type:z.literal('INPAGE_BOOT'),nonce}),z.strictObject({type:z.literal('INPAGE_CLOSE'),nonce}),z.strictObject({type:z.literal('INPAGE_SETTINGS'),nonce}),
 z.strictObject({type:z.literal('INPAGE_DESTINATIONS'),nonce,cursor:z.string().min(1).max(256).optional()}),
 z.strictObject({type:z.literal('INPAGE_INSPECT'),nonce,dataSourceId:z.uuid()}),
 z.strictObject({type:z.literal('INPAGE_CHOOSE'),nonce,chirpId:z.string().regex(/^[A-Za-z0-9_-]{16,32}$/),destination:selectedDestinationSchema,remember:z.boolean()})
]);
export function allowedPage(raw:string|undefined){try{const u=new URL(raw??'');return ['http:','https:'].includes(u.protocol)&&!['chromewebstore.google.com','chrome.google.com'].includes(u.hostname);}catch{return false;}}
export async function pageSession(tabId:number){const value=(await browser.storage.session.get(key(tabId)))[key(tabId)];return value?sessionSchema.parse(value):null;}
export async function verifySource(s:Session,exact=true){const [r]=await browser.scripting.executeScript({target:{tabId:s.tabId,documentIds:[s.sourceDocumentId]},func:sourcePageProbe});if(r?.documentId!==s.sourceDocumentId||(!r.result?.url||(exact?r.result.url!==s.url:new URL(r.result.url).origin!==new URL(s.url).origin)))throw Error('The source page changed. Your saved report is kept. Open Chirp again.');}
export async function closePage(s:Session){await browser.storage.session.remove(key(s.tabId));await browser.tabs.sendMessage(s.tabId,{type:'CHIRP_HOST_CLOSE',nonce:s.nonce},{documentId:s.sourceDocumentId}).catch(()=>undefined);}
export async function openInPage(){
 const [tab]=await browser.tabs.query({active:true,currentWindow:true});
 if(tab?.id===undefined||tab.windowId===undefined||!allowedPage(tab.url)){
  await browser.notifications.create({type:'basic',iconUrl:browser.runtime.getURL('/icons/128.png'),title:'Chirp',message:'Chirp can’t capture this page.'});return;
 }
 if(!browser.runtime.getManifest().permissions?.includes('scripting'))throw Error('Reload the approved in-page extension build.');
 const prior=await pageSession(tab.id);if(prior){try{await verifySource(prior,false);const [focused]=await browser.scripting.executeScript({target:{tabId:tab.id,documentIds:[prior.sourceDocumentId]},func:focusInPageHost,args:[prior.nonce]});if(focused?.result)return;}catch{}await closePage(prior);}
 const [probe]=await browser.scripting.executeScript({target:{tabId:tab.id,frameIds:[0]},func:sourcePageProbe});
 if(!probe?.documentId||probe.result?.url!==tab.url)throw Error('The source page changed. Open Chirp again.');
 const s:Session={nonce:randomOpaque(),tabId:tab.id,sourceDocumentId:probe.documentId,url:tab.url!};
 const connected=await getConnection();const previous=await readProof(tab.id);
 s.phase=connected&&previous&&previous.state!=='sent'?'editor':'picker';
 if(previous&&previous.state!=='sent'&&connected&&!samePerson(previous.identity,connected.session))throw Error('Reconnect with the person who captured the saved report.');
 await verifySource(s);await browser.storage.session.set({[key(tab.id)]:s});
 try{await browser.scripting.executeScript({target:{tabId:tab.id,documentIds:[s.sourceDocumentId]},func:mountInPageHost,args:[browser.runtime.getURL('/inpage.html')+'?nonce='+s.nonce,s.nonce]});}catch(error){await browser.storage.session.remove(key(tab.id));throw error;}
}
export async function authorizedFrame(sender:any,bind=false):Promise<Session|null>{
 if(sender.id!==browser.runtime.id||!Number.isInteger(sender.tab?.id)||!sender.frameId||!sender.documentId)return null;
 const s=await pageSession(sender.tab.id);if(!s||sender.url!==browser.runtime.getURL('/inpage.html')+'?nonce='+s.nonce)return null;
 const own=new URL(browser.runtime.getURL('/')),origin=own.protocol+'//'+own.host;if(sender.origin!==origin)return null;
 if(s.frameDocumentId&&s.frameDocumentId!==sender.documentId||!s.frameDocumentId&&!bind)return null;
 await verifySource(s,false);if(!s.frameDocumentId){s.frameDocumentId=sender.documentId;await browser.storage.session.set({[key(s.tabId)]:s});}return s;
}
export async function handleInPage(raw:unknown,sender:any){
 const m=inpageMessageSchema.parse(raw);if(m.type==='INPAGE_CANCEL_CAPTURE')throw Error('Use the cancellation route.');const s=await authorizedFrame(sender,m.type==='INPAGE_BOOT');if(!s||m.nonce!==s.nonce)throw Error('Open Chirp from the toolbar on this page.');
 if(m.type==='INPAGE_CAPTURE'){
  const connection=await getConnection(),old=await readProof(s.tabId);if(!connection)throw Error('Connect to Notion before capturing.');if(old&&old.state!=='sent')throw Error('An unfinished report is saved. Reopen it before another capture.');
  const job=randomOpaque();await browser.storage.session.set({[key(s.tabId)]:{...s,captureJob:job,phase:'capturing'}});
  async function check(){const current=await pageSession(s!.tabId);if(current?.nonce!==s!.nonce||current.captureJob!==job)throw Error('Capture canceled.');const [active]=await browser.tabs.query({active:true,currentWindow:true});if(active?.id!==s!.tabId||active.windowId===undefined)throw Error('The active tab changed.');await verifySource(s!);return active;}
  try{const active=await check();await captureProof({tabId:s.tabId,verify:async()=>{await check();},media:()=>capturePixels({tabId:s.tabId,windowId:active.windowId!,documentId:s.sourceDocumentId,job,check:async()=>{await check();}},m.choice),commit:async draft=>{
    await navigator.locks.request('chirp-capture-finalize',async()=>{await check();await writeProof(draft);const current=await pageSession(s.tabId);if(current?.captureJob===job){const {captureJob:_,...rest}=current;await browser.storage.session.set({[key(s.tabId)]:rest});}});
   }});return {ok:true};
  }finally{await navigator.locks.request('chirp-capture-finalize',async()=>{const current=await pageSession(s.tabId);if(current?.captureJob===job){const {captureJob:_,...rest}=current;await browser.storage.session.set({[key(s.tabId)]:{...rest,phase:'picker'}});}});}
 }
 if(m.type==='INPAGE_CLOSE'){await closePage(s);return {ok:true};}
 if(m.type==='INPAGE_SETTINGS'){await closePage(s);await browser.runtime.openOptionsPage();return {ok:true};}
 if(m.type==='INPAGE_BOOT'&&s.captureJob){await browser.scripting.executeScript({target:{tabId:s.tabId,documentIds:[s.sourceDocumentId]},func:controlCapturePage,args:[s.captureJob,'finish',0]}).catch(()=>undefined);const {captureJob:_,...rest}=s;await browser.storage.session.set({[key(s.tabId)]:rest});}
 const c=await getConnection(),draft=await readProof(s.tabId);
 const currentUrl=new URL(s.url);currentUrl.search='';currentUrl.hash='';currentUrl.username='';currentUrl.password='';
 const owned=draft&&draft.state!=='sent'&&c&&samePerson(draft.identity,c.session)?draft:null;
 if(m.type==='INPAGE_BOOT'){const current=await pageSession(s.tabId);if(current)await browser.storage.session.set({[key(s.tabId)]:{...current,phase:owned?'editor':'picker'}});return {ok:true,connected:Boolean(c),needsCapture:Boolean(c&&!owned),target:owned?{tabId:s.tabId,chirpId:owned.request.chirpId}:null,requiresDestination:owned?.requiresDestination??false,capturedUrl:owned?.request.page.url??'',capturedElsewhere:Boolean(owned&&owned.request.page.url!==currentUrl.href)};}
 if(!c||!draft||!samePerson(draft.identity,c.session))throw Error('Connect to Notion with the person who captured this report.');
 const notion=await metadataNotion(c.session);
 if(m.type==='INPAGE_DESTINATIONS'){const {listDestinations}=await import('@chirp/shared/notion-destinations');return {ok:true,catalog:await listDestinations(notion,m.cursor)};}
 if(m.type==='INPAGE_INSPECT')return {ok:true,review:await inspectSetupSource(notion,m.dataSourceId)};
 if(draft.request.chirpId!==m.chirpId||draft.state!=='draft'||draft.requestFrozen)throw Error('This saved report changed or is locked. Reopen it.');
 const review=await inspectSetupSource(notion,m.destination.dataSourceId);if(!review.compatible||!review.projects.includes(m.destination.project))throw Error('Choose a compatible database and an available project.');
 if(m.remember){const domain=new URL(draft.request.page.url).hostname,catalog=await sharedMappings(c.session),prior=catalog.mappings.find(v=>v.domain===domain&&v.pathPrefix==='/');if(prior&&(prior.destination.dataSourceId!==m.destination.dataSourceId||prior.destination.project!==m.destination.project))throw Error('A teammate mapped this website. Reload Chirp or continue without saving a mapping.');if(!prior)await sharedMappings(c.session,{action:'save',domain,pathPrefix:'/',destination:m.destination,expectedRevision:0});}
 await verifySource(s,false);const current=await getConnection();if(!current||!samePerson(current.session,c.session))throw Error('The connected person changed. Your report is kept.');
 const revision=(draft.editor?.revision??0)+1;if(!Number.isSafeInteger(revision))throw Error('The report cannot accept another revision.');
 await writeProof({...draft,requiresDestination:false,request:{...draft.request,destinationVersion:1,destination:m.destination},editor:{revision,fields:draft.editor?.fields??{title:draft.request.title,description:draft.request.description,priority:draft.request.priority}}});return {ok:true};
}

// Cancellation bypasses the long flow lock, but serializes against the atomic draft commit.
export async function cancelInPageCapture(raw:unknown,sender:any){
 const m=inpageMessageSchema.parse(raw);if(m.type!=='INPAGE_CANCEL_CAPTURE')throw Error('Invalid cancel action.');
 return navigator.locks.request('chirp-capture-finalize',async()=>{
  let s=await authorizedFrame(sender);
  if(!s&&sender.id===browser.runtime.id&&sender.frameId===0&&Number.isInteger(sender.tab?.id)){
   const candidate=await pageSession(sender.tab.id);if(candidate&&candidate.sourceDocumentId===sender.documentId){await verifySource(candidate);s=candidate;}
  }
  if(!s||m.nonce!==s.nonce||s.phase==='editor')throw Error('This capture session changed.');await closePage(s);return {ok:true};
 });
}
