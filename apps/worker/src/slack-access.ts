import { AuthFailure } from './auth';
import type { Env,Session } from './session';
export function requireSlackWorkspace(env:Env,session:Session){
 if(env.SLACK_DIRECTORY_ENABLED!=='1'||!env.SLACK_NOTION_WORKSPACE_ID||!env.SLACK_TEAM_ID||!env.SLACK_BOT_TOKEN)
  throw new AuthFailure(503,'UNAVAILABLE','Slack channel discovery is not configured.');
 if(session.workspaceId!==env.SLACK_NOTION_WORKSPACE_ID)
  throw new AuthFailure(403,'INVALID_REQUEST','Slack channel discovery is not available for this workspace.');
 return {teamId:env.SLACK_TEAM_ID,token:env.SLACK_BOT_TOKEN};
}
