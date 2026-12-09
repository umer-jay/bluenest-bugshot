import { beforeEach, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { encryptTokens } from '../src/auth-crypto';
import { bindings, databaseHooks, seedSession, connectionId, generation, workspaceId, personId, credential, request } from './helpers';
databaseHooks();
const env = {...bindings, SCREENSHOT_SEND_ENABLED:'phase0-proof', DIRECT_NOTION_PROOF_ENABLED:'1', PROOF_WORKSPACE_ID:workspaceId, PROOF_DATA_SOURCE_ID:'11111111-1111-4111-8111-111111111111', PROOF_PROJECT:'Test'};
beforeEach(async()=>{
  await seedSession();
  await bindings.AUTH_DB.prepare('UPDATE connections SET token_pair=? WHERE id=?').bind(await encryptTokens({access_token:'synthetic-access',refresh_token:'synthetic-refresh'},`${connectionId}:${generation}`,bindings),connectionId).run();
});
const run=(e=env,r=request('/v1/direct-proof/access','POST',undefined,credential))=>worker.fetch(r,e);
it('releases only access and pinned identity/destination with no-store; never calls Notion',async()=>{
  const network=vi.spyOn(globalThis,'fetch');
  const response=await run();expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({version:1,accessToken:'synthetic-access',workspaceId,notionUserId:personId,dataSourceId:env.PROOF_DATA_SOURCE_ID,project:'Test'});
  expect(network).not.toHaveBeenCalled();
});
it('fails closed without flag, explicit origin, session or approved workspace; rejects body/query and GET',async()=>{
  expect((await run({...env,DIRECT_NOTION_PROOF_ENABLED:'0'})).status).toBe(404);
  const noOrigin=request('/v1/direct-proof/access','POST',undefined,credential);noOrigin.headers.delete('Origin');expect((await run(env,noOrigin)).status).toBe(403);
  expect((await run(env,request('/v1/direct-proof/access','POST'))).status).toBe(401);
  expect((await run({...env,PROOF_WORKSPACE_ID:crypto.randomUUID()})).status).toBe(403);
  expect((await run(env,request('/v1/direct-proof/access','POST',{},credential))).status).toBe(400);
  expect((await run(env,request('/v1/direct-proof/access?leak=x','POST',undefined,credential))).status).toBe(400);
  expect((await run(env,request('/v1/direct-proof/access','GET',undefined,credential))).status).toBe(405);
});
it('rechecks revocation after a queue wait, returns no secret on refresh lease or corrupt envelope',async()=>{
  await bindings.AUTH_DB.prepare('INSERT INTO notion_queue(integration_id,next_at) VALUES(?,?)').bind(env.NOTION_CLIENT_ID,Date.now()+100).run();
  const pending=run();await new Promise(r=>setTimeout(r,25));
  await bindings.AUTH_DB.prepare('UPDATE sessions SET revoked_at=?').bind(Date.now()).run();
  const revoked=await pending;expect(revoked.status).toBe(401);expect(await revoked.text()).not.toContain('synthetic-access');
  await bindings.AUTH_DB.prepare('UPDATE sessions SET revoked_at=NULL').run();await bindings.AUTH_DB.prepare('DELETE FROM notion_queue').run();
  await bindings.AUTH_DB.prepare("UPDATE connections SET refresh_lease='held'").run();expect((await run()).status).toBe(503);
  await bindings.AUTH_DB.prepare("UPDATE connections SET refresh_lease=NULL,token_pair='broken'").run();
  const corrupt=await run();expect(corrupt.status).toBe(401);expect(await corrupt.text()).not.toContain('broken');
});

it('accepts a network-style empty POST stream while rejecting actual bytes',async()=>{
 const empty=new Request('https://local.test/v1/direct-proof/access',{method:'POST',headers:{Origin:bindings.EXTENSION_ORIGIN,Authorization:'Bearer '+credential},body:new Uint8Array(0)});
 expect((await run(env,empty)).status).toBe(200);
 const nonempty=new Request('https://local.test/v1/direct-proof/access',{method:'POST',headers:{Origin:bindings.EXTENSION_ORIGIN,Authorization:'Bearer '+credential},body:new Uint8Array([0])});
 expect((await run(env,nonempty)).status).toBe(400);
});
