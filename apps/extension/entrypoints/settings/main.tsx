import { SlackSettings } from '../../src/SlackSettings';
import { domainSchema,pathPrefixSchema,type SiteMapping } from '@chirp/shared/site-mappings';
import { render } from 'preact';
import { useEffect,useState,useRef } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { loadEditorFonts } from '../../src/editor/assets';
import type { SetupReview } from '@chirp/shared/setup';
import type { DestinationInfo } from '@chirp/shared/destinations';
import type { SettingsAction,SettingsResult,SettingsView } from '../../src/settings-contract';
import './style.css';
function App(){
 const [view,setView]=useState<SettingsView|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[fatal,setFatal]=useState('');
 const [databases,setDatabases]=useState<DestinationInfo[]>([]),[databaseCursor,setDatabaseCursor]=useState<string|null>(null),[parents,setParents]=useState<{id:string;name:string}[]>([]),[pageCursor,setPageCursor]=useState<string|null>(null);
 const [selectedId,setSelectedId]=useState(''),[project,setProject]=useState(''),[review,setReview]=useState<SetupReview|null>(null),[mode,setMode]=useState<'existing'|'create'>('existing');
 const [parentId,setParentId]=useState(''),[title,setTitle]=useState('Bugs'),[newProject,setNewProject]=useState('General'),[operationId,setOperationId]=useState<string>(()=>crypto.randomUUID());
 const [mappings,setMappings]=useState<SiteMapping[]|null>(null),[domain,setDomain]=useState(''),[pathPrefix,setPathPrefix]=useState('/');
 const [mappingEpoch,setMappingEpoch]=useState(0);
 const epochRef=useRef(0);
 async function run(action:SettingsAction,success=''){
  const epoch=++epochRef.current;
  setBusy(true);setMessage('');
  try{const mutation=['SETTINGS_CREATE','SETTINGS_REPAIR','SETTINGS_SELECT','SETTINGS_DISCONNECT','SETTINGS_MAPPINGS','SETTINGS_MAPPING_WRITE'].includes(action.type);if(mutation&&!view?.session)throw Error('Connect to Notion first.');const message=mutation?{...action,expected:{workspaceId:view!.session!.workspaceId,notionUserId:view!.session!.notionUserId}}:action;const result=await browser.runtime.sendMessage(message) as SettingsResult;if(epoch!==epochRef.current)return false;if(!result||typeof result.ok!=='boolean')throw Error('Could not reach Chirp. Reload this page and retry.');
   if(result.view){if(view?.session?.workspaceId!==result.view.session?.workspaceId||view?.session?.notionUserId!==result.view.session?.notionUserId){setMappings(null);setDomain('');setPathPrefix('/');setDatabases([]);setDatabaseCursor(null);setParents([]);setPageCursor(null);setReview(null);setSelectedId('');setProject('');setParentId('');setTitle('Bugs');setNewProject('General');setOperationId(crypto.randomUUID());}setView(result.view);const creation=result.view.creation;if(creation&&(['prepared','creating','uncertain','created'].includes(creation.state)||action.type==='SETTINGS_STATUS'&&creation.state==='ready')){setOperationId(creation.operationId);setParentId(creation.parentPageId);setTitle(creation.title);setNewProject(creation.project);}}
   if(result.mappings){setMappings(result.mappings);setMappingEpoch(v=>v+1);}
   if(result.catalog){setDatabases(old=>[...new Map([...old,...result.catalog!.destinations].map(item=>[item.id,item])).values()]);setDatabaseCursor(result.catalog.nextCursor);}
   if(result.parents){setParents(old=>[...new Map([...old,...result.parents!.pages].map(item=>[item.id,item])).values()]);setPageCursor(result.parents.nextCursor);}
   if(result.review){setReview(result.review);setSelectedId(result.review.id);setProject(old=>result.review!.projects.includes(old)?old:result.view?.selected?.dataSourceId===result.review!.id?result.view.selected.project:result.review!.projects[0]??'');}
   if(!result.ok){setMessage(result.message??'Could not complete this step. Your saved reports are kept.');return false;}
   setMessage(success);return true;
  }catch(error){if(epoch!==epochRef.current)return false;setMessage(error instanceof Error?error.message:'Could not reach Chirp. Your saved reports are kept.');return false;}finally{if(epoch===epochRef.current)setBusy(false);}
 }
 useEffect(()=>{void loadEditorFonts().catch(()=>setFatal('Could not load Chirp’s fonts. Reload this page.'));void run({type:'SETTINGS_STATUS'});},[]);
 const creation=view?.creation,unknown=creation&&['creating','uncertain'].includes(creation.state)&&!creation.databaseId,ready=creation?.state==='ready'&&creation.operationId===operationId;
 function newCreation(){setOperationId(crypto.randomUUID());setMode('create');setMessage('');}
 return <main class="settings-page">
  <header><p class="brand">Chirp</p><h1>Settings</h1><p>Connect Notion and choose where new reports go.</p></header>
  {fatal&&<p role="alert">{fatal}</p>}
  <section aria-labelledby="connection-heading"><div class="section-heading"><h2 id="connection-heading">Notion connection</h2>{view?.session?<button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_DISCONNECT'},'Disconnected. Your saved reports are kept.')}>Disconnect</button>:<button class="primary" disabled={busy} onClick={()=>void run({type:'SETTINGS_CONNECT'},'Connected to Notion.')}>Connect to Notion</button>}</div>
   <p>{view?.session?<>{view.session.workspaceName} · {view.session.personName}</>:'Connect your own Notion account to create reports.'}</p>
  </section>
  {view?.session&&<>
   <section aria-labelledby="destination-heading"><h2 id="destination-heading">Report destination</h2>
    <p>{view.selected?<>Saved project: <strong>{view.selected.project}</strong>. Existing reports keep their saved destination.</>:'Choose a database and project for new reports.'}</p>
    <nav aria-label="Database setup"><button class={mode==='existing'?'active-tab':'secondary'} disabled={busy} onClick={()=>setMode('existing')}>Connect existing</button><button class={mode==='create'?'active-tab':'secondary'} disabled={busy} onClick={()=>setMode('create')}>Create new</button></nav>
    {mode==='existing'?<div class="form-stack">
     <div class="field"><label for="database">Database</label><select id="database" value={selectedId} disabled={busy} onChange={e=>{setSelectedId(e.currentTarget.value);setReview(null);setProject('');}}><option value="">Choose a database</option>{databases.map(db=><option key={db.id} value={db.id}>{db.name}</option>)}</select></div>
     <div class="actions"><button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_DATABASES'})}>Load databases</button>{databaseCursor&&<button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_DATABASES',cursor:databaseCursor})}>Load more databases</button>}<button class="secondary" disabled={busy||!selectedId} onClick={()=>void run({type:'SETTINGS_INSPECT',dataSourceId:selectedId})}>Check database</button></div>
    </div>:<div class="form-stack">
     {unknown&&<p class="notice">A database may already have been created. Find it under Connect existing before creating another.</p>}
     {ready&&<div class="notice">Database created and selected. <button class="text-button" disabled={busy} onClick={newCreation}>Create another database</button></div>}
     <div class="field"><label for="parent-page">Parent page</label><select id="parent-page" disabled={busy||Boolean(unknown)||ready} value={parentId} onChange={e=>setParentId(e.currentTarget.value)}><option value="">Choose a page</option>{parents.map(page=><option key={page.id} value={page.id}>{page.name}</option>)}</select></div>
     <div class="actions"><button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_PAGES'})}>Load pages</button>{pageCursor&&<button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_PAGES',cursor:pageCursor})}>Load more pages</button>}</div>
     <div class="field"><label for="database-name">Database name</label><input id="database-name" disabled={busy||Boolean(unknown)||ready} maxLength={180} value={title} onInput={e=>setTitle(e.currentTarget.value)}/></div>
     <div class="field"><label for="initial-project">Initial project</label><input id="initial-project" disabled={busy||Boolean(unknown)||ready} maxLength={100} value={newProject} onInput={e=>setNewProject(e.currentTarget.value)}/></div>
     <p class="hint">Creates an inline Bugs database on the selected page, with report fields, people and workflow options.</p>
     <button class="primary" disabled={busy||Boolean(unknown)||ready||!parentId||!title.trim()||!newProject.trim()} onClick={()=>void run({type:'SETTINGS_CREATE',input:{operationId,parentPageId:parentId,title,project:newProject}},'Database created and selected.')}>{creation?.databaseId&&creation.operationId===operationId?'Finish database setup':'Create database'}</button>
    </div>}
    {review&&<div class="review" aria-label="Database check"><h3>{review.name}</h3>
     <p>{review.compatible?'This database can receive reports.':'This database needs attention before it can receive reports.'}</p>
     {review.missing.length>0&&<><p>Missing columns: {review.missing.join(', ')}.</p>{review.missing.includes('Project')&&<div class="field"><label for="repair-project">Initial project for the missing Project column</label><input id="repair-project" maxLength={100} value={newProject} disabled={busy} onInput={e=>setNewProject(e.currentTarget.value)}/></div>}<button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_REPAIR',dataSourceId:review.id,fingerprint:review.fingerprint,project:newProject},'Missing columns checked. Existing columns were kept.')}>Add the missing columns</button></>}
     {review.manual.length>0&&<div class="notice"><p>Fix these in Notion, then check again:</p><ul>{review.manual.map(item=><li key={item}>{item}</li>)}</ul></div>}
     {review.projects.length>0&&<div class="field"><label for="project">Project</label><select id="project" disabled={busy} value={project} onChange={e=>setProject(e.currentTarget.value)}>{review.projects.map(name=><option value={name} key={name}>{name}</option>)}</select></div>}
     <div class="actions"><button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_INSPECT',dataSourceId:review.id})}>Check again</button><button class="primary" disabled={busy||!review.compatible||!review.projects.includes(project)} onClick={()=>void run({type:'SETTINGS_SELECT',destination:{dataSourceId:review.id,project}},'Destination saved for new reports.')}>Use this database</button></div>
    </div>}
   </section>
  </>}
  {view?.session&&<section aria-labelledby="mappings-heading"><h2 id="mappings-heading">Shared site mappings</h2>
   <p>Choose the database and project above, then map a site. Every teammate in this workspace uses the same list. The longest matching path wins; subdomains are separate sites.</p>
   <div class="form-stack">
    <button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_MAPPINGS'})}>Reload site mappings</button>
    {mappings!==null&&<>
     <div class="field"><label for="site-domain">Site domain</label><input id="site-domain" value={domain} placeholder="example.com" disabled={busy} onInput={e=>setDomain(e.currentTarget.value)}/></div>
     <div class="field"><label for="site-path">Path prefix (optional)</label><input id="site-path" value={pathPrefix} placeholder="/" disabled={busy} onInput={e=>setPathPrefix(e.currentTarget.value)}/></div>
     <p>{review?.compatible&&project?<>Map to <strong>{review.name} · {project}</strong>.</>:'Check a database and select its project above first.'}</p>
     <button class="primary" disabled={busy||!domain.trim()||!review?.compatible||!review.projects.includes(project)} onClick={()=>{
      const host=domainSchema.safeParse(domain),path=pathPrefixSchema.safeParse(pathPrefix);if(!host.success||!path.success){setMessage('Enter a domain such as example.com and a path such as /shop.');return;}
      const prior=mappings.find(m=>m.domain===host.data&&m.pathPrefix===path.data);
      void run({type:'SETTINGS_MAPPING_WRITE',input:{action:'save',domain:host.data,pathPrefix:path.data,destination:{dataSourceId:review!.id,project},expectedRevision:prior?.revision??0}},'Shared site mapping saved. New captures will use it.');
     }}>Save site mapping</button>
     {mappings.length===0?<p>No sites mapped yet.</p>:<ul class="mapping-list">{mappings.map(m=><li key={m.domain+m.pathPrefix}><div><strong>{m.domain}{m.pathPrefix==='/'?'':m.pathPrefix}</strong><p>{m.destination.project}</p></div><div class="actions"><button class="secondary" disabled={busy} onClick={()=>{setDomain(m.domain);setPathPrefix(m.pathPrefix);void run({type:'SETTINGS_INSPECT',dataSourceId:m.destination.dataSourceId}).then(ok=>{if(ok)setProject(m.destination.project);});}}>Edit mapping</button><button class="secondary" disabled={busy} onClick={()=>void run({type:'SETTINGS_MAPPING_WRITE',input:{action:'remove',domain:m.domain,pathPrefix:m.pathPrefix,expectedRevision:m.revision}},'Shared site mapping removed. Existing reports are unchanged.')}>Remove mapping</button></div></li>)}</ul>}
    </>}
   </div>
  </section>}
  {view?.session&&<SlackSettings key={view.session.workspaceId+view.session.notionUserId+mappingEpoch} identity={view.session} onMappingsUpdated={rows=>setMappings(rows)}/>}
  <p class="status" role="status" aria-live="polite">{busy?'Working…':message}</p>
 </main>;
}
render(<App/>,document.getElementById('app')!);
