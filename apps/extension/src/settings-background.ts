import { slackChannels,sharedSlackMappings,SlackSetupFailure } from './slack-setup';
import { sharedMappings } from './site-mappings';
import { browser } from 'wxt/browser';
import { z } from 'zod';
import { createDatabaseSchema,bugsProperties,accessibleParentPages,inspectSetupSource,repairMissingColumns,type CreateDatabaseInput } from '@chirp/shared/setup';
import { listDestinations } from '@chirp/shared/notion-destinations';
import { AuthFailure,NotionFailure,type NotionClient } from '@chirp/shared/notion';
import { samePerson,type Identity } from '@chirp/shared/auth';
import { connect,disconnect,getConnection } from './auth';
import { metadataNotion } from './direct-metadata';
import { preferredDestination,savePreferredDestination,readCreation,writeCreation } from './settings-store';
import { settingsMessageSchema,type SettingsMessage,type SettingsResult,type SettingsView,type Creation } from './settings-contract';
export function settingsSender(sender:{id?:string|undefined;url?:string|undefined}){return sender.id===browser.runtime.id&&sender.url===browser.runtime.getURL('/settings.html');}
export async function settingsView():Promise<SettingsView>{const connection=await getConnection();return connection?{session:connection.session,selected:await preferredDestination(connection.session),creation:await readCreation(connection.session)}:{session:null,selected:null,creation:null};}
async function stillConnected(identity:Identity){const c=await getConnection();if(!c||!samePerson(c.session,identity))throw Error('Reconnect with the same person and workspace. Your saved reports are kept.');}
async function finishCreation(notion:NotionClient,identity:Identity,intent:Creation){
 if(!intent.databaseId)throw Error('The creation result is uncertain. Find the database in Connect existing before creating another.');
 const db=z.object({id:z.uuid(),parent:z.object({type:z.literal('page_id'),page_id:z.uuid()}),data_sources:z.array(z.object({id:z.uuid()})).max(100),archived:z.boolean().optional(),in_trash:z.boolean().optional()}).parse(await notion('/databases/'+intent.databaseId));
 if(db.id!==intent.databaseId||db.parent.page_id!==intent.parentPageId||db.archived||db.in_trash||db.data_sources.length!==1)throw Error('The created database could not be confirmed. Check it in Notion, then connect it here.');
 const id=db.data_sources[0]!.id,review=await inspectSetupSource(notion,id);if(!review.compatible||!review.projects.includes(intent.project))throw Error('The created database needs attention. Inspect it before choosing it.');
 await stillConnected(identity);await savePreferredDestination(identity,{dataSourceId:id,project:intent.project});await writeCreation(identity,{...intent,state:'ready',dataSourceId:id});return review;
}
async function createDatabase(notion:NotionClient,identity:Identity,input:CreateDatabaseInput){
 const value=createDatabaseSchema.parse(input),prior=await readCreation(identity);
 if(prior?.operationId===value.operationId){
  if(['parentPageId','title','project'].some(k=>prior[k as keyof CreateDatabaseInput]!==value[k as keyof CreateDatabaseInput]))throw Error('The saved creation details changed. Start a separate database setup.');
  if(prior.state==='ready'||prior.state==='created'||prior.databaseId)return finishCreation(notion,identity,prior);
  if(prior.state==='resolved')throw Error('Choose Create another database to start a separate setup.');
  if(prior.state==='creating'||prior.state==='uncertain')throw Error('The creation result is uncertain. Find the database in Connect existing before creating another.');
 }
 if(prior&&prior.operationId!==value.operationId&&['creating','uncertain','created'].includes(prior.state))throw Error('Finish the saved database setup before creating another.');
 let intent:Creation={...value,state:'prepared'};await writeCreation(identity,intent);
 const parent=z.object({id:z.uuid(),parent:z.object({type:z.string()}),archived:z.boolean().optional(),in_trash:z.boolean().optional(),is_locked:z.boolean().optional()}).parse(await notion('/pages/'+value.parentPageId));
 if(parent.id!==value.parentPageId||['database_id','data_source_id'].includes(parent.parent.type)||parent.archived||parent.in_trash||parent.is_locked)throw Error('Choose an accessible regular Notion page.');
 await stillConnected(identity);intent={...intent,state:'creating'};await writeCreation(identity,intent);
 let created:unknown;
 try{created=await notion('/databases','POST',{parent:{type:'page_id',page_id:value.parentPageId},title:[{type:'text',text:{content:value.title}}],is_inline:true,initial_data_source:{properties:bugsProperties(value.project)}});}
 catch(e){await writeCreation(identity,{...intent,state:e instanceof AuthFailure||e instanceof NotionFailure&&!e.uncertain?'prepared':'uncertain'});throw e;}
 try{const id=z.object({id:z.uuid()}).parse(created).id;intent={...intent,state:'created',databaseId:id};await writeCreation(identity,intent);}
 catch{await writeCreation(identity,{...intent,state:'uncertain'});throw Error('The creation result is uncertain. Find the database in Connect existing before creating another.');}
 return finishCreation(notion,identity,intent);
}
async function finishSlackResult(identity:Identity,result:Pick<SettingsResult,'slackChannels'|'slackMappings'>):Promise<SettingsResult>{
 const view=await settingsView();if(!view.session||!samePerson(view.session,identity))throw new SlackSetupFailure('RECONNECT');return {ok:true,...result,view};
}
export async function handleSettingsMessage(raw:unknown):Promise<SettingsResult>{
 const parsed=settingsMessageSchema.safeParse(raw);if(!parsed.success)return {ok:false,message:'Could not read this setup action. Your saved reports are kept.'};const message:SettingsMessage=parsed.data;
 try{
  if(message.type==='SETTINGS_CONNECT'){await connect();return {ok:true,view:await settingsView()};}
  if(message.type==='SETTINGS_DISCONNECT'){const c=await getConnection();if(!c||c.session.workspaceId!==message.expected.workspaceId||c.session.notionUserId!==message.expected.notionUserId)throw Error('Reconnect this Settings page before changing the connected account.');await disconnect();return {ok:true,view:await settingsView()};}
  if(message.type==='SETTINGS_STATUS')return {ok:true,view:await settingsView()};
  const connection=await getConnection();if(!connection)throw Error('Connect to Notion to finish setup.');const identity=connection.session;if('expected' in message&&(message.expected.workspaceId!==identity.workspaceId||message.expected.notionUserId!==identity.notionUserId))throw Error('Reconnect this Settings page before changing the connected account.');if(message.type==='SETTINGS_MAPPINGS'||message.type==='SETTINGS_MAPPING_WRITE'){const catalog=await sharedMappings(identity,message.type==='SETTINGS_MAPPING_WRITE'?message.input:undefined);return {ok:true,mappings:catalog.mappings,view:await settingsView()};}if(message.type==='SETTINGS_SLACK_CHANNELS')return await finishSlackResult(identity,{slackChannels:await slackChannels(identity,{...(message.cursor!==undefined?{cursor:message.cursor}:{}),...(message.teamId?{expectedTeamId:message.teamId}:{})})});
  if(message.type==='SETTINGS_SLACK_MAPPINGS'||message.type==='SETTINGS_SLACK_MAPPING_WRITE')return await finishSlackResult(identity,{slackMappings:await sharedSlackMappings(identity,message.teamId,message.type==='SETTINGS_SLACK_MAPPING_WRITE'?message.input:undefined)});
  const notion=await metadataNotion(identity);
  if(message.type==='SETTINGS_DATABASES')return {ok:true,catalog:await listDestinations(notion,message.cursor),view:await settingsView()};
  if(message.type==='SETTINGS_PAGES')return {ok:true,parents:await accessibleParentPages(notion,message.cursor),view:await settingsView()};
  if(message.type==='SETTINGS_INSPECT')return {ok:true,review:await inspectSetupSource(notion,message.dataSourceId),view:await settingsView()};
  if(message.type==='SETTINGS_REPAIR')return {ok:true,review:await repairMissingColumns(notion,message.dataSourceId,message.fingerprint,message.project),view:await settingsView()};
  if(message.type==='SETTINGS_CREATE')return {ok:true,review:await createDatabase(notion,identity,message.input),view:await settingsView()};
  const review=await inspectSetupSource(notion,message.destination.dataSourceId);
  if(!review.compatible||!review.projects.includes(message.destination.project))throw Error('Fix the listed database issues and choose an available project before using it.');
  await stillConnected(identity);await savePreferredDestination(identity,message.destination);
  const prior=await readCreation(identity);if(prior&&['creating','uncertain'].includes(prior.state))await writeCreation(identity,{...prior,state:'resolved'});
  return {ok:true,review,view:await settingsView()};
 }catch(error){
  if(error instanceof SlackSetupFailure)return {ok:false,message:error.message,slackErrorCode:error.code,...(error.retryAfterSeconds!==undefined?{retryAfterSeconds:error.retryAfterSeconds}:{})};
  const status=error instanceof NotionFailure||error instanceof AuthFailure?error.status:undefined;
  const text=status===401?'Reconnect to Notion with the same person and workspace. Your saved reports are kept.':status===403?'Chirp cannot access or change this item. Check page sharing and the connection’s content permissions.':status===429?'Notion is busy. Wait, then retry; your setup and reports are saved.':error instanceof NotionFailure?'Could not complete Notion setup. Your saved reports are kept. Retry checking the database.':error instanceof Error&&/^(The |Choose |Finish |Fix |Connect |Reconnect |Could not |This |Rename )/.test(error.message)?error.message:'Could not complete setup. Your saved reports are kept.';
  return {ok:false,message:text,...await settingsView().then(view=>({view})).catch(()=>({}))};
 }
}
