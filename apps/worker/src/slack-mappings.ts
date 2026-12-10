import { slackMappingCatalogSchema,slackMappingSchema,slackMappingWriteSchema } from '@chirp/shared/slack';
import { AuthFailure } from './auth';
import { requireSlackWorkspace } from './slack-access';
import type { Env,Session } from './session';

// Internal preparation, not routed. Future handler must verify the selected public channel with
// Slack before calling this; a typed channel ID/name from the extension is not provider evidence.
export async function saveVerifiedSlackMapping(env:Env,session:Session,input:unknown){
 const {teamId}=requireSlackWorkspace(env,session);
 const parsed=slackMappingWriteSchema.safeParse(input);
 if(!parsed.success)throw new AuthFailure(422,'INVALID_REQUEST','Check the selected channel and mapping revision.');
 const value=parsed.data;
 if(value.slack&&value.slack.teamId!==teamId)throw new AuthFailure(403,'INVALID_REQUEST','Choose a channel from the configured Slack workspace.');
 const changed=await env.AUTH_DB.prepare('UPDATE site_mappings SET slack_config=?,revision=revision+1 WHERE workspace_id=? AND domain=? AND path_prefix=? AND revision=? AND deleted=0 RETURNING revision')
  .bind(value.slack?JSON.stringify(value.slack):null,session.workspaceId,value.domain,value.pathPrefix,value.expectedRevision).first<{revision:number}>();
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
