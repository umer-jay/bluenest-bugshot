import { z } from 'zod';
import { slackTeamIdSchema } from '@chirp/shared/slack';
import { AuthFailure } from './auth';
import type { Env,Session } from './session';
export function slackConfiguration(env:Env){
 if(env.SLACK_DIRECTORY_ENABLED!=='1'||!z.uuid().safeParse(env.SLACK_NOTION_WORKSPACE_ID).success||!env.SLACK_TEAM_ID||!slackTeamIdSchema.safeParse(env.SLACK_TEAM_ID).success||!env.SLACK_BOT_TOKEN||/[\r\n]/.test(env.SLACK_BOT_TOKEN))
  throw new AuthFailure(503,'UNAVAILABLE','Slack channel discovery is not configured.');
 return {workspaceId:env.SLACK_NOTION_WORKSPACE_ID!,teamId:env.SLACK_TEAM_ID,token:env.SLACK_BOT_TOKEN};
}
export function requireSlackWorkspace(env:Env,session:Session){
 const config=slackConfiguration(env);
 if(session.workspaceId!==config.workspaceId)throw new AuthFailure(403,'INVALID_REQUEST','Slack channel discovery is not available for this workspace.');
 return {teamId:config.teamId,token:config.token};
}
