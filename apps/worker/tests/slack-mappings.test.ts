import { expect,it,vi } from 'vitest';
import worker from '../src/index';
import { authenticate,type Env } from '../src/session';
import { saveVerifiedSlackMapping,slackMappingCatalog } from '../src/slack-mappings';
import { mappingCatalogSchema } from '@chirp/shared/site-mappings';
import { bindings,databaseHooks,seedSession,credential,workspaceId,request } from './helpers';
databaseHooks();
const env={...bindings,SCREENSHOT_SEND_ENABLED:'phase0-proof',PROOF_WORKSPACE_ID:workspaceId,PROOF_DATA_SOURCE_ID:'11111111-1111-4111-8111-111111111111',PROOF_PROJECT:'QA',SLACK_DIRECTORY_ENABLED:'1',SLACK_NOTION_WORKSPACE_ID:workspaceId,SLACK_TEAM_ID:'T123',SLACK_BOT_TOKEN:'mock-secret'};
const base={action:'save',domain:'example.com',pathPrefix:'/',destination:{dataSourceId:env.PROOF_DATA_SOURCE_ID,project:'QA'},expectedRevision:0};
const slack={teamId:'T123',channel:{id:'C123',name:'qa'}};
const patch={domain:base.domain,pathPrefix:base.pathPrefix,expectedRevision:1,slack};
async function start(){vi.spyOn(globalThis,'fetch').mockImplementation(async(url)=>String(url).includes('/auth.test')?Response.json({ok:true,team_id:'T123',bot_id:'B123'}):Response.json({ok:true,channel:{id:'C123',name:'qa',is_channel:true,is_private:false,is_archived:false}}));await seedSession();expect((await worker.fetch(request('/v1/site-mappings','POST',base,credential),env)).status).toBe(200);return (await authenticate(request('/','GET',undefined,credential),env))!;}
it('adds default-on metadata without changing the strict legacy response; old saves preserve it',async()=>{
 const session=await start();expect(await saveVerifiedSlackMapping(env,session,patch)).toBe(2);
 let catalog=await slackMappingCatalog(env,session);expect(catalog.mappings[0]?.slack).toEqual({...slack,enabled:true});
 const old=await worker.fetch(request('/v1/site-mappings','POST',{...base,expectedRevision:2,destination:{...base.destination,project:'Updated'}},credential),env);
 expect(old.status).toBe(200);const value=mappingCatalogSchema.parse(await old.json());expect(value.mappings[0]).not.toHaveProperty('slack');expect(value.mappings[0]?.revision).toBe(3);
 catalog=await slackMappingCatalog(env,session);expect(catalog.mappings[0]).toMatchObject({destination:{project:'Updated'},slack:{enabled:true}});
});
it('shares one revision so concurrent channel and destination writes cannot overwrite each other',async()=>{
 const session=await start();await saveVerifiedSlackMapping(env,session,patch);
 await expect(saveVerifiedSlackMapping(env,session,{...patch,slack:{...slack,enabled:false}})).rejects.toMatchObject({status:409});
 expect((await worker.fetch(request('/v1/site-mappings','POST',{...base,expectedRevision:1},credential),env)).status).toBe(409);
 expect(await saveVerifiedSlackMapping(env,session,{...patch,expectedRevision:2,slack:{...slack,enabled:false}})).toBe(3);
 expect((await slackMappingCatalog(env,session)).mappings[0]?.slack?.enabled).toBe(false);
 expect(await saveVerifiedSlackMapping(env,session,{...patch,expectedRevision:3,slack:null})).toBe(4);
 expect((await slackMappingCatalog(env,session)).mappings[0]?.slack).toBeNull();
});
it('legacy remove and revive cannot resurrect the deleted channel; deleted rows cannot be patched',async()=>{
 const session=await start();await saveVerifiedSlackMapping(env,session,patch);
 expect((await worker.fetch(request('/v1/site-mappings','POST',{action:'remove',domain:base.domain,pathPrefix:'/',expectedRevision:2},credential),env)).status).toBe(200);
 await expect(saveVerifiedSlackMapping(env,session,{...patch,expectedRevision:3})).rejects.toMatchObject({status:409});
 expect((await worker.fetch(request('/v1/site-mappings','POST',base,credential),env)).status).toBe(200);
 expect((await slackMappingCatalog(env,session)).mappings[0]).toMatchObject({revision:4,slack:null});
});
it('isolates configured Notion workspace and Slack team and refuses arbitrary workspace fields',async()=>{
 const session=await start();
 await expect(saveVerifiedSlackMapping(env,session,{...patch,workspaceId:workspaceId})).rejects.toMatchObject({status:422});
 await expect(saveVerifiedSlackMapping(env,session,{...patch,slack:{...slack,teamId:'TOTHER'}})).rejects.toMatchObject({status:403});
 await expect(saveVerifiedSlackMapping(env,{...session,workspaceId:crypto.randomUUID()},patch)).rejects.toMatchObject({status:403});
 await expect(slackMappingCatalog({...env,SLACK_DIRECTORY_ENABLED:'0'} as Env,session)).rejects.toMatchObject({status:503});
 await saveVerifiedSlackMapping(env,session,patch);expect((await slackMappingCatalog({...env,SLACK_TEAM_ID:'TOTHER'},session)).mappings[0]?.slack).toBeNull();
 expect((await slackMappingCatalog(env,session)).mappings[0]?.slack?.teamId).toBe('T123');
});
it('saves fresh provider name instead of client name and leaves data untouched on provider refusal',async()=>{
 const session=await start();
 await saveVerifiedSlackMapping(env,session,{...patch,slack:{...slack,channel:{id:'C123',name:'forged-name'}}});
 expect((await slackMappingCatalog(env,session)).mappings[0]?.slack?.channel.name).toBe('qa');
 vi.mocked(fetch).mockResolvedValue(Response.json({ok:false,error:'missing_scope',details:'mock-secret'}));
 await expect(saveVerifiedSlackMapping(env,session,{...patch,expectedRevision:2})).rejects.toMatchObject({code:'ACCESS_DENIED'});
 expect((await slackMappingCatalog(env,session)).mappings[0]?.revision).toBe(2);
 const calls=vi.mocked(fetch).mock.calls.length;
 await saveVerifiedSlackMapping(env,session,{...patch,expectedRevision:2,slack:null});expect(vi.mocked(fetch).mock.calls).toHaveLength(calls);
});
it('cannot overwrite a concurrent destination edit while selected-channel verification is pending',async()=>{
 const session=await start();let release!:(response:Response)=>void;let reached!:()=>void;
 const ready=new Promise<void>(resolve=>{reached=resolve;});
 vi.mocked(fetch).mockImplementation(async url=>{
  if(String(url).includes('/auth.test'))return Response.json({ok:true,team_id:'T123',bot_id:'B123'});
  reached();return new Promise<Response>(resolve=>{release=resolve;});
 });
 const pending=expect(saveVerifiedSlackMapping(env,session,patch)).rejects.toMatchObject({status:409});await ready;
 expect((await worker.fetch(request('/v1/site-mappings','POST',{...base,expectedRevision:1,destination:{...base.destination,project:'Concurrent'}},credential),env)).status).toBe(200);
 release(Response.json({ok:true,channel:{id:'C123',name:'qa',is_channel:true,is_private:false,is_archived:false}}));await pending;
 expect((await slackMappingCatalog(env,session)).mappings[0]).toMatchObject({revision:2,destination:{project:'Concurrent'},slack:null});
});
it.each(['session revoked','connection generation replaced'])('refuses mapping persistence after %s during channel verification',async kind=>{
 const session=await start();let release!:(response:Response)=>void;let reached!:()=>void;const ready=new Promise<void>(resolve=>{reached=resolve;});
 vi.mocked(fetch).mockImplementation(async url=>{
  if(String(url).includes('/auth.test'))return Response.json({ok:true,team_id:'T123',bot_id:'B123'});
  reached();return new Promise<Response>(resolve=>{release=resolve;});
 });
 const pending=expect(saveVerifiedSlackMapping(env,session,patch)).rejects.toMatchObject({status:409});await ready;
 if(kind==='session revoked')await bindings.AUTH_DB.prepare('UPDATE sessions SET revoked_at=?').bind(Date.now()).run();
 else await bindings.AUTH_DB.prepare('UPDATE connections SET generation=?').bind(crypto.randomUUID()).run();
 release(Response.json({ok:true,channel:{id:'C123',name:'qa',is_channel:true,is_private:false,is_archived:false}}));await pending;
 const row=await bindings.AUTH_DB.prepare('SELECT revision,slack_config FROM site_mappings WHERE workspace_id=?').bind(workspaceId).first();expect(row).toEqual({revision:1,slack_config:null});
});
