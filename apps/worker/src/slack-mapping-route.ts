import { AuthFailure } from './auth';
import { requireSlackWorkspace } from './slack-access';
import { saveVerifiedSlackMapping,slackMappingCatalog } from './slack-mappings';
import { slackFailureResponse } from './slack-route';
import type { Env,Session } from './session';

export async function slackMappingsRoute(request:Request,env:Env,session:Session,headers:Headers){
 requireSlackWorkspace(env,session);
 if(new URL(request.url).search)throw new AuthFailure(400,'INVALID_REQUEST','Slack mappings take no query.');
 // Native extension GET may omit Origin. Writes must carry the exact trusted extension origin.
 if(request.method==='POST'&&request.headers.get('Origin')!==env.EXTENSION_ORIGIN)
  throw new AuthFailure(403,'ORIGIN_DENIED','An extension origin is required.');
 try{
  if(request.method==='POST'){
   if(request.headers.get('Content-Type')?.split(';')[0]?.trim()!=='application/json')throw new AuthFailure(415,'INVALID_REQUEST','Send channel selection as JSON.');
   const reader=request.body?.getReader();const chunks:Uint8Array[]=[];let size=0;
   if(reader)try{while(true){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;if(size>4096){await reader.cancel();throw new AuthFailure(413,'PAYLOAD_TOO_LARGE','Channel selection is too large.');}chunks.push(next.value);}}finally{reader.releaseLock();}
   const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
   let value:unknown;try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new AuthFailure(400,'INVALID_REQUEST','Check the channel selection.');}
   await saveVerifiedSlackMapping(env,session,value);
  }
  return Response.json(await slackMappingCatalog(env,session),{headers});
 }catch(error){return slackFailureResponse(error,headers);}
}
