import { useEffect,useRef,useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { samePerson,type Identity } from '@chirp/shared/auth';
import type { SiteMapping } from '@chirp/shared/site-mappings';
import type { z } from 'zod';
import type { slackChannelSchema,slackMappingCatalogSchema } from '@chirp/shared/slack';
import type { SettingsAction,SettingsResult } from './settings-contract';
type Mapping=z.infer<typeof slackMappingCatalogSchema>['mappings'][number];
const key=(m:SiteMapping)=>m.domain+'\n'+m.pathPrefix;
export function SlackSettings({identity,onMappingsUpdated}:{identity:Identity;onMappingsUpdated:(rows:SiteMapping[])=>void}){
 const [busy,setBusy]=useState(false),[ready,setReady]=useState(false),[message,setMessage]=useState('');
 const [team,setTeam]=useState(''),[channels,setChannels]=useState<z.infer<typeof slackChannelSchema>[]>([]),[cursor,setCursor]=useState(''),[mappings,setMappings]=useState<Mapping[]>([]);
 const [selected,setSelected]=useState(''),[channel,setChannel]=useState(''),[enabled,setEnabled]=useState(true);
 const epoch=useRef(0),seen=useRef(new Set<string>());
 useEffect(()=>()=>{epoch.current++;},[identity.workspaceId,identity.notionUserId]);
 const mapping=mappings.find(m=>key(m)===selected);
 async function ask(action:SettingsAction,attempt:number){
  const reply=await browser.runtime.sendMessage({...action,expected:{workspaceId:identity.workspaceId,notionUserId:identity.notionUserId}}) as SettingsResult;
  if(attempt!==epoch.current)throw Error('This Settings page changed.');
  if(!reply||typeof reply.ok!=='boolean')throw Error('Could not reach Chirp. Reload Settings and retry.');
  if(reply.view&&(!reply.view.session||!samePerson(reply.view.session,identity))){setReady(false);throw Error('Your connection changed. Reload Settings before continuing.');}
  if(!reply.ok){if(reply.slackErrorCode==='RECONNECT')setReady(false);throw Error((reply.message??'Could not complete Slack setup.')+(reply.retryAfterSeconds!==undefined?' Wait '+reply.retryAfterSeconds+' seconds before retrying.':''));}
  return reply;
 }
 async function act(task:(attempt:number)=>Promise<void>){const attempt=++epoch.current;setBusy(true);setMessage('');try{await task(attempt);}catch(error){if(attempt===epoch.current)setMessage(error instanceof Error?error.message:'Could not complete Slack setup.');}finally{if(attempt===epoch.current)setBusy(false);}}
 function choose(value:string,rows=mappings){const found=rows.find(m=>key(m)===value);setSelected(found?value:'');setChannel(found?.slack?.channel.id??'');setEnabled(found?.slack?.enabled??true);}
 async function load(attempt:number){
  setReady(false);const directory=(await ask({type:'SETTINGS_SLACK_CHANNELS'},attempt)).slackChannels;if(!directory)throw Error('Could not load Slack channels.');
  const catalog=(await ask({type:'SETTINGS_SLACK_MAPPINGS',teamId:directory.teamId},attempt)).slackMappings;if(!catalog)throw Error('Could not load Slack mappings.');
  setTeam(directory.teamId);setChannels(directory.channels);setCursor(directory.nextCursor);seen.current=new Set();setMappings(catalog.mappings);choose(selected,catalog.mappings);setReady(true);
 }
 async function more(attempt:number){
  const next=(await ask({type:'SETTINGS_SLACK_CHANNELS',teamId:team,cursor},attempt)).slackChannels;if(!next)throw Error('Could not load more channels.');
  if(next.nextCursor&&(next.nextCursor===cursor||seen.current.has(next.nextCursor)))throw Error('Slack returned a repeated channel page. Reload Slack setup before continuing.');
  seen.current.add(cursor);setChannels(old=>[...new Map([...old,...next.channels].map(c=>[c.id,c])).values()]);setCursor(next.nextCursor);
 }
 async function save(attempt:number){
  if(!mapping)throw Error('Choose a saved site mapping.');const selectedChannel=channels.find(c=>c.id===channel)??(mapping.slack?.channel.id===channel?mapping.slack.channel:undefined);
  if(channel&&!selectedChannel)throw Error('Choose a channel from the dropdown.');
  const catalog=(await ask({type:'SETTINGS_SLACK_MAPPING_WRITE',teamId:team,input:{domain:mapping.domain,pathPrefix:mapping.pathPrefix,expectedRevision:mapping.revision,slack:selectedChannel?{teamId:team,channel:selectedChannel,enabled}:null}},attempt)).slackMappings;
  if(!catalog)throw Error('Could not confirm the saved preference. Reload Slack setup.');
  setMappings(catalog.mappings);choose(selected,catalog.mappings);const canonical=catalog.mappings.find(m=>key(m)===selected)?.slack?.channel;if(canonical)setChannels(old=>[...new Map([...old,canonical].map(c=>[c.id,c])).values()]);onMappingsUpdated(catalog.mappings.map(({slack,...row})=>row));setMessage('Slack preference saved. Slack posting is not available yet.');
 }
 return <section aria-labelledby="slack-heading"><h2 id="slack-heading">Slack notifications</h2>
  <p>Choose a channel for each saved site mapping. Slack posting is not available yet.</p>
  <div class="form-stack slack-setup"><div class="actions"><button class="secondary" disabled={busy} onClick={()=>void act(load)}>{ready?'Reload Slack setup':'Load Slack setup'}</button>{ready&&cursor&&<button class="secondary" disabled={busy} onClick={()=>void act(more)}>Load more channels</button>}</div>
   {ready&&<><div class="field"><label for="slack-site">Saved site mapping</label><select id="slack-site" disabled={busy} value={selected} onChange={e=>choose(e.currentTarget.value)}><option value="">Choose a saved site</option>{mappings.map(m=><option key={key(m)} value={key(m)}>{m.domain}{m.pathPrefix==='/'?'':m.pathPrefix} · {m.destination.project}</option>)}</select></div>
    {mappings.length===0&&<p class="hint">Save a site mapping above, then reload Slack setup.</p>}
    <div class="field"><label for="slack-channel">Slack channel</label><select id="slack-channel" disabled={busy||!mapping} value={channel} onChange={e=>setChannel(e.currentTarget.value)}><option value="">No Slack channel</option>{mapping?.slack&&!channels.some(c=>c.id===mapping.slack!.channel.id)&&<option value={mapping.slack.channel.id}>#{mapping.slack.channel.name} (saved)</option>}{channels.map(c=><option key={c.id} value={c.id}>#{c.name}</option>)}</select></div>
    <label class="slack-default"><input type="checkbox" checked={Boolean(channel)&&enabled} disabled={busy||!mapping||!channel} onChange={e=>setEnabled(e.currentTarget.checked)}/>Post to this channel by default</label>
    <button class="primary" disabled={busy||!mapping||(!channel&&!mapping.slack)} onClick={()=>void act(save)}>Save Slack preference</button>
   </>}
   <p role="status" aria-live="polite" class="status">{busy?'Working…':message}</p>
  </div>
 </section>;
}
