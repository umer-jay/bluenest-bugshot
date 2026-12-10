import { z } from 'zod';
import { identitySchema, proofConfigSchema, samePerson, sha256, type Identity } from '@chirp/shared/auth';
import { AuthFailure, NotionFailure, type NotionClient } from '@chirp/shared/notion';
import { api, getConnection, restrictStorage } from './auth';
const permitSchema=proofConfigSchema.extend({directVersion:z.literal(1),accessToken:z.string().min(1).max(8192),session:identitySchema});
export interface DirectClock {retryAt:number;save():Promise<void>}
const reconnect=()=>new AuthFailure(401,'RECONNECT_REQUIRED','Reconnect with the person and workspace that captured this draft. Your report is saved.');
export async function directControl(path:string,input:unknown,identity:Identity):Promise<any>{
 const c=await getConnection();if(!c||!samePerson(c.session,identity))throw reconnect();
 const r=await api('/v1/direct/'+path,{method:'POST',...(input===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})},c.credential);
 if(r.status===401)throw reconnect();if(!r.ok)throw new NotionFailure(r.status);return r.json();
}
export function directNotion(identity:Identity,clock:DirectClock):NotionClient{
 return async(path,method='GET',body)=>{
  const receiptLookup=method==='POST'&&/^\/data_sources\/[a-fA-F0-9-]{36}\/query\?filter_properties=Reported%20by&filter_properties=Chirp%20ID$/.test(path);
  const people=method==='GET'&&/^\/users\?page_size=100(?:&start_cursor=[A-Za-z0-9%_.!~*'()-]+)?$/.test(path)&&path.length<=1100;
  const databasePeople=method==='POST'&&/^\/data_sources\/[a-fA-F0-9-]{36}\/query\?filter_properties=Assignee$/.test(path)||method==='GET'&&(/^\/pages\/[a-fA-F0-9-]{36}\?filter_properties=Assignee$/.test(path)||/^\/pages\/[a-fA-F0-9-]{36}\/properties\/[A-Za-z0-9%_.!~*'()-]+\?page_size=20(?:&start_cursor=[A-Za-z0-9%_.!~*'()-]+)?$/.test(path))&&path.length<=1500;
  const setup=method==='POST'&&path==='/databases'||method==='GET'&&/^\/databases\/[a-fA-F0-9-]{36}$/.test(path);
  if(!receiptLookup&&!databasePeople&&!setup&&!(path==='/search'&&method==='POST')&&!people&&!/^\/(?:data_sources|file_uploads|pages|users)(?:\/[a-fA-F0-9-]{36})?(?:\/(?:query|send|complete))?$/.test(path))throw new NotionFailure(400);
  async function run(){
   while(clock.retryAt>Date.now())await new Promise(r=>setTimeout(r,Math.min(30000,clock.retryAt-Date.now())));
   await restrictStorage();
   const c=await getConnection();if(!c||!samePerson(c.session,identity))throw reconnect();
   const response=await api('/v1/direct/access',{method:'POST'},c.credential);if(response.status===401)throw reconnect();if(!response.ok)throw new NotionFailure(response.status);
   const permit=permitSchema.parse(await response.json());if(!samePerson(permit.session,identity))throw reconnect();
   const current=await getConnection();if(!current||current.credential!==c.credential||!samePerson(current.session,identity))throw reconnect();
   const form=body instanceof FormData;
   try{return {response:await fetch('https://api.notion.com/v1'+path,{method,redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(60_000),headers:{Authorization:'Bearer '+permit.accessToken,'Notion-Version':'2026-12-01',...(body&&!form?{'Content-Type':'application/json'}:{})},...(body?{body:form?body:JSON.stringify(body)}:{})}),fingerprint:await sha256(permit.accessToken)};}catch{throw new NotionFailure(503,true);}
  }
  let result=await run();
  if(result.response.status===401){await result.response.body?.cancel();await directControl('refresh',{fingerprint:result.fingerprint},identity);result=await run();}
  const response=result.response;
  if(response.status===429){const raw=response.headers.get('Retry-After');const seconds=raw&&/^\d+(?:\.\d+)?$/.test(raw)?Number(raw):raw?Math.max(0,(Date.parse(raw)-Date.now())/1000):1;const delay=Math.max(1000,Number.isFinite(seconds)?seconds*1000:1000);clock.retryAt=Math.max(clock.retryAt,Date.now()+delay);await clock.save();await directControl('backoff',{delayMs:Math.min(86400000,Math.ceil(delay))},identity).catch(()=>undefined);}
  if(!response.ok){await response.body?.cancel();throw new NotionFailure(response.status,response.status>=500);}
  if(!response.body)throw new NotionFailure(502,true);
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>1024*1024){await reader.cancel();throw new NotionFailure(502,true);}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new NotionFailure(502,true);}
 };
}
