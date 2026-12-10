import { beforeEach,expect,it,vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { slackChannels,sharedSlackMappings } from './slack-setup';
const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',workspaceName:'Test',personName:'Test person'};
const connection={credential:'a'.repeat(43),session:identity};
const directory={teamId:'T123',channels:[{id:'C123',name:'qa'}],nextCursor:'next/+='};
const row={domain:'example.com',pathPrefix:'/',revision:2,destination:{dataSourceId:'11111111-1111-4111-8111-111111111111',project:'QA'},slack:{teamId:'T123',channel:{id:'C123',name:'qa'},enabled:true}};
const catalog={version:2,workspaceId:identity.workspaceId,mappings:[row]};
beforeEach(async()=>{vi.restoreAllMocks();fakeBrowser.reset();await fakeBrowser.storage.local.set({'chirp:connection':connection});});
it('uses only the existing Worker route with Chirp credential and safe cursor header, without retries',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(directory));expect(await slackChannels(identity,{cursor:'first/+=',expectedTeamId:'T123'})).toEqual(directory);
 expect(fetcher).toHaveBeenCalledTimes(1);const [url,init]=fetcher.mock.calls[0]!;expect(String(url)).toMatch(/\/v1\/slack\/channels$/);expect(String(url)).not.toContain('?');
 expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer '+connection.credential);expect(new Headers(init?.headers).get('X-Chirp-Cursor')).toBe('first/+=');expect(init).toMatchObject({credentials:'omit',redirect:'error',cache:'no-store'});
});
it('requires pinned team across pages and rejects malformed cursor before any request',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch');for(const options of [{cursor:'next'},{cursor:'bad\nvalue',expectedTeamId:'T123'},{expectedTeamId:'bad'}])await expect(slackChannels(identity,options)).rejects.toMatchObject({code:'INVALID_RESPONSE'});expect(fetcher).not.toHaveBeenCalled();
 fetcher.mockResolvedValue(Response.json({...directory,teamId:'TOTHER'}));await expect(slackChannels(identity,{expectedTeamId:'T123'})).rejects.toMatchObject({code:'INVALID_RESPONSE'});
});
it('rejects disconnected or different identity before network',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch');await expect(slackChannels({...identity,notionUserId:crypto.randomUUID()})).rejects.toMatchObject({code:'RECONNECT'});await fakeBrowser.storage.local.remove('chirp:connection');await expect(slackChannels(identity)).rejects.toMatchObject({code:'RECONNECT'});expect(fetcher).not.toHaveBeenCalled();
});
it.each(['person','credential','disconnect'])('discards a late reply after %s changes',async kind=>{
 vi.spyOn(globalThis,'fetch').mockImplementation(async()=>{
  if(kind==='disconnect')await fakeBrowser.storage.local.remove('chirp:connection');else await fakeBrowser.storage.local.set({'chirp:connection':kind==='person'?{...connection,session:{...identity,notionUserId:crypto.randomUUID()}}:{...connection,credential:'b'.repeat(43)}});
  return Response.json(directory);
 });await expect(slackChannels(identity)).rejects.toMatchObject({code:'RECONNECT'});
});
it('normalizes strict write data and preserves default-on; returns canonical provider name without storage writes',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json(catalog));const set=vi.spyOn(fakeBrowser.storage.local,'set');
 expect(await sharedSlackMappings(identity,'T123',{domain:'EXAMPLE.COM',pathPrefix:'/',expectedRevision:1,slack:{teamId:'T123',channel:{id:'C123',name:'client-name'}}})).toEqual(catalog);
 const init=fetcher.mock.calls[0]![1]!;expect(init.method).toBe('POST');expect(JSON.parse(String(init.body))).toMatchObject({domain:'example.com',slack:{enabled:true}});expect(set).not.toHaveBeenCalled();
});
it('refuses cross-workspace/team/malformed catalogs and never accepts arbitrary credential fields',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch');for(const value of [{...catalog,workspaceId:crypto.randomUUID()},{...catalog,mappings:[{...row,slack:{...row.slack,teamId:'TOTHER'}}]},{...catalog,secret:'do not expose'}]){fetcher.mockResolvedValueOnce(Response.json(value));await expect(sharedSlackMappings(identity,'T123')).rejects.toMatchObject({code:'INVALID_RESPONSE'});}
 fetcher.mockClear();await expect(sharedSlackMappings(identity,'T123',{domain:'example.com',pathPrefix:'/',expectedRevision:1,slack:null,credential:'bad'})).rejects.toMatchObject({code:'INVALID_RESPONSE'});expect(fetcher).not.toHaveBeenCalled();
});
it('returns safe typed stale/rate/disabled errors without echoing bodies or automatically retrying',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch');for(const [status,code] of [[409,'CHANGED'],[429,'RATE_LIMITED'],[503,'UNAVAILABLE'],[401,'RECONNECT'],[403,'ACCESS_DENIED']] as const){fetcher.mockResolvedValueOnce(new Response('secret-provider-body',{status,headers:{'Retry-After':'30'}}));await expect(slackChannels(identity)).rejects.toMatchObject({code,...(status===429?{retryAfterSeconds:30}:{})});}expect(fetcher).toHaveBeenCalledTimes(5);
 fetcher.mockRejectedValueOnce(Error('secret-transport'));await expect(slackChannels(identity)).rejects.toMatchObject({code:'UNAVAILABLE',message:'Slack setup is unavailable. Your saved reports are kept.'});
});
it('rechecks identity after response decoding, not only after headers arrive',async()=>{
 let decoded=false;const stream=new ReadableStream({async pull(controller){decoded=true;await fakeBrowser.storage.local.set({'chirp:connection':{...connection,credential:'b'.repeat(43)}});controller.enqueue(new TextEncoder().encode(JSON.stringify(directory)));controller.close();}},{highWaterMark:0});
 vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(stream));await expect(slackChannels(identity)).rejects.toMatchObject({code:'RECONNECT'});expect(decoded).toBe(true);
});
it('rejects malformed successful data and invalid rate headers without exposing response contents',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(new Response('{secret-body')).mockResolvedValueOnce(Response.json({...directory,token:'secret-body'})).mockResolvedValueOnce(new Response('secret-body',{status:429,headers:{'Retry-After':'not-seconds'}}));
 await expect(slackChannels(identity)).rejects.toMatchObject({code:'INVALID_RESPONSE'});await expect(slackChannels(identity)).rejects.toMatchObject({code:'INVALID_RESPONSE'});await expect(slackChannels(identity)).rejects.toMatchObject({code:'RATE_LIMITED',retryAfterSeconds:undefined});expect(fetcher).toHaveBeenCalledTimes(3);
});
