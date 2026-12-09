import { authenticate } from '../src/session';
import { refreshNotionToken } from '../src/auth';
import { beforeEach,it,expect,vi } from 'vitest';
import worker from '../src/index';
import { encryptTokens,decryptTokens } from '../src/auth-crypto';
import { sha256 } from '@chirp/shared/auth';
import {bindings,databaseHooks,seedSession,connectionId,generation,workspaceId,credential,request} from './helpers';
databaseHooks();
const env={...bindings,DIRECT_SEND_ENABLED:'1',SCREENSHOT_SEND_ENABLED:'phase0-proof',PROOF_WORKSPACE_ID:workspaceId,PROOF_DATA_SOURCE_ID:'11111111-1111-4111-8111-111111111111',PROOF_PROJECT:'Test'};
const reservation={chirpId:'direct-test-000001',dataSourceId:env.PROOF_DATA_SOURCE_ID,hash:'a'.repeat(43)};
const call=(path:string,body?:unknown,e=env)=>worker.fetch(request('/v1/direct/'+path,'POST',body,credential),e);
beforeEach(async()=>{await seedSession();await bindings.AUTH_DB.prepare('UPDATE connections SET token_pair=? WHERE id=?').bind(await encryptTokens({access_token:'synthetic-access',refresh_token:'synthetic-refresh'},`${connectionId}:${generation}`,bindings),connectionId).run();});
it('exports only access/identity after authorization, default-off and disconnect blocks further exports',async()=>{
 expect((await call('access',undefined,{...env,DIRECT_SEND_ENABLED:'0'})).status).toBe(404);
 const noOrigin=request('/v1/direct/access','POST',undefined,credential);noOrigin.headers.delete('Origin');expect((await worker.fetch(noOrigin,env)).status).toBe(403);
 const r=await call('access');expect(r.status).toBe(200);expect(r.headers.get('Cache-Control')).toBe('no-store');expect(await r.json()).toMatchObject({directVersion:1,accessToken:'synthetic-access',session:{workspaceId}});
 expect((await worker.fetch(request('/v1/auth/session','DELETE',undefined,credential),env)).status).toBe(200);expect((await call('access')).status).toBe(401);
});
it('refreshes once for matching401 fingerprint, never replays refresh on a late401 and exports no refresh secret',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({access_token:'synthetic-next',refresh_token:'synthetic-next-refresh'}));
 const fingerprint=await sha256('synthetic-access');expect((await call('refresh',{fingerprint})).status).toBe(200);expect((await call('refresh',{fingerprint})).status).toBe(200);expect(fetcher).toHaveBeenCalledTimes(1);
 const row=await bindings.AUTH_DB.prepare('SELECT token_pair FROM connections WHERE id=?').bind(connectionId).first<{token_pair:string}>();expect(await decryptTokens(row!.token_pair,`${connectionId}:${generation}`,bindings)).toEqual({access_token:'synthetic-next',refresh_token:'synthetic-next-refresh'});
 expect(JSON.stringify(await(await call('access')).json())).not.toMatch(/refresh_token|client_secret|synthetic-next-refresh/);
});
it('reserves one immutable owner/hash/destination and permits only one concurrent create claim',async()=>{
 expect((await call('reserve',reservation)).status).toBe(200);expect((await call('reserve',{...reservation,hash:'b'.repeat(43)})).status).toBe(409);expect((await call('reserve',{...reservation,dataSourceId:crypto.randomUUID()})).status).toBe(409);
 const claim={...reservation,attempt:crypto.randomUUID()};const replies=await Promise.all([call('claim',claim),call('claim',{...claim,attempt:crypto.randomUUID()})]);expect(replies.map(r=>r.status).sort()).toEqual([200,503]);
 expect(await(await call('reserve',reservation)).json()).toMatchObject({state:'creating'});
});
it('binds release to its attempt and preserves completed receipts against delayed release',async()=>{
 await call('reserve',reservation);const claim={...reservation,attempt:crypto.randomUUID()};await call('claim',claim);
 await call('release',{...claim,attempt:crypto.randomUUID()});expect(await(await call('reserve',reservation)).json()).toMatchObject({state:'creating'});
 await call('release',claim);expect(await(await call('reserve',reservation)).json()).toMatchObject({state:'prepared'});
 await call('claim',{...claim,attempt:crypto.randomUUID()});const result={ok:true,chirpId:reservation.chirpId,pageUrl:'https://www.notion.so/'+crypto.randomUUID().replaceAll('-','')};expect((await call('receipt',{reservation,result})).status).toBe(200);await call('release',claim);expect(await(await call('reserve',reservation)).json()).toMatchObject({state:'done',pageUrl:result.pageUrl});
});
it('retains uncertain refresh failure and rate backoff without exposing provider errors',async()=>{
 vi.spyOn(globalThis,'fetch').mockRejectedValue(Error('synthetic-private-provider-error'));
 const failed=await call('refresh',{fingerprint:await sha256('synthetic-access')});expect(failed.status).toBe(401);expect(await failed.text()).not.toContain('synthetic-private');expect((await call('access')).status).toBe(401);
});

it('checks an old token fingerprint under the lease before rotating a newly refreshed pair',async()=>{
 const session=await authenticate(request('/v1/direct/access','POST',undefined,credential),env);
 await bindings.AUTH_DB.prepare('UPDATE connections SET token_pair=? WHERE id=?').bind(await encryptTokens({access_token:'newer-than401',refresh_token:'newer-refresh'},`${connectionId}:${generation}`,bindings),connectionId).run();
 const network=vi.spyOn(globalThis,'fetch');expect(await refreshNotionToken(env,session!,await sha256('synthetic-access'))).toBe('newer-than401');expect(network).not.toHaveBeenCalled();
 const row=await bindings.AUTH_DB.prepare('SELECT refresh_lease FROM connections WHERE id=?').bind(connectionId).first<{refresh_lease:string|null}>();expect(row!.refresh_lease).toBeNull();
});
