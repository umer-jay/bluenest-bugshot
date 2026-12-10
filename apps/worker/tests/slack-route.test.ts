import { expect,it,vi } from 'vitest';
import worker from '../src/index';
import type { Env } from '../src/session';
import { bindings,databaseHooks,seedSession,credential,workspaceId,request } from './helpers';
databaseHooks();
const configured={...bindings,SLACK_DIRECTORY_ENABLED:'1',SLACK_NOTION_WORKSPACE_ID:workspaceId,SLACK_TEAM_ID:'T123',SLACK_BOT_TOKEN:'mock-secret'};
const call=(path='/v1/slack/channels',method='GET',auth=credential,env:Env=configured)=>worker.fetch(request(path,method,undefined,auth),env);
function provider(){return vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(Response.json({ok:true,team_id:'T123',bot_id:'B123'})).mockResolvedValueOnce(Response.json({ok:true,channels:[{id:'C123',name:'qa',is_channel:true,is_private:false,is_archived:false}],response_metadata:{next_cursor:'next/+='}}));}
it('requires an authenticated active session before any Slack access',async()=>{
 const network=vi.spyOn(globalThis,'fetch');expect((await call()).status).toBe(401);await seedSession();
 expect((await call(undefined,undefined,'')).status).toBe(401);
 await bindings.AUTH_DB.prepare('UPDATE sessions SET revoked_at=?').bind(Date.now()).run();expect((await call()).status).toBe(401);expect(network).not.toHaveBeenCalled();
});
it('is disabled by default and refuses incomplete configuration or a different Notion workspace without calls',async()=>{
 await seedSession();const network=vi.spyOn(globalThis,'fetch');
 for(const env of [bindings,{...configured,SLACK_DIRECTORY_ENABLED:'0'},{...configured,SLACK_BOT_TOKEN:''},{...configured,SLACK_TEAM_ID:''},{...configured,SLACK_TEAM_ID:'invalid-team'},{...configured,SLACK_NOTION_WORKSPACE_ID:''}])expect((await call(undefined,undefined,undefined,env)).status).toBe(503);
 expect((await call(undefined,undefined,undefined,{...configured,SLACK_NOTION_WORKSPACE_ID:crypto.randomUUID()})).status).toBe(403);expect(network).not.toHaveBeenCalled();
});
it('rejects wrong origins, methods, query parameters and invalid cursors before provider calls',async()=>{
 await seedSession();const network=vi.spyOn(globalThis,'fetch');
 const badOrigin=request('/v1/slack/channels','GET',undefined,credential);badOrigin.headers.set('Origin','https://evil.test');expect((await worker.fetch(badOrigin,configured)).status).toBe(403);
 expect((await call(undefined,'POST')).status).toBe(405);expect((await call('/v1/slack/channels?token=bad')).status).toBe(400);
 const bad=request('/v1/slack/channels','GET',undefined,credential,{'X-Chirp-Cursor':'x'.repeat(1025)});expect((await worker.fetch(bad,configured)).status).toBe(400);expect(network).not.toHaveBeenCalled();
});
it('returns only safe picker metadata and forwards a bounded cursor; native GET can omit Origin',async()=>{
 await seedSession();const network=provider();const req=request('/v1/slack/channels','GET',undefined,credential,{'X-Chirp-Cursor':'previous/+='});req.headers.delete('Origin');
 const response=await worker.fetch(req,configured);expect(response.status).toBe(200);expect(response.headers.get('Cache-Control')).toBe('no-store');
 expect(await response.json()).toEqual({teamId:'T123',channels:[{id:'C123',name:'qa'}],nextCursor:'next/+='});expect(network).toHaveBeenCalledTimes(2);
 expect(new URL(String(network.mock.calls[1]![0])).searchParams.get('cursor')).toBe('previous/+=');
});
it('propagates bounded rate-limit retry information without retry or credentials in the response',async()=>{
 await seedSession();const network=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(configured.SLACK_BOT_TOKEN,{status:429,headers:{'Retry-After':'30'}}));
 const response=await call();expect(response.status).toBe(429);expect(response.headers.get('Retry-After')).toBe('30');expect(await response.json()).toEqual({ok:false,error:{code:'UNAVAILABLE',message:'Slack is rate limited. Try again later.',retryable:true,retryAfterSeconds:30}});expect(network).toHaveBeenCalledTimes(1);
});
it('does not expose another Slack team, raw provider errors or the bot token',async()=>{
 await seedSession();const network=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({ok:true,team_id:'TOTHER',bot_id:'B123',token:configured.SLACK_BOT_TOKEN}));
 const response=await call();expect(response.status).toBe(503);expect(await response.json()).toEqual({ok:false,error:{code:'UNAVAILABLE',message:'Slack channel discovery is unavailable. Contact your administrator.',retryable:false}});expect(network).toHaveBeenCalledTimes(1);
});
it('advertises only readonly discovery in the existing extension CORS policy',async()=>{
 const network=vi.spyOn(globalThis,'fetch');const response=await call(undefined,'OPTIONS');expect(response.status).toBe(204);expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET');expect(response.headers.get('Access-Control-Allow-Headers')).toContain('X-Chirp-Cursor');expect(network).not.toHaveBeenCalled();
});
