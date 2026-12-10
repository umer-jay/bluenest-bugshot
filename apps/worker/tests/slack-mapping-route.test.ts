import { expect,it,vi } from 'vitest';
import worker from '../src/index';
import type { Env } from '../src/session';
import { slackMappingCatalogSchema } from '@chirp/shared/slack';
import { mappingCatalogSchema } from '@chirp/shared/site-mappings';
import { bindings,databaseHooks,seedSession,credential,workspaceId,request } from './helpers';
databaseHooks();
const env={...bindings,SCREENSHOT_SEND_ENABLED:'phase0-proof',PROOF_WORKSPACE_ID:workspaceId,PROOF_DATA_SOURCE_ID:'11111111-1111-4111-8111-111111111111',PROOF_PROJECT:'QA',SLACK_DIRECTORY_ENABLED:'1',SLACK_NOTION_WORKSPACE_ID:workspaceId,SLACK_TEAM_ID:'T123',SLACK_BOT_TOKEN:'mock-secret'};
const base={action:'save',domain:'example.com',pathPrefix:'/',destination:{dataSourceId:env.PROOF_DATA_SOURCE_ID,project:'QA'},expectedRevision:0};
const selection={domain:'example.com',pathPrefix:'/',expectedRevision:1,slack:{teamId:'T123',channel:{id:'C123',name:'client-name'}}};
const call=(method='GET',body?:unknown,config:Env=env)=>worker.fetch(request('/v1/slack/mappings',method,body,credential),config);
async function start(){await seedSession();expect((await worker.fetch(request('/v1/site-mappings','POST',base,credential),env)).status).toBe(200);}
function provider(){return vi.spyOn(globalThis,'fetch').mockImplementation(async url=>String(url).includes('/auth.test')?Response.json({ok:true,team_id:'T123',bot_id:'B123'}):Response.json({ok:true,channel:{id:'C123',name:'actual-qa',is_channel:true,is_private:false,is_archived:false}}));}
it('authenticates and isolates disabled/mismatched workspace before any provider request',async()=>{
 const network=vi.spyOn(globalThis,'fetch');expect((await call()).status).toBe(401);await start();
 expect((await call('GET',undefined,bindings)).status).toBe(503);expect((await call('POST',selection,{...env,SLACK_NOTION_WORKSPACE_ID:crypto.randomUUID()})).status).toBe(403);
 await bindings.AUTH_DB.prepare('UPDATE sessions SET revoked_at=?').bind(Date.now()).run();expect((await call('POST',selection)).status).toBe(401);expect(network).not.toHaveBeenCalled();
});
it('saves provider-owned channel fields, returns version2, and preserves the strict legacy response',async()=>{
 await start();const network=provider();const response=await call('POST',selection);expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toBe('no-store');
 const catalog=slackMappingCatalogSchema.parse(await response.json());expect(catalog.mappings[0]).toMatchObject({revision:2,slack:{enabled:true,channel:{id:'C123',name:'actual-qa'}}});expect(network).toHaveBeenCalledTimes(2);
 const old=mappingCatalogSchema.parse(await (await worker.fetch(request('/v1/site-mappings','GET',undefined,credential),env)).json());expect(old.mappings[0]).not.toHaveProperty('slack');
 const native=request('/v1/slack/mappings','GET',undefined,credential);native.headers.delete('Origin');expect((await worker.fetch(native,env)).status).toBe(200);expect(network).toHaveBeenCalledTimes(2);
});
it('rejects missing write origin, other methods, queries, malformed JSON/media/UTF8/oversized data without provider calls',async()=>{
 await start();const network=vi.spyOn(globalThis,'fetch');
 const missing=request('/v1/slack/mappings','POST',selection,credential);missing.headers.delete('Origin');expect((await worker.fetch(missing,env)).status).toBe(403);
 expect((await call('PUT',selection)).status).toBe(405);
 expect((await worker.fetch(request('/v1/slack/mappings?x=1','GET',undefined,credential),env)).status).toBe(400);
 for(const [body,type,status] of [['{','application/json',400],['x'.repeat(4097),'application/json',413],['{}','text/plain',415],[new Uint8Array([255]),'application/json',400]] as const){
  const req=new Request('https://local.test/v1/slack/mappings',{method:'POST',headers:{Origin:env.EXTENSION_ORIGIN,Authorization:'Bearer '+credential,'Content-Type':type},body});expect((await worker.fetch(req,env)).status).toBe(status);
 }
 expect((await call('POST',{...selection,workspaceId})).status).toBe(422);expect(network).not.toHaveBeenCalled();
});
it('keeps the saved revision/channel unchanged on rate limit or inaccessible channel, with safe errors',async()=>{
 await start();const network=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('mock-secret',{status:429,headers:{'Retry-After':'30'}}));
 const limited=await call('POST',selection);expect(limited.status).toBe(429);expect(limited.headers.get('Retry-After')).toBe('30');expect(await limited.text()).not.toContain('mock-secret');
 network.mockResolvedValue(Response.json({ok:false,error:'channel_not_found',detail:'mock-secret'}));const denied=await call('POST',selection);expect(denied.status).toBe(503);expect(await denied.text()).not.toContain('mock-secret');
 expect((await (await call()).json() as any).mappings[0]).toMatchObject({revision:1,slack:null});
});
it('refuses stale writes and clears a saved selection without provider calls',async()=>{
 await start();const network=provider();expect((await call('POST',selection)).status).toBe(200);expect((await call('POST',selection)).status).toBe(409);
 const count=network.mock.calls.length;const cleared=await call('POST',{...selection,expectedRevision:2,slack:null});expect(cleared.status).toBe(200);expect((await cleared.json() as any).mappings[0]).toMatchObject({revision:3,slack:null});expect(network).toHaveBeenCalledTimes(count);
});
it('advertises GET/POST through the trusted CORS policy',async()=>{
 const response=await call('OPTIONS');expect(response.status).toBe(204);expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, POST');expect(response.headers.get('Access-Control-Allow-Origin')).toBe(env.EXTENSION_ORIGIN);
});
