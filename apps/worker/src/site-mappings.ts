import { slackConfiguration } from './slack-access';
import { slackMappingCatalog } from './slack-mappings';
import { mappingCatalogSchema,mappingWriteSchema } from '@chirp/shared/site-mappings';
import { AuthFailure } from './auth';
import { proofDestination } from './screenshot-send';
import type { Env,Session } from './session';
// Tombstones preserve revisions across delete/recreate, preventing an old window from overwriting.
export async function siteMappings(request:Request,env:Env,session:Session,headers:Headers){
 proofDestination(env,session);
 // Chrome extension GET may omit Origin; session auth still gates every read. Writes require it.
 if((request.method==='POST'||request.headers.has('Origin'))&&request.headers.get('Origin')!==env.EXTENSION_ORIGIN)throw new AuthFailure(403,'ORIGIN_DENIED','An extension origin is required.');
 if(new URL(request.url).search)throw new AuthFailure(400,'INVALID_REQUEST','Site mappings take no query.');
 const version=request.headers.get('X-Chirp-Mapping-Version');
 if(version!==null&&(version!=='2'||request.method!=='GET'))throw new AuthFailure(400,'INVALID_REQUEST','Check the mapping version.');
 if(version==='2'&&env.SLACK_DIRECTORY_ENABLED==='1'){const config=slackConfiguration(env);if(config.workspaceId===session.workspaceId)return Response.json(await slackMappingCatalog(env,session),{headers});}
 if(request.method==='POST'){
  if(request.headers.get('Content-Type')?.split(';')[0]?.trim()!=='application/json')throw new AuthFailure(415,'INVALID_REQUEST','Send mapping details as JSON.');
  const reader=request.body?.getReader();let bytes=new Uint8Array(0);
  if(reader)try{while(true){const v=await reader.read();if(v.done)break;if(bytes.length+v.value.length>4096){await reader.cancel();throw new AuthFailure(413,'PAYLOAD_TOO_LARGE','Mapping details are too large.');}const next=new Uint8Array(bytes.length+v.value.length);next.set(bytes);next.set(v.value,bytes.length);bytes=next;}}finally{reader.releaseLock();}
  let raw;try{raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new AuthFailure(400,'INVALID_REQUEST','Check the mapping details.');}
  const parsed=mappingWriteSchema.safeParse(raw);if(!parsed.success)throw new AuthFailure(422,'INVALID_REQUEST','Check the domain, path, database and project.');const v=parsed.data;
  let changed;
  if(v.action==='remove')changed=await env.AUTH_DB.prepare('UPDATE site_mappings SET deleted=1,revision=revision+1 WHERE workspace_id=? AND domain=? AND path_prefix=? AND revision=? AND deleted=0 RETURNING revision').bind(session.workspaceId,v.domain,v.pathPrefix,v.expectedRevision).first();
  else if(v.expectedRevision===0)changed=await env.AUTH_DB.prepare(`INSERT INTO site_mappings(workspace_id,domain,path_prefix,data_source_id,project) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM site_mappings WHERE workspace_id=?)<200 ON CONFLICT(workspace_id,domain,path_prefix) DO UPDATE SET data_source_id=excluded.data_source_id,project=excluded.project,deleted=0,revision=site_mappings.revision+1 WHERE site_mappings.deleted=1 RETURNING revision`).bind(session.workspaceId,v.domain,v.pathPrefix,v.destination.dataSourceId,v.destination.project,session.workspaceId).first();
  else changed=await env.AUTH_DB.prepare('UPDATE site_mappings SET data_source_id=?,project=?,revision=revision+1 WHERE workspace_id=? AND domain=? AND path_prefix=? AND revision=? AND deleted=0 RETURNING revision').bind(v.destination.dataSourceId,v.destination.project,session.workspaceId,v.domain,v.pathPrefix,v.expectedRevision).first();
  if(!changed)throw new AuthFailure(409,'INVALID_REQUEST','This mapping changed or the 200-site limit was reached. Reload site mappings before trying again.');
 }
 const rows=await env.AUTH_DB.prepare('SELECT domain,path_prefix AS pathPrefix,data_source_id AS dataSourceId,project,revision FROM site_mappings WHERE workspace_id=? AND deleted=0 ORDER BY domain,path_prefix LIMIT 200').bind(session.workspaceId).all<{domain:string;pathPrefix:string;dataSourceId:string;project:string;revision:number}>();
 return Response.json(mappingCatalogSchema.parse({workspaceId:session.workspaceId,mappings:rows.results.map(({dataSourceId,project,...r})=>({...r,destination:{dataSourceId,project}}))}),{headers});
}
