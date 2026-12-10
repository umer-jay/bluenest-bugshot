import { afterEach,expect,it,vi } from 'vitest';
import { slackChannelPage } from '../src/slack-directory';
const input={token:'test-secret-do-not-expose',expectedTeamId:'T123'};
const channel={id:'C123',name:'qa',is_channel:true,is_private:false,is_archived:false};
const identity={ok:true,team_id:'T123',bot_id:'B123'};
function mock(responses:unknown[]){return vi.fn<typeof fetch>(async()=>Response.json(responses.shift()));}
afterEach(()=>vi.useRealTimers());
it('binds bot identity before public discovery, safely encodes cursors and strips extra metadata',async()=>{
 const fetcher=mock([identity,{ok:true,channels:[{...channel,topic:{value:'private detail'}},{...channel,id:'C456',is_archived:true},{...channel,id:'C789',is_private:true}],response_metadata:{next_cursor:'next/+=token'}}]);
 expect(await slackChannelPage({...input,cursor:'first/+='},fetcher)).toEqual({teamId:'T123',channels:[{id:'C123',name:'qa'}],nextCursor:'next/+=token'});
 expect(fetcher).toHaveBeenCalledTimes(2);
 const [url,options]=fetcher.mock.calls[1]!;const query=new URL(String(url));
 expect(query.origin).toBe('https://slack.com');expect(query.searchParams.get('cursor')).toBe('first/+=');
 expect(Object.fromEntries(query.searchParams)).toMatchObject({types:'public_channel',exclude_archived:'true',limit:'100',team_id:'T123'});
 expect(String(url)).not.toContain(input.token);expect(options).toMatchObject({redirect:'error',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+input.token}});
});
it('keeps an empty filtered page cursor so callers can continue discovery',async()=>{
 const fetcher=mock([identity,{ok:true,channels:[],response_metadata:{next_cursor:'next'}}]);
 expect(await slackChannelPage(input,fetcher)).toEqual({teamId:'T123',channels:[],nextCursor:'next'});
});
it.each([{...identity,team_id:'TOTHER'},{ok:true,team_id:'T123'}])('refuses a different team or non-bot before discovery (%j)',async value=>{
 const fetcher=mock([value]);await expect(slackChannelPage(input,fetcher)).rejects.toThrow(/ACCESS_DENIED|INVALID_RESPONSE/);expect(fetcher).toHaveBeenCalledTimes(1);
});
it('refuses invalid configuration without contacting Slack',async()=>{
 const fetcher=mock([]);for(const invalid of [{cursor:'bad\nvalue'},{expectedTeamId:'https://evil.test'},{token:'bad\r\nvalue'}])await expect(slackChannelPage({...input,...invalid},fetcher)).rejects.toThrow('CONFIGURATION');
 expect(fetcher).not.toHaveBeenCalled();
});
it('preserves rate limit information without retry or raw provider errors',async()=>{
 const fetcher=vi.fn<typeof fetch>(async()=>new Response('secret',{status:429,headers:{'Retry-After':'60'}}));
 await expect(slackChannelPage(input,fetcher)).rejects.toMatchObject({code:'RATE_LIMITED',retryAfterSeconds:60});expect(fetcher).toHaveBeenCalledTimes(1);
 const denied=mock([identity,{ok:false,error:'missing_scope',needed:input.token}]);
 await expect(slackChannelPage(input,denied)).rejects.toMatchObject({code:'ACCESS_DENIED',message:'Slack channel discovery: ACCESS_DENIED.'});
});
it('fails closed on malformed, oversized or non-JSON discovery responses',async()=>{
 for(const response of [Response.json({ok:true,channels:[{id:'C123',name:'qa'}]}),new Response('x'.repeat(256*1024+1)),new Response('{')]){
  const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(identity)).mockResolvedValueOnce(response);
  await expect(slackChannelPage(input,fetcher)).rejects.toMatchObject({code:'INVALID_RESPONSE'});
 }
});
it('aborts a stalled provider request within one deadline and sanitizes transport errors',async()=>{
 vi.useFakeTimers();let signal:AbortSignal|undefined;
 const fetcher=vi.fn<typeof fetch>(async(_url,options)=>new Promise((_resolve,reject)=>{signal=options?.signal??undefined;signal?.addEventListener('abort',()=>reject(new Error(input.token)));}));
 const pending=expect(slackChannelPage(input,fetcher)).rejects.toMatchObject({code:'UNAVAILABLE',message:'Slack channel discovery: UNAVAILABLE.'});
 await vi.advanceTimersByTimeAsync(10_000);await pending;expect(signal?.aborted).toBe(true);expect(fetcher).toHaveBeenCalledTimes(1);
});

it('verifies a selected channel using fresh bot identity and provider-owned display fields',async()=>{
 const {slackChannelInfo}=await import('../src/slack-directory');
 const fetcher=mock([identity,{ok:true,channel:{...channel,name:'renamed-qa',context_team_id:'T123',topic:{value:'not returned'}}}]);
 expect(await slackChannelInfo({...input,channelId:'C123'},fetcher)).toEqual({teamId:'T123',channel:{id:'C123',name:'renamed-qa'}});
 const url=new URL(String(fetcher.mock.calls[1]![0]));expect(url.pathname).toBe('/api/conversations.info');expect(url.searchParams.get('channel')).toBe('C123');expect(url.searchParams.get('include_num_members')).toBe('false');
});
it.each([{is_private:true},{is_archived:true},{is_channel:false},{id:'COTHER'},{context_team_id:'TOTHER'}])('rejects a selected channel outside the permitted public identity (%j)',async override=>{
 const {slackChannelInfo}=await import('../src/slack-directory');const fetcher=mock([identity,{ok:true,channel:{...channel,...override}}]);
 await expect(slackChannelInfo({...input,channelId:'C123'},fetcher)).rejects.toMatchObject({code:'ACCESS_DENIED'});
});
it('refuses malformed channel IDs before network and missing channels without leaking provider details',async()=>{
 const {slackChannelInfo}=await import('../src/slack-directory');const fetcher=mock([]);
 await expect(slackChannelInfo({...input,channelId:'C123&token=bad'},fetcher)).rejects.toMatchObject({code:'CONFIGURATION'});expect(fetcher).not.toHaveBeenCalled();
 const missing=mock([identity,{ok:false,error:'channel_not_found',details:input.token}]);
 await expect(slackChannelInfo({...input,channelId:'C123'},missing)).rejects.toMatchObject({code:'ACCESS_DENIED',message:'Slack channel discovery: ACCESS_DENIED.'});
});
