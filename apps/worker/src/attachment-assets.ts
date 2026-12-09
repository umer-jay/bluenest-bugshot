import { z } from 'zod';
import { attachmentDescriptorSchema,attachmentManifest,attachmentStateSchema,ATTACHMENT_PART_BYTES,ATTACHMENT_SINGLE_BYTES,type AttachmentReference,type AttachmentDescriptor } from '@chirp/shared/attachments';
import { sha256 } from '@chirp/shared/auth';
import { AuthFailure } from './auth';
import { createNotionClient,NotionFailure } from './notion';
import type { Env,Session } from './session';
interface Row {id:string;connection_id:string;chirp_id:string;descriptor:string;digest:string;upload_id:string;expires_at:number;complete:number;uploaded_parts:string;inflight_part:number|null;lease:string|null;lease_expires:number|null}
const uuid=z.uuid();
const fail=(message:string,status=409):never=>{throw new AuthFailure(status,'INVALID_REQUEST',message);};
async function read(env:Env,session:Session,id:string){const row=await env.AUTH_DB.prepare('SELECT * FROM attachment_assets WHERE id=?').bind(id).first<Row>();if(!row||row.connection_id!==session.connectionId)fail('Could not verify this saved attachment.');return row!;}
async function lock(env:Env,row:Row){const token=crypto.randomUUID();const got=await env.AUTH_DB.prepare('UPDATE attachment_assets SET lease=?,lease_expires=? WHERE id=? AND (lease IS NULL OR lease_expires<?) RETURNING id').bind(token,Date.now()+30000,row.id,Date.now()).first();if(!got)throw new AuthFailure(503,'UNAVAILABLE','Could not finish the attachment upload yet. Retry with the saved files.');return token;}
async function unlock(env:Env,id:string,token:string){await env.AUTH_DB.prepare('UPDATE attachment_assets SET lease=NULL,lease_expires=NULL WHERE id=? AND lease=?').bind(id,token).run();}
function state(row:Row){return attachmentStateSchema.parse({assetId:row.id,uploadId:row.upload_id,uploadedParts:JSON.parse(row.uploaded_parts),complete:row.complete===1});}
export async function startAttachment(env:Env,session:Session,id:string,input:unknown){
 const v=attachmentDescriptorSchema.parse(input);if(v.assetId!==id||await sha256(attachmentManifest(v))!==v.digest)fail('Could not verify the attachment manifest.',422);
 const encoded=JSON.stringify(v);
 await env.AUTH_DB.prepare("INSERT INTO attachment_assets(id,connection_id,chirp_id,descriptor,digest) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING").bind(id,session.connectionId,v.chirpId,encoded,v.digest).run();
 let row=await read(env,session,id);if(row.chirp_id!==v.chirpId||row.descriptor!==encoded)fail('This attachment ID belongs to another file.');
 const token=await lock(env,row);
 try{
  row=await read(env,session,id);
  if(!uuid.safeParse(row.upload_id).success||row.expires_at<=Date.now()||row.inflight_part!==null){
   const created=z.object({id:uuid,expiry_time:z.iso.datetime({offset:true})}).parse(await createNotionClient(env,session)('/file_uploads','POST',{mode:v.parts.length===1?'single_part':'multi_part',filename:v.name,content_type:v.contentType,...(v.parts.length>1?{number_of_parts:v.parts.length}:{})}));
   const expiry=Date.parse(created.expiry_time)-60000;if(expiry<=Date.now())throw new NotionFailure(502);
   await env.AUTH_DB.prepare("UPDATE attachment_assets SET upload_id=?,expires_at=?,complete=0,uploaded_parts='[]',inflight_part=NULL WHERE id=? AND lease=?").bind(created.id,expiry,id,token).run();row=await read(env,session,id);
  }return state(row);
 }finally{await unlock(env,id,token);}
}
async function bodyBytes(request:Request,limit:number){if(!request.body)fail('An attachment part is required.',400);const reader=request.body!.getReader();const pieces:Uint8Array[]=[];let size=0;try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();fail('Attachment part exceeds its declared size.',413);}pieces.push(value);}}finally{reader.releaseLock();}const bytes=new Uint8Array(size);let offset=0;for(const piece of pieces){bytes.set(piece,offset);offset+=piece.byteLength;}return bytes;}
function generation(row:Row,request:Request){if(row.upload_id!==request.headers.get('X-Chirp-Upload')||row.chirp_id!==request.headers.get('X-Chirp-ID')||row.expires_at<=Date.now())fail('Could not resume this attachment upload. Retry the saved files.');}
export async function uploadAttachmentPart(request:Request,env:Env,session:Session,id:string,part:number){
 let row=await read(env,session,id);generation(row,request);const v=attachmentDescriptorSchema.parse(JSON.parse(row.descriptor));if(!Number.isSafeInteger(part)||part<1||part>v.parts.length)fail('Invalid attachment part.',400);
 const expected=v.parts.length===1?v.bytes:Math.min(ATTACHMENT_PART_BYTES,v.bytes-(part-1)*ATTACHMENT_PART_BYTES);
 const bytes=await bodyBytes(request,expected);if(bytes.length!==expected||await sha256(bytes)!==v.parts[part-1])fail('Attachment bytes changed. Your local file is kept.',422);
 const token=await lock(env,row);
 try{
  row=await read(env,session,id);generation(row,request);const sent=z.array(z.number().int().positive()).parse(JSON.parse(row.uploaded_parts));
  if(!sent.includes(part)){
   await env.AUTH_DB.prepare('UPDATE attachment_assets SET inflight_part=? WHERE id=? AND lease=?').bind(part,id,token).run();
   const data=new FormData();data.set('file',new File([bytes],v.name,{type:v.contentType}));if(v.parts.length>1)data.set('part_number',String(part));
   try{
    const result=z.object({id:uuid,status:z.enum(['pending','uploaded'])}).parse(await createNotionClient(env,session)(`/file_uploads/${row.upload_id}/send`,'POST',data));
    if(result.id!==row.upload_id||(v.parts.length===1&&result.status!=='uploaded'))throw new NotionFailure(502);
   }catch(error){
    // An ambiguous part must not be resent into an unknown provider state. A new generation
    // replays the immutable local parts; an unattached abandoned upload expires at Notion.
    await env.AUTH_DB.prepare('UPDATE attachment_assets SET expires_at=0 WHERE id=? AND lease=?').bind(id,token).run();throw error;
   }
   sent.push(part);await env.AUTH_DB.prepare('UPDATE attachment_assets SET uploaded_parts=?,complete=?,inflight_part=NULL WHERE id=? AND lease=?').bind(JSON.stringify(sent.sort((a,b)=>a-b)),v.parts.length===1?1:0,id,token).run();
  }return state(await read(env,session,id));
 }finally{await unlock(env,id,token);}
}
export async function completeAttachment(request:Request,env:Env,session:Session,id:string){
 let row=await read(env,session,id);generation(row,request);const token=await lock(env,row);
 try{
  row=await read(env,session,id);generation(row,request);const v=attachmentDescriptorSchema.parse(JSON.parse(row.descriptor));const parts=z.array(z.number().int().positive()).parse(JSON.parse(row.uploaded_parts));
  if(!row.complete){
   if(v.parts.some((_,i)=>!parts.includes(i+1)))fail('Upload every saved attachment part before completing.',422);
   const notion=createNotionClient(env,session);
   // Retrieval reconciles a lost complete reply without completing or creating a card twice.
   const current=z.object({id:uuid,status:z.string()}).parse(await notion(`/file_uploads/${row.upload_id}`));if(current.id!==row.upload_id)throw new NotionFailure(502);
   if(current.status==='expired'||current.status==='failed'){await env.AUTH_DB.prepare('UPDATE attachment_assets SET expires_at=0 WHERE id=? AND lease=?').bind(id,token).run();throw new NotionFailure(503);}
   if(current.status!=='uploaded'){
    const completed=z.object({id:uuid,status:z.literal('uploaded')}).parse(await notion(`/file_uploads/${row.upload_id}/complete`,'POST'));
    if(completed.id!==row.upload_id)throw new NotionFailure(502);
   }
   await env.AUTH_DB.prepare('UPDATE attachment_assets SET complete=1 WHERE id=? AND lease=?').bind(id,token).run();
  }return state(await read(env,session,id));
 }finally{await unlock(env,id,token);}
}
export async function resolveAttachments(env:Env,session:Session,chirpId:string,refs:AttachmentReference[]){
 const result:{reference:AttachmentReference;uploadId:string}[]=[];
 for(const ref of refs){const row=await read(env,session,ref.assetId),descriptor=attachmentDescriptorSchema.parse(JSON.parse(row.descriptor));
  if(row.chirp_id!==chirpId||!row.complete||row.expires_at<=Date.now()||!uuid.safeParse(row.upload_id).success||ref.digest!==row.digest||(['assetId','name','contentType','bytes','digest'] as const).some(key=>ref[key]!==descriptor[key]))fail('Could not verify an attachment. Retry its saved upload.',422);
  result.push({reference:ref,uploadId:row.upload_id});
 }return result;
}
