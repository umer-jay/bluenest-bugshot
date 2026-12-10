import { requireSlackWorkspace } from './slack-access';
import { AuthFailure } from './auth';
import { slackChannelPage,SlackDirectoryFailure } from './slack-directory';
import type { Env,Session } from './session';

export async function slackDirectory(request:Request,env:Env,session:Session,headers:Headers){
 if(new URL(request.url).search)throw new AuthFailure(400,'INVALID_REQUEST','Slack discovery takes no query.');
 const config=requireSlackWorkspace(env,session);
 const cursor=request.headers.get('X-Chirp-Cursor')??'';
 if(cursor.length>1024||/[\x00-\x20\x7f]/.test(cursor))throw new AuthFailure(400,'INVALID_REQUEST','Check the Slack channel cursor.');
 try{
  const result=await slackChannelPage({token:config.token,expectedTeamId:config.teamId,cursor});
  return Response.json(result,{headers});
 }catch(error){return slackFailureResponse(error,headers);}
}

export function slackFailureResponse(error:unknown,headers:Headers):Response{
  if(!(error instanceof SlackDirectoryFailure))throw error;
  const limited=error.code==='RATE_LIMITED';
  if(limited&&error.retryAfterSeconds!==undefined)headers.set('Retry-After',String(error.retryAfterSeconds));
  return Response.json({ok:false,error:{code:'UNAVAILABLE',message:limited?'Slack is rate limited. Try again later.':'Slack channel discovery is unavailable. Contact your administrator.',retryable:limited||error.code==='UNAVAILABLE',...(limited&&error.retryAfterSeconds!==undefined?{retryAfterSeconds:error.retryAfterSeconds}:{})}},{status:limited?429:503,headers});
}
