import { databasePeoplePageSchema } from '@chirp/shared/database-people';
import { attachmentFiles,stageAttachment } from '../local-attachments';
import { ATTACHMENT_MAX_BYTES,ATTACHMENT_MAX_FILES } from '@chirp/shared/attachments';
import { destinationPageSchema,type DestinationInfo } from '@chirp/shared/destinations';
import { useEffect, useRef, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { proofFieldOptionsSchema, type ProofFieldOptions } from '@chirp/shared/fields';
import { sendResultSchema } from '@chirp/shared/send';
import { readProof } from '../proof-store';
import { fieldsEqual, validEditableReport, validRevision, type EditableReport, type EditorMessage, type EditorReply, type SavedEditorView } from '../editor-contract';
import { type Destination, type EditorDraft } from './Editor';
import { AnnotatedEditor } from './AnnotatedEditor';
import type { AnnotationDocument, AnnotationOutputs } from './annotations';

export function savedEditorTarget(search: string, hash = '') {
  const params = new URLSearchParams(search);
  const tab = params.get('tabId'); const chirpId = params.get('chirpId');
  if (hash || [...params.keys()].length !== 2 || !tab || !/^(0|[1-9]\d*)$/.test(tab) || !Number.isSafeInteger(Number(tab)) || !chirpId || !/^[A-Za-z0-9_-]{16,32}$/.test(chirpId)) return null;
  return { tabId: Number(tab), chirpId };
}
type Target = NonNullable<ReturnType<typeof savedEditorTarget>>;
async function request(message: EditorMessage): Promise<SavedEditorView> {
  let result: EditorReply;
  try { result = await browser.runtime.sendMessage(message) as EditorReply; }
  catch { throw Error('Could not reach Chirp. Keep this editor open and retry.'); }
  if (!result || typeof result.ok !== 'boolean') throw Error('Could not reach Chirp. Keep this editor open and retry.');
  if (!result.ok) throw Error(result.message);
  if (result.view.tabId !== message.tabId || result.view.chirpId !== message.chirpId || !validRevision(result.view.revision) || !validEditableReport(result.view.fields)) throw Error('The saved report changed. Reopen it from the capture page.');
  return result.view;
}
const formFields = (draft: EditorDraft): EditableReport => ({ title: draft.title, description: draft.description, priority: draft.priority, ...(draft.deadline?{deadline:draft.deadline}:{}), ...(draft.assigneeId?{assigneeId:draft.assigneeId}:{}) });
async function formDraft(view: SavedEditorView): Promise<EditorDraft> {
  return { ...view.fields, destinationId: view.destination.dataSourceId, projectId: view.destination.project, deadline: view.fields.deadline??'', assigneeId: view.fields.assigneeId??'', postToSlack: view.slackPreference?.enabled??false, attachments: await attachmentFiles(view.attachments??[]) };
}
const safeError = (error: unknown) => error instanceof Error ? error.message : 'Could not save this report. Keep the editor open.';

export function SavedEditor({ target,onClose }: { target: Target | null;onClose?:()=>Promise<void> }) {
  const [catalog,setCatalog]=useState<DestinationInfo[]|null>(null);
  const [catalogError,setCatalogError]=useState('');
  const [selectedInfo,setSelectedInfo]=useState<DestinationInfo|null>(null);
  const catalogEpoch=useRef(0);
  const catalogPending=useRef<number|null>(null);
  const [loadingCatalog,setLoadingCatalog]=useState(false);
  async function loadCatalog(){
    if(!target||catalogPending.current===catalogEpoch.current)return;const epoch=++catalogEpoch.current;catalogPending.current=epoch;setLoadingCatalog(true);setCatalogError('');
    try{
      let cursor:string|undefined;const seen=new Set<string>(),items=new Map<string,DestinationInfo>();
      for(let page=0;page<20;page++){
        const reply=await request({type:'EDITOR_DESTINATIONS',...target,...(cursor?{cursor}:{})});
        const data=destinationPageSchema.parse(reply.catalog);data.destinations.forEach(item=>items.set(item.id,item));
        if(!data.nextCursor){if(alive.current&&catalogEpoch.current===epoch)setCatalog([...items.values()]);return;}
        if(seen.has(data.nextCursor))throw Error('Database pagination repeated.');seen.add(data.nextCursor);cursor=data.nextCursor;
      }throw Error('Too many databases.');
    }catch{if(alive.current&&catalogEpoch.current===epoch)setCatalogError('Could not finish loading databases. Your selected database and report are kept. Retry.');}
    finally{if(catalogPending.current===epoch){catalogPending.current=null;if(alive.current&&catalogEpoch.current===epoch)setLoadingCatalog(false);}}
  }
  const [fieldOptions,setFieldOptions]=useState<{editable:ProofFieldOptions['editable'];people:ProofFieldOptions['people']}|null>(null);
  const [fieldError,setFieldError]=useState('');
  const [loadingFields,setLoadingFields]=useState(false);
  const optionsEpoch=useRef(0);
  const [databasePeopleCursor,setDatabasePeopleCursor]=useState<string|null|undefined>(undefined),[databasePeopleBusy,setDatabasePeopleBusy]=useState(false),[databasePeopleMessage,setDatabasePeopleMessage]=useState('');
  async function loadDatabasePeople(){
   if(!target||!current.current||!fieldOptions)return;const epoch=optionsEpoch.current,source=current.current.destination.dataSourceId;setDatabasePeopleBusy(true);setDatabasePeopleMessage('');
   try{const next=await request({type:'EDITOR_DATABASE_PEOPLE',...target,...(databasePeopleCursor?{cursor:databasePeopleCursor}:{})}),data=databasePeoplePageSchema.parse(next.databasePeople);if(!alive.current||epoch!==optionsEpoch.current||source!==current.current?.destination.dataSourceId)return;if(data.dataSourceId!==source||data.nextCursor&&data.nextCursor===databasePeopleCursor)throw Error();
    setFieldOptions(old=>old?{...old,people:[...new Map([...old.people,...data.people].map(p=>[p.id,p])).values()]}:old);setDatabasePeopleCursor(data.nextCursor);setDatabasePeopleMessage(data.nextCursor?'People added. Load more to check the next assignments.':'All existing database assignees checked. Guests must already appear in this database’s Assignee field to be discovered.');
   }catch{if(alive.current&&epoch===optionsEpoch.current)setDatabasePeopleMessage('Could not load database people. Your choices are kept. Retry.');}finally{if(alive.current&&epoch===optionsEpoch.current)setDatabasePeopleBusy(false);}
  }
  async function loadFields(){
    if(!target)return;const epoch=++optionsEpoch.current;setDatabasePeopleCursor(undefined);setDatabasePeopleBusy(false);setDatabasePeopleMessage('');setFieldOptions(null);setFieldError('');setLoadingFields(true);
    try {
      let cursor:string|undefined;const seen=new Set<string>();const people=new Map<string,ProofFieldOptions['people'][number]>();let first:ProofFieldOptions|undefined;
      for(let page=0;page<20;page++){
        const reply=await request({type:'EDITOR_OPTIONS',...target,...(cursor?{cursor}:{})});
        const options=proofFieldOptionsSchema.parse(reply.options);
        if(options.dataSourceId!==reply.destination.dataSourceId||options.project!==reply.destination.project)throw Error('Report destination changed. Retry loading fields.');
        if(first&&(options.dataSourceId!==first.dataSourceId||options.project!==first.project||JSON.stringify(options.editable)!==JSON.stringify(first.editable)))throw Error('Report fields changed. Retry loading fields.');
        first??=options;options.people.forEach(person=>people.set(person.id,person));
        if(!options.nextCursor){if(alive.current&&epoch===optionsEpoch.current){setFieldOptions({editable:first.editable,people:[...people.values()]});setSelectedInfo(reply.selectedDestination??null);}return;}
        if(seen.has(options.nextCursor))throw Error('Could not load workspace people.');seen.add(options.nextCursor);cursor=options.nextCursor;
      }
      throw Error('Could not finish loading workspace people.');
    }catch{if(alive.current&&epoch===optionsEpoch.current)setFieldError('Could not load report fields. Your saved choices are kept. Retry.');}
    finally{if(alive.current&&epoch===optionsEpoch.current)setLoadingFields(false);}
  }
  const [view, setView] = useState<SavedEditorView | null>(null);
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [media, setMedia] = useState('');
  const [sourceBlob,setSourceBlob]=useState<Blob|null>(null);
  const [prepareOriginal,setPrepareOriginal]=useState(false);
  const [annotations,setAnnotations]=useState<AnnotationDocument|null>(null);
  const [interacting,setInteracting]=useState(false);
  const [open, setOpen] = useState(true);
  const [fatal, setFatal] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [transmitting, setTransmitting] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const sending = useRef(false);
  useEffect(()=>{if(!onClose||view?.state!=='sent')return;const listener=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();void close();}};document.addEventListener('keydown',listener);return()=>document.removeEventListener('keydown',listener);},[view?.state,onClose]);
  const current = useRef<SavedEditorView | null>(null);
  const queue = useRef(Promise.resolve());
  const pendingSaves = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    setCatalog(null);setCatalogError('');setLoadingCatalog(false);
    let url = '';
    void (async () => {
      if (!target) { setFatal('This saved editor link is invalid. Reopen it from the capture page.'); return; }
      try {
        const next = await request({ type: 'EDITOR_LOAD', ...target });
        const saved = await readProof(target.tabId);
        if (!saved || saved.request.chirpId !== next.chirpId) throw Error('The saved screenshot changed. Reopen it from the capture page.');
        if ((saved.editor?.revision ?? 0) !== next.revision) throw Error('The saved draft changed while loading. Retry opening it.');
        url = URL.createObjectURL(saved.sourceScreenshot ?? saved.screenshot);
        if (!alive.current) { URL.revokeObjectURL(url); return; }
        current.current = next; setView(next); setDraft(await formDraft(next)); setAnnotations(saved.annotations ?? null); setSourceBlob(saved.sourceScreenshot ?? saved.screenshot); setPrepareOriginal(saved.request.transportVersion===1&&!next.locked); setMedia(url);if(next.state!=='sent'){void loadFields();}
      } catch (error) { if (alive.current) setFatal(safeError(error)); }
    })();
    return () => { alive.current = false; optionsEpoch.current++;catalogEpoch.current++; if (url) URL.revokeObjectURL(url); };
  }, [target?.tabId, target?.chirpId, loadAttempt]);

  function enqueue(message: (revision:number)=>Promise<EditorMessage>) {
    if (!target) return Promise.reject(Error('The saved editor link is invalid.'));
    pendingSaves.current++; setSaving(true);
    const task = queue.current.then(async () => {
      const previous = current.current;
      if (!previous) throw Error('The report is still loading.');
      const next = await request(await message(previous.revision));
      current.current = next;
      if (alive.current) setView(next);
    });
    queue.current = task;
    // Keep the rejected queue rejected: later edits must not overwrite a newer window's draft.
    void task.catch((error) => { if (alive.current) setSaveError(safeError(error)); }).finally(() => {
      pendingSaves.current--; if (alive.current && pendingSaves.current === 0) setSaving(false);
    });
    return task;
  }
  function persist(fields:EditableReport){return enqueue(async revision=>({type:'EDITOR_SAVE',...target!,revision,fields}));}
  function annotate(doc:AnnotationDocument,outputs:Promise<AnnotationOutputs>){
    setAnnotations(doc);setPrepareOriginal(false);void outputs.catch(()=>{});
    void enqueue(async revision=>({type:'EDITOR_ANNOTATE',...target!,revision,annotations:doc,...await outputs}));
  }
  function change(next: EditorDraft) {
    const changed=next.destinationId!==draft?.destinationId||next.projectId!==draft?.projectId;
    setDraft(next);
    if(changed){
      optionsEpoch.current++;setFieldOptions(null);setSelectedInfo(null);
      void enqueue(async revision=>({type:'EDITOR_DESTINATION',...target!,revision,destination:{dataSourceId:next.destinationId,project:next.projectId}})).then(()=>loadFields()).catch(()=>{});
    }else {
      for(const added of next.attachments.filter(item=>!draft?.attachments.some(previous=>previous.id===item.id))){
        void enqueue(async revision=>{if(!added.file)throw Error('Could not save this attachment. Keep the editor open.');await stageAttachment(target!.tabId,target!.chirpId,added.id,added.file);return {type:'EDITOR_ATTACH',...target!,revision,assetId:added.id};});
      }
      for(const removed of draft?.attachments.filter(item=>!next.attachments.some(after=>after.id===item.id))??[])void enqueue(async revision=>({type:'EDITOR_REMOVE_ATTACHMENT',...target!,revision,assetId:removed.id}));
      const slackChanged=next.postToSlack!==draft?.postToSlack;
      if(slackChanged)void enqueue(async revision=>({type:'EDITOR_SLACK',...target!,revision,enabled:next.postToSlack}));
      if(!slackChanged||!draft||!fieldsEqual(formFields(next),formFields(draft)))void persist(formFields(next));
    }
  }
  async function close() {
    try { await queue.current; if(onClose)await onClose();else if (alive.current) setOpen(false); }
    catch { /* Keep unsaved local edits on screen; the recovery action is explicit. */ }
  }
  async function reloadSaved() {
    if (!target) return;
    try {
      const next = await request({ type: 'EDITOR_LOAD', ...target });
      queue.current = Promise.resolve(); current.current = next;
      setView(next); setDraft(await formDraft(next)); setSaveError('');
      // Do not mount a new decoder with the source URL released by the previous load.
      setMedia(''); setLoadAttempt(value=>value+1);
    } catch (error) { setSaveError(safeError(error)); }
  }
  async function send(nextDraft: EditorDraft) {
    if (!target) throw Error('Invalid saved editor link.');
    if (sending.current) throw Error('This saved report is already sending.');
    sending.current = true; setTransmitting(true);
    try {
      await queue.current;
      if (!current.current?.locked) { setDraft(nextDraft); if(current.current?.slackPreference&&current.current.slackPreference.enabled!==nextDraft.postToSlack)await enqueue(async revision=>({type:'EDITOR_SLACK',...target,revision,enabled:nextDraft.postToSlack})); await persist(formFields(nextDraft)); }
      const previous = current.current;
      if (!previous) throw Error('The report is still loading.');
      current.current = { ...previous, locked: true, message: 'Creating the card from this saved report…' };
      setView(current.current);
      let next: SavedEditorView;
      try { next = await request({ type: 'EDITOR_SEND', ...target, revision: previous.revision }); }
      catch (error) { if (alive.current) setSaveError(safeError(error)); throw error; }
      current.current = next;
      if (!alive.current) return;
      setView(next); setDraft(await formDraft(next));
      if (next.state !== 'sent') throw Error('The saved report needs another send attempt.');
    } finally {
      sending.current = false; if (alive.current) setTransmitting(false);
    }
  }

  if (fatal) return <section class="saved-screen"><h1>Chirp</h1><p role="alert">{fatal}</p><button onClick={() => { setFatal(''); setLoadAttempt((value) => value + 1); }}>Retry opening saved screenshot</button></section>;
  if (!view || !draft || !media || !sourceBlob) return <section class="saved-screen"><h1>Chirp</h1><p role="status">Opening saved screenshot…</p></section>;
  const receipt = sendResultSchema.safeParse({ ok: true, chirpId: view.chirpId, pageUrl: view.pageUrl });
  if (view.state === 'sent') return <section class="saved-screen"><h1>Card created</h1><p>Your saved report has been sent.</p>{onClose&&<button onClick={()=>void close()}>Close Chirp</button>}{receipt.success && receipt.data.ok && <a href={receipt.data.pageUrl} target="_blank" rel="noreferrer">Open in Notion</a>}</section>;
  if (!open) return <section class="saved-screen"><h1>Screenshot saved</h1><p>{transmitting ? 'Sending your saved report…' : 'Your report is kept on this device.'}</p><button onClick={() => setOpen(true)}>Reopen editor</button></section>;
  const infos=new Map((catalog??[]).map(info=>[info.id,info]));if(selectedInfo)infos.set(selectedInfo.id,selectedInfo);
  const activeInfo=infos.get(draft.destinationId);
  const fallback:Destination={id:view.destination.dataSourceId,name:view.destinationVersion===1?'Saved database':'Staging Bugs',projects:[{id:view.destination.project,name:view.destination.project}],people:[],editable:['priority']};
  const destinations:Destination[]=[...infos.values()].map(info=>({id:info.id,name:info.name,projects:info.projects.map(project=>({id:project,name:project})),editable:info.editable,issues:[...info.issues,...((draft.deadline&&!info.editable.includes('deadline')||draft.assigneeId&&!info.editable.includes('assignee'))?['Clear saved Deadline or Assignee before choosing this database.']:[])],people:info.id===draft.destinationId?fieldOptions?.people??[]:[]}));
  if(!destinations.some(item=>item.id===view.destination.dataSourceId))destinations.unshift(fallback);
  if(view.slackPreference&&draft.destinationId===view.slackPreference.destination.dataSourceId&&draft.projectId===view.slackPreference.destination.project){const destination=destinations.find(item=>item.id===draft.destinationId);if(destination)destination.slackChannel=view.slackPreference.channel.name;}
  const unsupportedSaved=Boolean(fieldOptions&&(draft.deadline&&!fieldOptions.editable.includes('deadline')||draft.assigneeId&&!fieldOptions.editable.includes('assignee')));
  const active=destinations.find(item=>item.id===draft.destinationId);
  if(active){active.people=fieldOptions?.people??[];active.editable=[...(activeInfo?.editable.includes('priority')??true?['priority' as const]:[]),...(fieldOptions?.editable??[])];}
  return <>
    <AnnotatedEditor key={loadAttempt} source={media} sourceBlob={sourceBlob} prepareOriginal={prepareOriginal} document={annotations} onAnnotation={annotate} onInteraction={setInteracting} draft={draft} destinations={destinations} reporter={view.reporter} onChange={change} onClose={() => void close()} onSubmit={send} onDestinationOpen={()=>{if(catalog===null)void loadCatalog();}}
      slackNotice={view.slackPreference?'Slack posting is not available yet. This choice is saved with the report.':undefined}
      readOnly={view.locked || Boolean(saveError) || transmitting} allowAttachments={true} preserveAssigneeOnDestinationChange={true} attachmentLimits={{count:ATTACHMENT_MAX_FILES,bytes:ATTACHMENT_MAX_BYTES}} submitDisabled={Boolean(saveError) || saving || transmitting || interacting || unsupportedSaved || Boolean(view.destinationVersion===1&&!fieldOptions) || Boolean(activeInfo&&(activeInfo.issues.length||!activeInfo.projects.includes(draft.projectId))) || (Boolean(draft.deadline||draft.assigneeId)&&!fieldOptions) || Boolean(draft.assigneeId&&fieldOptions&&!fieldOptions.people.some(person=>person.id===draft.assigneeId))} submitLabel={transmitting ? 'Creating card…' : view.state === 'failed' ? 'Retry' : 'Create card'} limits={{ title: 200, description: 2000 }} />
    <aside class={view.slackPreference?'saved-status slack-status':'saved-status'} aria-live="polite">
      <p role={saveError ? 'alert' : 'status'}>{saveError || (saving ? 'Saving changes…' : view.locked ? view.message || 'This report is locked for retry. Its screenshot and fields are saved.' : 'All changes saved. Full capture attaches without drawings; pixelated areas stay hidden in both images.')}</p>
      {unsupportedSaved&&<><p role="status">This database no longer supports your saved Deadline or Assignee. Clear those choices or choose another database.</p><button disabled={saving||transmitting||view.locked} onClick={()=>change({...draft,deadline:fieldOptions?.editable.includes('deadline')?draft.deadline:'',assigneeId:fieldOptions?.editable.includes('assignee')?draft.assigneeId:''})}>Clear unsupported fields</button></>}
      {loadingCatalog&&<p role="status">Loading databases…</p>}
      {catalogError&&<p role="status">{catalogError}</p>}
      {catalogError&&<button onClick={()=>void loadCatalog()}>Retry loading databases</button>}
      {loadingFields&&<p role="status">Loading report fields…</p>}
      {fieldError&&<p role="status">{fieldError}</p>}
      {fieldError&&<button onClick={()=>void loadFields()}>Retry loading fields</button>}
      {view.databasePeopleAvailable&&fieldOptions?.editable.includes('assignee')&&<><p>Missing a guest? Include people already assigned in this database.</p><button disabled={databasePeopleBusy||loadingFields||transmitting||view.locked||databasePeopleCursor===null} onClick={()=>void loadDatabasePeople()}>{databasePeopleBusy?'Checking database people…':databasePeopleCursor?'Load more database people':'Include database assignees'}</button>{databasePeopleMessage&&<p role="status">{databasePeopleMessage}</p>}</>}
      {draft.assigneeId&&fieldOptions&&!fieldOptions.people.some(person=>person.id===draft.assigneeId)&&<p role="status">Choose another assignee or clear the saved choice.</p>}
      {saveError && <button disabled={saving || transmitting} onClick={() => void reloadSaved()}>Discard local edits and reload saved draft</button>}
    </aside>
  </>;
}
