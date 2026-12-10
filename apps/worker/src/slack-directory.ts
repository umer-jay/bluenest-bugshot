import { z } from 'zod';

// Routes remain disabled until approved workspace binding and grants are configured.
export class SlackDirectoryFailure extends Error {
 constructor(readonly code:'CONFIGURATION'|'UNAVAILABLE'|'RATE_LIMITED'|'ACCESS_DENIED'|'INVALID_RESPONSE',readonly retryAfterSeconds?:number){
  super(`Slack channel discovery: ${code}.`);this.name='SlackDirectoryFailure';
 }
}
const teamId=z.string().regex(/^T[A-Z0-9]{1,63}$/);
const cursor=z.string().max(1024).refine(v=>!/[\x00-\x20\x7f]/.test(v));
const auth=z.object({ok:z.literal(true),team_id:teamId,bot_id:z.string().min(1).max(64)});
const channel=z.object({
 id:z.string().regex(/^C[A-Z0-9]{1,63}$/),name:z.string().min(1).max(80),
 is_channel:z.boolean(),is_private:z.boolean(),is_archived:z.boolean(),
});
const page=z.object({ok:z.literal(true),channels:z.array(channel).max(100),response_metadata:z.object({next_cursor:cursor.optional()}).optional()});
const MAX_BYTES=256*1024;

/** Public-channel metadata only. Token stays in the Authorization header and request closure. */
type BotInput={token:string;expectedTeamId:string};
type SlackCall=(method:'auth.test'|'conversations.list'|'conversations.info',query?:URLSearchParams)=>Promise<unknown>;
async function withSlackBot<T>(input:BotInput,operation:(call:SlackCall,teamId:string)=>Promise<T>,fetcher:typeof fetch):Promise<T>{
 if(!teamId.safeParse(input.expectedTeamId).success||!input.token||/[\r\n]/.test(input.token))
  throw new SlackDirectoryFailure('CONFIGURATION');
 // One deadline covers authentication, headers and body reads of both provider calls.
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),10_000);
 async function call(method:'auth.test'|'conversations.list'|'conversations.info',query?:URLSearchParams){
  try{
   const response=await fetcher(`https://slack.com/api/${method}${query?'?'+query:''}`,{
    method:method==='auth.test'?'POST':'GET',headers:{Authorization:`Bearer ${input.token}`},
    redirect:'error',credentials:'omit',cache:'no-store',signal:controller.signal,
   });
   if(response.status===429){
    await response.body?.cancel();
    const raw=response.headers.get('Retry-After');const seconds=raw&&/^\d{1,7}$/.test(raw)?Number(raw):undefined;
    throw new SlackDirectoryFailure('RATE_LIMITED',seconds);
   }
   if(!response.ok){await response.body?.cancel();throw new SlackDirectoryFailure('UNAVAILABLE');}
   const reader=response.body?.getReader();if(!reader)throw new SlackDirectoryFailure('INVALID_RESPONSE');
   const chunks:Uint8Array[]=[];let size=0;
   try{while(true){const next=await reader.read();if(next.done)break;size+=next.value.byteLength;
    if(size>MAX_BYTES){await reader.cancel();throw new SlackDirectoryFailure('INVALID_RESPONSE');}chunks.push(next.value);
   }}finally{reader.releaseLock();}
   const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
   let value:unknown;try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new SlackDirectoryFailure('INVALID_RESPONSE');}
   if(value&&typeof value==='object'&&'ok' in value&&value.ok===false){
    const error='error' in value?value.error:undefined;
    throw new SlackDirectoryFailure(['invalid_auth','not_authed','token_revoked','token_expired','missing_scope','account_inactive','no_permission','channel_not_found','access_denied'].includes(String(error))?'ACCESS_DENIED':'UNAVAILABLE');
   }
   return value;
  }catch(error){if(error instanceof SlackDirectoryFailure)throw error;throw new SlackDirectoryFailure('UNAVAILABLE');}
 }
 try{
  const identity=auth.safeParse(await call('auth.test'));
  if(!identity.success)throw new SlackDirectoryFailure('INVALID_RESPONSE');
  if(identity.data.team_id!==input.expectedTeamId)throw new SlackDirectoryFailure('ACCESS_DENIED');
  return await operation(call,identity.data.team_id);
 }finally{clearTimeout(timer);}
}

/** A single directory page; callers preserve nextCursor even for empty filtered pages. */
export async function slackChannelPage(input:BotInput&{cursor?:string},fetcher:typeof fetch=fetch){
 if(!cursor.safeParse(input.cursor??'').success)throw new SlackDirectoryFailure('CONFIGURATION');
 return withSlackBot(input,async(call,verifiedTeamId)=>{
  const query=new URLSearchParams({types:'public_channel',exclude_archived:'true',limit:'100',team_id:input.expectedTeamId});
  if(input.cursor)query.set('cursor',input.cursor);
  const result=page.safeParse(await call('conversations.list',query));
  if(!result.success)throw new SlackDirectoryFailure('INVALID_RESPONSE');
  // Return only picker fields, never topics, member counts or arbitrary provider properties.
  return {teamId:verifiedTeamId,channels:result.data.channels.filter(c=>c.is_channel&&!c.is_private&&!c.is_archived).map(c=>({id:c.id,name:c.name})),nextCursor:result.data.response_metadata?.next_cursor??''};
 },fetcher);
}
/** Fresh selected-channel evidence; never accepts a display name supplied by the client. */
export async function slackChannelInfo(input:BotInput&{channelId:string},fetcher:typeof fetch=fetch){
 if(!z.string().regex(/^C[A-Z0-9]{1,63}$/).safeParse(input.channelId).success)throw new SlackDirectoryFailure('CONFIGURATION');
 return withSlackBot(input,async(call,verifiedTeamId)=>{
  const result=z.object({ok:z.literal(true),channel:channel.extend({context_team_id:teamId.optional()})}).safeParse(await call('conversations.info',new URLSearchParams({channel:input.channelId,include_num_members:'false',include_locale:'false'})));
  if(!result.success)throw new SlackDirectoryFailure('INVALID_RESPONSE');
  const c=result.data.channel;
  if(c.id!==input.channelId||!c.is_channel||c.is_private||c.is_archived||(c.context_team_id&&c.context_team_id!==verifiedTeamId))throw new SlackDirectoryFailure('ACCESS_DENIED');
  return {teamId:verifiedTeamId,channel:{id:c.id,name:c.name}};
 },fetcher);
}
