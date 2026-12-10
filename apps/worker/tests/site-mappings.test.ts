import {it,expect,vi} from 'vitest';
import worker from '../src/index';
import {bindings,databaseHooks,seedSession,credential,workspaceId,personId,request} from './helpers';
import {sessionKey,INACTIVITY_MS} from '../src/session';
databaseHooks();
const env={...bindings,SCREENSHOT_SEND_ENABLED:'phase0-proof',PROOF_WORKSPACE_ID:workspaceId,PROOF_DATA_SOURCE_ID:'11111111-1111-4111-8111-111111111111',PROOF_PROJECT:'QA'};
const input={action:'save',domain:'EXAMPLE.COM',pathPrefix:'/shop/',destination:{dataSourceId:env.PROOF_DATA_SOURCE_ID,project:'QA'},expectedRevision:0};
const call=(method='GET',body?:unknown,auth=credential,e=env)=>worker.fetch(request('/v1/site-mappings',method,body,auth),e);
async function secondPerson(){const connectionId=crypto.randomUUID(),generation=crypto.randomUUID(),key='b'.repeat(43);await bindings.AUTH_DB.prepare("INSERT INTO connections(id,workspace_id,notion_user_id,workspace_name,person_name,generation,status) VALUES(?,?,?,'Workspace','Teammate',?,'active')").bind(connectionId,workspaceId,crypto.randomUUID(),generation).run();await bindings.AUTH_DB.prepare('INSERT INTO sessions(credential_hash,connection_id,generation,last_used_at,expires_at) VALUES(?,?,?,?,?)').bind(await sessionKey(key),connectionId,generation,Date.now(),Date.now()+INACTIVITY_MS).run();return key;}
it('shares mappings immediately across real D1-authenticated teammate sessions with no provider requests',async()=>{
 await seedSession();const key=await secondPerson(),network=vi.spyOn(globalThis,'fetch');
 const saved=await call('POST',input);expect(saved.status).toBe(200);expect(saved.headers.get('Cache-Control')).toBe('no-store');
 const value:any=await (await call('GET',undefined,key)).json();expect(value.workspaceId).toBe(workspaceId);expect(value.mappings[0]).toMatchObject({domain:'example.com',pathPrefix:'/shop',revision:1});expect(network).not.toHaveBeenCalled();
 expect((await call('POST',{...input,domain:'example.com',expectedRevision:1,destination:{...input.destination,project:'Updated'}},key)).status).toBe(200);
 expect((await call('POST',{...input,expectedRevision:1})).status).toBe(409);
 expect((await call('POST',{action:'remove',domain:input.domain,pathPrefix:input.pathPrefix,expectedRevision:2})).status).toBe(200);
 expect((await call('POST',{...input,expectedRevision:2})).status).toBe(409);
 expect((await (await call()).json() as any).mappings).toEqual([]);
 expect((await call('POST',input)).status).toBe(200);
 expect((await call('POST',{action:'remove',domain:input.domain,pathPrefix:input.pathPrefix,expectedRevision:1})).status).toBe(409);
});
it('isolates workspaces and rejects unauthenticated, wrong-origin, malformed and query requests',async()=>{
 await seedSession();expect((await call('POST',input,'')).status).toBe(401);
 const wrong=request('/v1/site-mappings','POST',input,credential);wrong.headers.set('Origin','https://evil.test');expect((await worker.fetch(wrong,env)).status).toBe(403);
 expect((await worker.fetch(request('/v1/site-mappings?x=1','GET',undefined,credential),env)).status).toBe(400);
 expect((await call('POST',{...input,workspaceId:crypto.randomUUID()})).status).toBe(422);
 expect((await call('POST',{...input,domain:'evil.test/path'})).status).toBe(422);
 await call('POST',input);const other=crypto.randomUUID();await bindings.AUTH_DB.prepare('UPDATE connections SET workspace_id=? WHERE notion_user_id=?').bind(other,personId).run();
 const catalog:any=await (await call('GET',undefined,credential,{...env,PROOF_WORKSPACE_ID:other})).json();expect(catalog.mappings).toEqual([]);
});

it('accepts native extension GET without Origin only after authentication, while writes still require Origin',async()=>{
 await seedSession();const read=request('/v1/site-mappings','GET',undefined,credential);read.headers.delete('Origin');expect((await worker.fetch(read,env)).status).toBe(200);
 const write=request('/v1/site-mappings','POST',input,credential);write.headers.delete('Origin');expect((await worker.fetch(write,env)).status).toBe(403);
 const noAuth=request('/v1/site-mappings','GET');noAuth.headers.delete('Origin');expect((await worker.fetch(noAuth,env)).status).toBe(401);
});
it('negotiates optional Slack metadata on the same lookup while preserving active legacy clients',async()=>{
 await seedSession();await call('POST',input);const slack={teamId:'T123',channel:{id:'C123',name:'qa'},enabled:false};await bindings.AUTH_DB.prepare('UPDATE site_mappings SET slack_config=?').bind(JSON.stringify(slack)).run();
 const active={...env,SLACK_DIRECTORY_ENABLED:'1',SLACK_NOTION_WORKSPACE_ID:workspaceId,SLACK_TEAM_ID:'T123',SLACK_BOT_TOKEN:'mock-secret'};
 const broken={...active,SLACK_BOT_TOKEN:''};expect((await worker.fetch(request('/v1/site-mappings','GET',undefined,credential,{'X-Chirp-Mapping-Version':'2'}),broken)).status).toBe(503);
 const network=vi.spyOn(globalThis,'fetch');const old:any=await (await call('GET',undefined,credential,active)).json();expect(old.version).toBeUndefined();expect(old.mappings[0]).not.toHaveProperty('slack');
 const req=request('/v1/site-mappings','GET',undefined,credential,{'X-Chirp-Mapping-Version':'2'});const next:any=await (await worker.fetch(req,active)).json();expect(next.version).toBe(2);expect(next.mappings[0].slack).toEqual(slack);expect(network).not.toHaveBeenCalled();
});
it('keeps inactive or unrelated Slack workspace negotiation on the existing legacy format',async()=>{
 await seedSession();await call('POST',input);
 for(const config of [env,{...env,SLACK_DIRECTORY_ENABLED:'1',SLACK_NOTION_WORKSPACE_ID:crypto.randomUUID(),SLACK_TEAM_ID:'T123',SLACK_BOT_TOKEN:'mock-secret'}]){
  const result:any=await (await worker.fetch(request('/v1/site-mappings','GET',undefined,credential,{'X-Chirp-Mapping-Version':'2'}),config)).json();expect(result.version).toBeUndefined();expect(result.mappings).toHaveLength(1);
 }
});
it('allows the negotiation header in CORS and refuses unsupported versions or negotiated writes',async()=>{
 await seedSession();const option=await call('OPTIONS');expect(option.headers.get('Access-Control-Allow-Headers')).toContain('X-Chirp-Mapping-Version');
 for(const req of [request('/v1/site-mappings','GET',undefined,credential,{'X-Chirp-Mapping-Version':'3'}),request('/v1/site-mappings','POST',input,credential,{'X-Chirp-Mapping-Version':'2'})])expect((await worker.fetch(req,env)).status).toBe(400);
 expect((await (await call()).json() as any).mappings).toEqual([]);
});
