import { z } from 'zod';
import { credentialSchema } from '@chirp/shared/auth';
import { sendResultSchema } from '@chirp/shared/send';
import { AuthFailure, NotionFailure } from '@chirp/shared/notion';
import { queue, tokenReader } from './notion';
import { refreshNotionToken } from './auth';
import { proofDestination } from './screenshot-send';
import type { Env, Session } from './session';

const rowInput=z.strictObject({chirpId:z.string().regex(/^[A-Za-z0-9_-]{16,32}$/),dataSourceId:z.uuid(),hash:credentialSchema});
const refreshInput=z.strictObject({fingerprint:credentialSchema});
interface Row {connection_id:string;request_hash:string;state:string;page_url:string|null}
const unavailable=()=>new AuthFailure(503,'UNAVAILABLE','Could not complete the direct send. Your saved report is kept. Retry.');
async function input(request:Request):Promise<unknown>{
 if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json'||!request.body)throw new AuthFailure(400,'INVALID_REQUEST','Invalid direct send metadata.');
 const reader=request.body.getReader();let bytes=new Uint8Array(0);
 try{while(true){const {done,value}=await reader.read();if(done)break;if(bytes.length+value.length>2048){await reader.cancel();throw new AuthFailure(413,'PAYLOAD_TOO_LARGE','Direct send metadata is too large.');}const next=new Uint8Array(bytes.length+value.length);next.set(bytes);next.set(value,bytes.length);bytes=next;}}finally{reader.releaseLock();}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new AuthFailure(400,'INVALID_REQUEST','Invalid direct send metadata.');}
}
export async function directSendRoute(request:Request,env:Env,session:Session,headers:Headers):Promise<Response>{
 if(env.DIRECT_SEND_ENABLED!=='1')throw new AuthFailure(404,'INVALID_REQUEST','Direct sending is not enabled. Your report is saved.');
 if(request.headers.get('Origin')!==env.EXTENSION_ORIGIN)throw new AuthFailure(403,'ORIGIN_DENIED','An extension origin is required.');
 headers.set('Pragma','no-cache');headers.set('Referrer-Policy','no-referrer');headers.set('X-Content-Type-Options','nosniff');
 const configured=proofDestination(env,session),path=new URL(request.url).pathname;
 if(new URL(request.url).search)throw new AuthFailure(400,'INVALID_REQUEST','Direct routes take no query.');
 const reply=(value:unknown)=>Response.json(value,{headers});
 if(path==='/v1/direct/access'){
  if(request.body){const reader=request.body.getReader();try{while(true){const v=await reader.read();if(v.done)break;if(v.value.length){await reader.cancel();throw new AuthFailure(400,'INVALID_REQUEST','Access takes no input.');}}}finally{reader.releaseLock();}}
  await queue(env);const accessToken=await tokenReader(env,session)();
  return reply({directVersion:1,accessToken,session:{workspaceId:session.workspaceId,notionUserId:session.notionUserId,workspaceName:session.workspaceName,personName:session.personName},...configured});
 }
 const raw=await input(request);
 if(path==='/v1/direct/refresh'){
  const {fingerprint}=refreshInput.parse(raw);
  // Compare under the refresh lease, so simultaneous late401s cannot rotate a new pair again.
  // This response releases no token; the next access request rechecks primary authorization.
  await refreshNotionToken(env,session,fingerprint);
  return reply({ok:true});
 }
 if(path==='/v1/direct/backoff'){
  const {delayMs}=z.strictObject({delayMs:z.number().int().min(1000).max(86400000)}).parse(raw);
  await env.AUTH_DB.prepare('UPDATE notion_queue SET next_at=MAX(next_at,?) WHERE integration_id=?').bind(Date.now()+delayMs,env.NOTION_CLIENT_ID).run();return reply({ok:true});
 }
 const attempt=path==='/v1/direct/claim'||path==='/v1/direct/release'?rowInput.extend({attempt:z.uuid()}).parse(raw).attempt:undefined;
 const base=path==='/v1/direct/receipt'?(raw as any)?.reservation:raw;
 const v=attempt?rowInput.parse({chirpId:(base as any).chirpId,dataSourceId:(base as any).dataSourceId,hash:(base as any).hash}):rowInput.parse(base);
 let row:Row|null;
 if(path==='/v1/direct/reserve'){
  row=await env.AUTH_DB.prepare("INSERT INTO chirp_sends(data_source_id,chirp_id,connection_id,request_hash,state) SELECT ?,?,?,?,'prepared' WHERE NOT EXISTS(SELECT 1 FROM chirp_sends WHERE chirp_id=? AND data_source_id<>?) ON CONFLICT DO NOTHING RETURNING connection_id,request_hash,state,page_url").bind(v.dataSourceId,v.chirpId,session.connectionId,v.hash,v.chirpId,v.dataSourceId).first<Row>();
 }else row=null;
 row??=await env.AUTH_DB.prepare('SELECT connection_id,request_hash,state,page_url FROM chirp_sends WHERE data_source_id=? AND chirp_id=?').bind(v.dataSourceId,v.chirpId).first<Row>();
 if(!row||row.connection_id!==session.connectionId||row.request_hash!==v.hash)throw new AuthFailure(409,'INVALID_REQUEST','This Chirp ID belongs to another saved report.');
 if(path==='/v1/direct/reserve')return reply({state:row.state,pageUrl:row.page_url});
 if(path==='/v1/direct/claim'){
  const claimed=await env.AUTH_DB.prepare("UPDATE chirp_sends SET state='creating',lease=? WHERE data_source_id=? AND chirp_id=? AND connection_id=? AND request_hash=? AND state='prepared' RETURNING chirp_id").bind(attempt,v.dataSourceId,v.chirpId,session.connectionId,v.hash).first();
  if(!claimed)throw unavailable();return reply({ok:true});
 }
 if(path==='/v1/direct/release'){
  // Called only for a definitive provider rejection. Never release transport/5xx uncertainty.
  await env.AUTH_DB.prepare("UPDATE chirp_sends SET state='prepared',lease=NULL WHERE data_source_id=? AND chirp_id=? AND connection_id=? AND request_hash=? AND state='creating' AND lease=?").bind(v.dataSourceId,v.chirpId,session.connectionId,v.hash,attempt).run();return reply({ok:true});
 }
 if(path==='/v1/direct/receipt'){
  const value=z.strictObject({reservation:rowInput,result:sendResultSchema}).parse(raw);
  if(!value.result.ok||value.result.chirpId!==v.chirpId)throw new NotionFailure(409);
  await env.AUTH_DB.prepare("UPDATE chirp_sends SET state='done',page_url=?,lease=NULL,lease_expires=NULL WHERE data_source_id=? AND chirp_id=? AND connection_id=? AND request_hash=?").bind(value.result.pageUrl,v.dataSourceId,v.chirpId,session.connectionId,v.hash).run();return reply(value.result);
 }
 throw new AuthFailure(404,'INVALID_REQUEST','Direct route not found.');
}
