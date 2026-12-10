import { z } from 'zod';
import { sha256 } from '@chirp/shared/auth';
import { type NotionClient, AuthFailure, NotionFailure } from '@chirp/shared/notion';
import { readDestination, assertDestination } from '@chirp/shared/notion-destinations';
import { workspacePerson } from '@chirp/shared/database-people';
import { existingPage, receipt, pageBody, contextFile } from '@chirp/shared/notion-report';
import { ATTACHMENT_PART_BYTES,ATTACHMENT_SINGLE_BYTES,attachmentManifest } from '@chirp/shared/attachments';
import { readAttachment,openProofDatabase } from './local-attachments';
import { directControl,directNotion } from './direct-notion';
import type { ProofDraft } from './proof-store';
const fileState=z.object({digest:z.string(),uploadId:z.uuid().optional(),expiresAt:z.number(),parts:z.array(z.number().int().positive()),inflight:z.number().int().positive().nullable(),complete:z.boolean()});
const progressSchema=z.object({id:z.string(),hash:z.string(),retryAt:z.number(),files:z.record(z.string(),fileState)});
type Progress=z.infer<typeof progressSchema>;
async function read(id:string){const db=await openProofDatabase();try{return await new Promise<Progress|undefined>((ok,bad)=>{const r=db.transaction('direct').objectStore('direct').get(id);r.onsuccess=()=>{try{ok(r.result?progressSchema.parse(r.result):undefined);}catch{bad(Error('Could not read saved upload progress.'));}};r.onerror=()=>bad(Error('Could not read saved upload progress.'));});}finally{db.close();}}
async function write(p:Progress){const db=await openProofDatabase();try{await new Promise<void>((ok,bad)=>{const tx=db.transaction('direct','readwrite');tx.objectStore('direct').put(p);tx.oncomplete=()=>ok();tx.onerror=tx.onabort=()=>bad(Error('Could not save upload progress.'));});}finally{db.close();}}
interface FileInput {id:string;name:string;type:string;blob:Blob;parts:string[]}
async function upload(notion:NotionClient,progress:Progress,file:FileInput){
 const digest=await sha256(attachmentManifest({name:file.name,contentType:file.type,bytes:file.blob.size,parts:file.parts}));
 let saved=progress.files[file.id];if(saved&&saved.digest!==digest)throw Error('Could not verify the frozen upload.');
 if(!saved||saved.inflight!==null||saved.expiresAt<=Date.now())saved=progress.files[file.id]={digest,expiresAt:0,parts:[],inflight:null,complete:false};
 if(!saved.uploadId){const created=z.object({id:z.uuid(),expiry_time:z.iso.datetime({offset:true})}).parse(await notion('/file_uploads','POST',{filename:file.name,content_type:file.type,mode:file.parts.length===1?'single_part':'multi_part',...(file.parts.length>1?{number_of_parts:file.parts.length}:{})}));saved.uploadId=created.id;saved.expiresAt=Date.parse(created.expiry_time)-60000;if(saved.expiresAt<=Date.now())throw new NotionFailure(502);await write(progress);}
 const size=file.blob.size<=ATTACHMENT_SINGLE_BYTES?Math.max(1,file.blob.size):ATTACHMENT_PART_BYTES;
 for(let i=0;i<file.parts.length;i++)if(!saved.parts.includes(i+1)){
  const chunk=file.blob.slice(i*size,Math.min(file.blob.size,(i+1)*size),file.type);if(await sha256(new Uint8Array(await chunk.arrayBuffer()))!==file.parts[i])throw Error('Could not verify the saved file bytes.');
  const data=new FormData();data.set('file',chunk,file.name);if(file.parts.length>1)data.set('part_number',String(i+1));
  saved.inflight=i+1;await write(progress);
  try{const result=z.object({id:z.uuid(),status:z.enum(['pending','uploaded'])}).parse(await notion(`/file_uploads/${saved.uploadId}/send`,'POST',data));if(result.id!==saved.uploadId||file.parts.length===1&&result.status!=='uploaded')throw new NotionFailure(502,true);saved.parts.push(i+1);saved.inflight=null;saved.complete=file.parts.length===1;await write(progress);}
  catch(e){if(e instanceof AuthFailure||e instanceof NotionFailure&&!e.uncertain){saved.inflight=null;await write(progress);}throw e;}
 }
 if(!saved.complete){const current=z.object({id:z.uuid(),status:z.string()}).parse(await notion('/file_uploads/'+saved.uploadId));if(current.id!==saved.uploadId)throw new NotionFailure(502);if(['expired','failed'].includes(current.status)){saved.expiresAt=0;await write(progress);throw new NotionFailure(503);}if(current.status!=='uploaded'){const result=z.object({id:z.uuid(),status:z.literal('uploaded')}).parse(await notion(`/file_uploads/${saved.uploadId}/complete`,'POST'));if(result.id!==saved.uploadId)throw new NotionFailure(502);}saved.complete=true;await write(progress);}
 return saved.uploadId;
}
export async function sendDirect(draft:ProofDraft):Promise<string>{
 const report=draft.request,identity=draft.identity,hash=await sha256(JSON.stringify(report)),reservation={chirpId:report.chirpId,dataSourceId:report.destination.dataSourceId,hash};
 let progress=await read(report.chirpId);if(progress&&progress.hash!==hash)throw Error('Could not verify the frozen report.');progress??={id:report.chirpId,hash,retryAt:0,files:{}};
 const p=progress;await write(p);
 const clock={get retryAt(){return p.retryAt;},set retryAt(v:number){p.retryAt=v;},save:()=>write(p)};
 const notion=directNotion(identity,clock);
 // These readonly checks are independent. Each request still obtains a fresh queued permit.
 // Wait for every settlement before leaving the attempt, including failures, so no metadata read
 // or backoff persistence can outlive the send lock or race the next retry's progress.
 const [schema,...people]=await Promise.allSettled([
  (async()=>{const info=await readDestination(notion,report.destination.dataSourceId);assertDestination(info,report.destination.project,report);return info;})(),
  workspacePerson(notion,identity.notionUserId),
  ...(report.assigneeId&&report.assigneeId!==identity.notionUserId?[workspacePerson(notion,report.assigneeId)]:[]),
 ] as const);
 if(schema.status==='rejected')throw schema.reason;
 for(const check of people)if(check.status==='rejected')throw check.reason;
 const info=schema.value;
 const slot=await directControl('reserve',reservation,identity);
 const finish=async(result:any)=>{if(!result.ok)throw Error('Could not confirm this card.');await directControl('receipt',{reservation,result},identity);return result.pageUrl as string;};
 const found=await existingPage(notion,identity,report);if(found)return finish(found);
 if(slot.state!=='prepared')throw Error('The card result is uncertain. Your report is saved. Retry to check again.');
 const outputs=report.transportVersion===2?[{id:report.screenshot.assetId,blob:draft.screenshot,name:'annotated.png'},{id:report.originalScreenshot.assetId,blob:draft.originalOutput!,name:'screenshot.png'}]:[{id:report.screenshot.assetId,blob:draft.screenshot,name:'screenshot.png'}];
 // At most two frozen PNG roles. Keep part uploads within each role sequential and retain
 // per-request queued authorization. Settle both before returning (even on failure), so no late
 // progress/backoff write can outlive the send lock or race Retry. Result order preserves roles.
 const screenshotFiles:FileInput[]=[];
 // Validate both local formats before either role can create an external upload.
 for(const file of outputs){const prefix=new Uint8Array(await file.blob.slice(0,24).arrayBuffer());if(prefix.length<24||![137,80,78,71,13,10,26,10].every((v,i)=>prefix[i]===v))throw Error('Could not verify the screenshot format.');screenshotFiles.push({...file,type:'image/png',parts:[await sha256(new Uint8Array(await file.blob.arrayBuffer()))]});}
 const screenshotUploads=await Promise.allSettled(screenshotFiles.map(file=>upload(notion,p,file)));
 const uploads:string[]=[];
 for(const result of screenshotUploads){if(result.status==='rejected')throw result.reason;uploads.push(result.value);}
 const extras=[];
 for(const reference of report.attachments??[]){const local=await readAttachment(reference.assetId);if(local.tabId!==draft.tabId||local.descriptor.chirpId!==report.chirpId||local.descriptor.digest!==reference.digest||(['name','contentType','bytes'] as const).some(k=>local.descriptor[k]!==reference[k]))throw Error('Could not verify a saved attachment.');const uploadId=await upload(notion,p,{id:reference.assetId,name:reference.name,type:reference.contentType,blob:local.blob,parts:local.descriptor.parts});extras.push({reference,uploadId});}
 const context=new Blob([JSON.stringify(contextFile(report,identity))],{type:'application/json'});const contextId=await upload(notion,p,{id:'context',name:'chirp-context.json',type:'application/json',blob:context,parts:[await sha256(new Uint8Array(await context.arrayBuffer()))]});
 const appeared=await existingPage(notion,identity,report);if(appeared)return finish(appeared);
 const claim={...reservation,attempt:crypto.randomUUID()};
 await directControl('claim',claim,identity);
 let created:unknown;
 try{created=await notion('/pages','POST',pageBody(report,identity,uploads[0]!,contextId,info.statusType!,uploads[1]??uploads[0]!,info.editable,extras));}
 catch(error){if(error instanceof AuthFailure||error instanceof NotionFailure&&!error.uncertain)await directControl('release',claim,identity).catch(()=>undefined);throw error;}
 // A receipt/validation/storage failure occurs AFTER a possible create. Never release that claim.
 return finish(receipt(created,report,identity));
}
