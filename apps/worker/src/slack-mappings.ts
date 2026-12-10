import { slackMappingCatalogSchema,slackMappingSchema,slackMappingWriteSchema } from '@chirp/shared/slack';
import { slackChannelInfo } from './slack-directory';
import { AuthFailure } from './auth';
import { requireSlackWorkspace } from './slack-access';
import type { Env,Session } from './session';

// Internal preparation, not routed. Every non-null selection is freshly verified before storage.
export async function saveVerifiedSlackMapping(env:Env,session:Session,input:unknown){
 const {teamId,token}=requireSlackWorkspace(env,session);
 const parsed=slackMappingWriteSchema.safeParse(input);
 if(!parsed.success)throw new AuthFailure(422,'INVALID_REQUEST','Check the selected channel and mapping revision.');
 const value=parsed.data;
 if(value.slack&&value.slack.teamId!==teamId)throw new AuthFailure(403,'INVALID_REQUEST','Choose a channel from the configured Slack workspace.');
 const verified=value.slack?await slackChannelInfo({token,expectedTeamId:teamId,channelId:value.slack.channel.id}):null;
 const config=verified?{...verified,enabled:value.slack!.enabled}:null;
 // Verification can take seconds. Recheck revocation/identity in the write statement itself,
 // not just before the provider call; no intervening logout may persist a delayed selection.
 const changed=await env.AUTH_DB.prepare(`UPDATE site_mappings SET slack_config=?,revision=revision+1
  WHERE workspace_id=? AND domain=? AND path_prefix=? AND revision=? AND deleted=0
  AND EXISTS (SELECT 1 FROM sessions s JOIN connections c ON c.id=s.connection_id AND c.generation=s.generation
   WHERE s.credential_hash=? AND s.revoked_at IS NULL AND s.expires_at>?
   AND c.id=? AND c.generation=? AND c.workspace_id=? AND c.notion_user_id=? AND c.status='active')
  RETURNING revision`)
  .bind(config?JSON.stringify(config):null,session.workspaceId,value.domain,value.pathPrefix,value.expectedRevision,session.credentialHash,Date.now(),session.connectionId,session.generation,session.workspaceId,session.notionUserId).first<{revision:number}>();
 if(!changed)throw new AuthFailure(409,'INVALID_REQUEST','This mapping changed. Reload site mappings before trying again.');
 return changed.revision;
}
export async function slackMappingCatalog(env:Env,session:Session){
 const {teamId}=requireSlackWorkspace(env,session);
 const rows=await env.AUTH_DB.prepare('SELECT domain,path_prefix AS pathPrefix,data_source_id AS dataSourceId,project,revision,slack_config AS slackConfig FROM site_mappings WHERE workspace_id=? AND deleted=0 ORDER BY domain,path_prefix LIMIT 200')
  .bind(session.workspaceId).all<{domain:string;pathPrefix:string;dataSourceId:string;project:string;revision:number;slackConfig:string|null}>();
 return slackMappingCatalogSchema.parse({version:2,workspaceId:session.workspaceId,mappings:rows.results.map(({slackConfig,dataSourceId,project,...row})=>{
  const stored=slackConfig===null?null:slackMappingSchema.parse(JSON.parse(slackConfig));
  // A changed bot/team configuration must not surface an old team's channel as usable.
  return {...row,destination:{dataSourceId,project},slack:stored?.teamId===teamId?stored:null};
 })});
}
