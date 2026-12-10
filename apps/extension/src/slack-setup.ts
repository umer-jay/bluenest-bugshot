import { slackCursorSchema,slackDirectoryPageSchema,slackMappingCatalogSchema,slackMappingWriteSchema,slackTeamIdSchema } from '@chirp/shared/slack';
import { samePerson,type Identity } from '@chirp/shared/auth';
import { api,getConnection } from './auth';

export class SlackSetupFailure extends Error{
 constructor(readonly code:'RECONNECT'|'CHANGED'|'UNAVAILABLE'|'RATE_LIMITED'|'ACCESS_DENIED'|'INVALID_RESPONSE',readonly retryAfterSeconds?:number){
  super(code==='RECONNECT'?'Reconnect with the same person and workspace. Your saved reports are kept.':code==='CHANGED'?'This mapping changed. Reload site mappings before trying again.':code==='RATE_LIMITED'?'Slack is rate limited. Try again later.':code==='ACCESS_DENIED'?'Slack setup is not available for this workspace.':'Slack setup is unavailable. Your saved reports are kept.');this.name='SlackSetupFailure';
 }
}
async function connectionFor(identity:Identity,expectedCredential?:string){
 const connection=await getConnection();if(!connection||!samePerson(connection.session,identity)||(expectedCredential!==undefined&&connection.credential!==expectedCredential))throw new SlackSetupFailure('RECONNECT');return connection;
}
async function request(identity:Identity,path:string,init:RequestInit={}){
 const connection=await connectionFor(identity);let response:Response;
 try{response=await api(path,init,connection.credential);}catch{throw new SlackSetupFailure('UNAVAILABLE');}
 // A reply from an earlier login must not populate another account's picker, even for the same person.
 await connectionFor(identity,connection.credential);
 if(!response.ok){
  const code=response.status===401?'RECONNECT':response.status===403?'ACCESS_DENIED':response.status===409?'CHANGED':response.status===429?'RATE_LIMITED':'UNAVAILABLE';
  const retry=response.headers.get('Retry-After');try{await response.body?.cancel();}catch{/* Error responses never expose raw transport exceptions. */}
  throw new SlackSetupFailure(code,code==='RATE_LIMITED'&&retry&&/^\d{1,7}$/.test(retry)?Number(retry):undefined);
 }
 let value:unknown;try{value=await response.json();}catch{throw new SlackSetupFailure('INVALID_RESPONSE');}
 await connectionFor(identity,connection.credential);return value;
}
/** Preparation only: no UI/background handler calls these until Slack activation is approved. */
export async function slackChannels(identity:Identity,options:{cursor?:string;expectedTeamId?:string}={}){
 const cursor=slackCursorSchema.safeParse(options.cursor??'');
 if(!cursor.success||(options.expectedTeamId!==undefined&&!slackTeamIdSchema.safeParse(options.expectedTeamId).success)||(cursor.data&&!options.expectedTeamId))throw new SlackSetupFailure('INVALID_RESPONSE');
 const value=slackDirectoryPageSchema.safeParse(await request(identity,'/v1/slack/channels',cursor.data?{headers:{'X-Chirp-Cursor':cursor.data}}:{}));
 if(!value.success||(options.expectedTeamId&&value.data.teamId!==options.expectedTeamId))throw new SlackSetupFailure('INVALID_RESPONSE');return value.data;
}
export async function sharedSlackMappings(identity:Identity,expectedTeamId:string,write?:unknown){
 if(!slackTeamIdSchema.safeParse(expectedTeamId).success)throw new SlackSetupFailure('INVALID_RESPONSE');
 const selection=write===undefined?undefined:slackMappingWriteSchema.safeParse(write);
 if(selection&&(!selection.success||(selection.data.slack&&selection.data.slack.teamId!==expectedTeamId)))throw new SlackSetupFailure('INVALID_RESPONSE');
 const value=slackMappingCatalogSchema.safeParse(await request(identity,'/v1/slack/mappings',selection?.success?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(selection.data)}:{}));
 if(!value.success||value.data.workspaceId!==identity.workspaceId||value.data.mappings.some(m=>m.slack&&m.slack.teamId!==expectedTeamId))throw new SlackSetupFailure('INVALID_RESPONSE');return value.data;
}
