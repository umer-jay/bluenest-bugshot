import { beforeEach,it,expect,vi } from 'vitest';
import worker from '../src/index';
import { encryptTokens } from '../src/auth-crypto';
import { attachmentManifest,ATTACHMENT_PART_BYTES,ATTACHMENT_SINGLE_BYTES } from '@chirp/shared/attachments';
import { sha256 } from '@chirp/shared/auth';
import { bindings,databaseHooks,seedSession,connectionId,generation,workspaceId,credential,request } from './helpers';
databaseHooks();
const env={...bindings,SCREENSHOT_SEND_ENABLED:'phase0-proof',PROOF_WORKSPACE_ID:workspaceId,PROOF_DATA_SOURCE_ID:'11111111-1111-4111-8111-111111111111',PROOF_PROJECT:'Test'};
const id='77777777-7777-4777-8777-777777777777',chirpId='c'.repeat(32);
beforeEach(async()=>{await seedSession();await bindings.AUTH_DB.prepare('UPDATE connections SET token_pair=? WHERE id=?').bind(await encryptTokens({access_token:'synthetic-access',refresh_token:'synthetic-refresh'},`${connectionId}:${generation}`,bindings),connectionId).run();});
async function descriptor(bytes:Uint8Array<ArrayBuffer>,name='résumé.txt',type='text/plain'){
 const partSize=bytes.length<=ATTACHMENT_SINGLE_BYTES?Math.max(1,bytes.length):ATTACHMENT_PART_BYTES;const parts=[];for(let i=0;i<Math.max(1,bytes.length);i+=partSize)parts.push(await sha256(bytes.slice(i,i+partSize)));
 const v={assetId:id,chirpId,name,contentType:type,bytes:bytes.length,parts};return {...v,digest:await sha256(attachmentManifest(v))};
}
function provider(){const files=new Map<string,{mode:string;expected:number;parts:Map<number,Uint8Array<ArrayBuffer>>;status:string}>();let failPart=false;let completeLost=false;let creates=0;
 const spy=vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
  await bindings.AUTH_DB.prepare('UPDATE notion_queue SET next_at=0').run();expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer synthetic-access');const path=new URL(String(url)).pathname;
  if(path==='/v1/file_uploads'){creates++;const v=JSON.parse(String(init?.body)),uploadId=crypto.randomUUID();files.set(uploadId,{mode:v.mode,expected:v.number_of_parts??1,parts:new Map(),status:'pending'});return Response.json({id:uploadId,expiry_time:new Date(Date.now()+3600000).toISOString()});}
  const uploadId=path.split('/')[3]!,file=files.get(uploadId)!;
  if(path.endsWith('/send')){if(failPart){failPart=false;return new Response('synthetic transient',{status:503});}const data=init!.body as FormData;const number=Number(data.get('part_number')??1);file.parts.set(number,new Uint8Array(await(data.get('file') as File).arrayBuffer()));if(file.mode==='single_part')file.status='uploaded';return Response.json({id:uploadId,status:file.status});}
  if(path.endsWith('/complete')){expect(file.parts.size).toBe(file.expected);file.status='uploaded';if(completeLost){completeLost=false;return new Response('lost complete reply',{status:503});}return Response.json({id:uploadId,status:'uploaded'});}
  return Response.json({id:uploadId,status:file.status});
 });return {files,spy,get creates(){return creates;},failNextPart(){failPart=true;},loseCompleteReply(){completeLost=true;}};
}
async function start(value:unknown){return worker.fetch(request('/v1/attachments/'+id,'POST',value,credential),env);}
async function part(bytes:Uint8Array<ArrayBuffer>,uploadId:string,number=1){return worker.fetch(new Request('https://local.test/v1/attachments/'+id+'/parts/'+number,{method:'PUT',headers:{Origin:bindings.EXTENSION_ORIGIN,Authorization:'Bearer '+credential,'X-Chirp-ID':chirpId,'X-Chirp-Upload':uploadId},body:bytes}),env);}
async function complete(uploadId:string){return worker.fetch(request('/v1/attachments/'+id+'/complete','POST',undefined,credential,{'X-Chirp-ID':chirpId,'X-Chirp-Upload':uploadId}),env);}
it('relays an exact single file and reuses a completed upload across retries',async()=>{
 const out=provider(),bytes=new TextEncoder().encode('Owned test attachment'),v=await descriptor(bytes),initial=await start(v);expect(initial.status).toBe(200);const state=await initial.json() as {uploadId:string};expect((await part(bytes,state.uploadId)).status).toBe(200);expect(await(await complete(state.uploadId)).json()).toMatchObject({complete:true});expect(await(await start(v)).json()).toMatchObject({uploadId:state.uploadId,complete:true,uploadedParts:[1]});expect(out.creates).toBe(1);expect(out.files.get(state.uploadId)!.parts.get(1)).toEqual(bytes);
});
it('binds filename, type, bytes and manifest to the owner, rejects changed bytes and stale generations',async()=>{
 const out=provider(),bytes=new TextEncoder().encode('immutable'),v=await descriptor(bytes);const state=await(await start(v)).json() as {uploadId:string};expect((await part(new TextEncoder().encode('different'),state.uploadId)).status).toBe(422);
 const renamed=await descriptor(bytes,'other.txt');expect((await start(renamed)).status).toBe(409);expect((await part(bytes,crypto.randomUUID())).status).toBe(409);expect(out.files.get(state.uploadId)!.parts.size).toBe(0);
});
it('uploads above20MiB in10MiB parts, reconciles a lost complete response, and preserves exact part bytes',async()=>{
 const out=provider(),bytes=new Uint8Array(21*1024*1024+13).fill(7),v=await descriptor(bytes,'large.pdf','application/pdf');expect(v.parts).toHaveLength(3);const state=await(await start(v)).json() as {uploadId:string};
 for(let i=0;i<3;i++)expect((await part(bytes.slice(i*ATTACHMENT_PART_BYTES,(i+1)*ATTACHMENT_PART_BYTES),state.uploadId,i+1)).status).toBe(200);
 out.loseCompleteReply();expect((await complete(state.uploadId)).status).toBe(503);expect((await complete(state.uploadId)).status).toBe(200);expect(out.creates).toBe(1);
 const sent=out.files.get(state.uploadId)!;expect(sent.mode).toBe('multi_part');for(let i=0;i<3;i++)expect(await sha256(sent.parts.get(i+1)!)).toBe(await sha256(bytes.slice(i*ATTACHMENT_PART_BYTES,(i+1)*ATTACHMENT_PART_BYTES)));
},15000);
it('starts a new generation after a failed part and rejects old generation writes',async()=>{
 const out=provider(),bytes=new TextEncoder().encode('retry'),v=await descriptor(bytes);const first=await(await start(v)).json() as {uploadId:string};out.failNextPart();expect((await part(bytes,first.uploadId)).status).toBe(503);const next=await(await start(v)).json() as {uploadId:string};expect(next.uploadId).not.toBe(first.uploadId);expect((await part(bytes,first.uploadId)).status).toBe(409);expect((await part(bytes,next.uploadId)).status).toBe(200);expect(out.creates).toBe(2);
});
it('denies unauthenticated and wrong-workspace uploads and incomplete files cannot complete',async()=>{
 const out=provider(),v=await descriptor(new TextEncoder().encode('pending'));expect((await worker.fetch(request('/v1/attachments/'+id,'POST',v),env)).status).toBe(401);const s=await(await start(v)).json() as {uploadId:string};expect((await complete(s.uploadId)).status).toBe(422);
 await bindings.AUTH_DB.prepare("UPDATE connections SET workspace_id='88888888-8888-4888-8888-888888888888'").run();expect((await start(v)).status).toBe(403);expect(out.creates).toBe(1);
});
it('rejects oversized part bodies without forwarding file content',async()=>{
 const out=provider(),bytes=new TextEncoder().encode('a'),v=await descriptor(bytes);const s=await(await start(v)).json() as {uploadId:string};expect((await part(new Uint8Array(2),s.uploadId)).status).toBe(413);expect(out.files.get(s.uploadId)!.parts.size).toBe(0);
});
it('abandons an unconfirmed in-flight part rather than resending it to an unknown provider state',async()=>{
 const out=provider(),bytes=new TextEncoder().encode('interrupted'),v=await descriptor(bytes);const first=await(await start(v)).json() as {uploadId:string};
 await bindings.AUTH_DB.prepare('UPDATE attachment_assets SET inflight_part=1 WHERE id=?').bind(id).run();const next=await(await start(v)).json() as {uploadId:string};expect(next.uploadId).not.toBe(first.uploadId);expect((await part(bytes,first.uploadId)).status).toBe(409);expect(out.creates).toBe(2);
});
