import { databasePeople } from '@chirp/shared/database-people';
import { metadataNotion } from './direct-metadata';
import { editorApi } from './direct-metadata';
import { readAttachment,deleteAttachment } from './local-attachments';
import { attachmentListSchema,attachmentReferenceSchema } from '@chirp/shared/attachments';
import { destinationInfoSchema,destinationPageSchema,destinationFieldsSchema } from '@chirp/shared/destinations';
import { browser } from 'wxt/browser';
import { samePerson } from '@chirp/shared/auth';
import { proofFieldOptionsSchema } from '@chirp/shared/fields';
import { api, getConnection } from './auth';
import { readProof, writeProof, type ProofDraft } from './proof-store';
import { sendSavedProof } from './proof';
import { sceneOf } from './editor/annotations';
import { fieldsEqual, validRevision, type EditorMessage, type EditorReply, type SavedEditorView } from './editor-contract';

class EditorFailure extends Error {}
export function isEditorSender(sender: { id?: string; url?: string; origin?: string; frameId?: number; tab?: unknown }, message: EditorMessage): boolean {
  if (sender.id !== browser.runtime.id || !sender.url || (sender.frameId !== undefined && sender.frameId !== 0)) return false;
  try {
    const url = new URL(sender.url);
    const expected = new URL(browser.runtime.getURL('/editor.html'));
    // Native Chrome also sets sender.tab for extension tabs. Verify the actual extension document,
    // its browser-supplied origin and top frame; a content script's page URL/origin cannot match.
    return sender.origin === `${expected.protocol}//${expected.host}` && url.protocol === expected.protocol && url.host === expected.host && !url.username && !url.password && url.pathname === expected.pathname && !url.hash &&
      [...url.searchParams.keys()].length === 2 &&
      url.searchParams.get('tabId') === String(message.tabId) &&
      url.searchParams.get('chirpId') === message.chirpId;
  } catch { return false; }
}

async function ownedDraft(message: EditorMessage) {
  const draft = await readProof(message.tabId);
  if (!draft || draft.request.chirpId !== message.chirpId) throw new EditorFailure('This saved screenshot changed. Reopen its editor from the capture page.');
  const connection = await getConnection();
  if (!connection || !samePerson(connection.session, draft.identity)) throw new EditorFailure('Reconnect with the person and workspace that captured this draft.');
  return draft;
}
function view(draft: ProofDraft): SavedEditorView {
  return {
    tabId: draft.tabId, chirpId: draft.request.chirpId,
    revision: draft.editor?.revision ?? 0,
    fields: draft.editor?.fields ?? { title: draft.request.title, description: draft.request.description, priority: draft.request.priority, ...(draft.request.deadline?{deadline:draft.request.deadline}:{}), ...(draft.request.assigneeId?{assigneeId:draft.request.assigneeId}:{}) },
    destination: draft.request.destination,
    ...(draft.slackPreference?{slackPreference:draft.slackPreference}:{}),
    ...(draft.request.destinationVersion===1?{destinationVersion:1 as const}:{}),
    databasePeopleAvailable:draft.delivery==='direct'&&draft.state!=='sent',
    attachments:draft.attachments??draft.request.attachments??[],
    reporter: { id: draft.identity.notionUserId, name: draft.identity.personName },
    locked: Boolean(draft.requestFrozen || draft.state !== 'draft'),
    state: draft.state === 'sending' ? 'failed' : draft.state,
    message: draft.state === 'sending' ? 'The previous send was interrupted. Retry with this saved report.' : draft.message ?? '',
    pageUrl: draft.pageUrl ?? '',
  };
}

// The background router holds chirp-proof-flow for this whole read/save/send operation.
export async function handleEditorMessage(message: EditorMessage): Promise<EditorReply> {
  try {
    let draft = await ownedDraft(message);
    if(message.type==='EDITOR_DATABASE_PEOPLE'){
      if(draft.delivery!=='direct'||draft.state==='sent')throw new EditorFailure('Database people are available for active direct reports only.');
      return {ok:true,view:{...view(draft),databasePeople:await databasePeople(await metadataNotion(draft.identity),draft.request.destination.dataSourceId,message.cursor)}};
    }
    if(message.type==='EDITOR_DESTINATIONS'){
      const connection=await getConnection();if(!connection)throw new EditorFailure('Reconnect to load databases.');
      const response=await editorApi(draft,'/v1/destinations',connection.credential,message.cursor);
      if(!response.ok)throw new EditorFailure('Could not load databases. Your report is saved. Retry.');
      return {ok:true,view:{...view(draft),catalog:destinationPageSchema.parse(await response.json())}};
    }
    if (message.type==='EDITOR_OPTIONS') {
      if(draft.request.destinationVersion===1){
        const connection=await getConnection();if(!connection)throw new EditorFailure('Reconnect to load report fields.');
        const response=await editorApi(draft,`/v1/destinations/${draft.request.destination.dataSourceId}/fields`,connection.credential,message.cursor);
        if(!response.ok)throw new EditorFailure('Could not load report fields. Your saved choices are kept. Retry.');
        const selected=destinationFieldsSchema.parse(await response.json());
        if(selected.id!==draft.request.destination.dataSourceId||selected.issues.length||!selected.projects.includes(draft.request.destination.project))throw new EditorFailure('The database schema or project changed. Your report is saved.');
        return {ok:true,view:{...view(draft),selectedDestination:(({people,nextCursor,...info})=>destinationInfoSchema.parse(info))(selected),options:proofFieldOptionsSchema.parse({...draft.request.destination,fieldVersion:1,editable:selected.editable.filter(x=>x!=='priority'),people:selected.people,nextCursor:selected.nextCursor})}};
      }
      const connection=await getConnection(); if(!connection)throw new EditorFailure('Reconnect to load report fields. Your saved choices are kept.');
      const response=await editorApi(draft,'/v1/proof/fields',connection.credential,message.cursor);
      if(!response.ok)throw new EditorFailure('Could not load report fields. Your saved choices are kept. Retry.');
      const options=proofFieldOptionsSchema.parse(await response.json());
      if(options.dataSourceId!==draft.request.destination.dataSourceId||options.project!==draft.request.destination.project)throw new EditorFailure('The report destination changed. Your saved choices are kept.');
      return {ok:true,view:{...view(draft),options}};
    }
    if (message.type !== 'EDITOR_LOAD' && message.revision !== (draft.editor?.revision ?? 0)) throw new EditorFailure('Another editor saved a newer version. Your local edits are kept open; reload the saved draft before continuing.');
    if(message.type==='EDITOR_SLACK'){
      if(draft.requestFrozen||draft.state!=='draft')throw new EditorFailure('This report is locked for retry. Its Slack preference cannot change.');
      if(!draft.slackPreference)throw new EditorFailure('This report has no saved Slack channel. Your report was kept.');
      const revision=(draft.editor?.revision??0)+1;if(!validRevision(revision))throw new EditorFailure('This report cannot accept another revision.');
      const fields=view(draft).fields;
      draft={...draft,slackPreference:{...draft.slackPreference,enabled:message.enabled},editor:{revision,fields}};
      await writeProof(draft);return {ok:true,view:view(draft)};
    }
    if(message.type==='EDITOR_ATTACH'||message.type==='EDITOR_REMOVE_ATTACHMENT'){
      if(draft.requestFrozen||draft.state!=='draft')throw new EditorFailure('This report is locked for retry. Its files cannot change.');
      const previous=draft.attachments??draft.request.attachments??[];let attachments=previous;
      if(message.type==='EDITOR_ATTACH'){
        const local=await readAttachment(message.assetId);
        if(local.tabId!==message.tabId||local.descriptor.chirpId!==message.chirpId)throw new EditorFailure('This attachment belongs to another report.');
        const {parts,chirpId,...reference}=local.descriptor;
        if(previous.some(x=>x.assetId===reference.assetId))throw new EditorFailure('This attachment is already saved.');
        attachments=attachmentListSchema.parse([...previous,attachmentReferenceSchema.parse(reference)]);
      }else attachments=previous.filter(x=>x.assetId!==message.assetId);
      const revision=(draft.editor?.revision??0)+1;if(!validRevision(revision))throw new EditorFailure('This report cannot accept another revision.');
      const fields=draft.editor?.fields??{title:draft.request.title,description:draft.request.description,priority:draft.request.priority,...(draft.request.deadline?{deadline:draft.request.deadline}:{}),...(draft.request.assigneeId?{assigneeId:draft.request.assigneeId}:{})};
      draft={...draft,attachments,editor:{revision,fields}};await writeProof(draft);if(message.type==='EDITOR_REMOVE_ATTACHMENT'&&previous.some(x=>x.assetId===message.assetId))await deleteAttachment(message.assetId);return {ok:true,view:view(draft)};
    }
    if(message.type==='EDITOR_DESTINATION'){
      if(draft.requestFrozen||draft.state!=='draft')throw new EditorFailure('This report is locked for retry. Its destination cannot change.');
      const connection=await getConnection();if(!connection)throw new EditorFailure('Reconnect to choose a database.');
      const response=await editorApi(draft,`/v1/destinations/${message.destination.dataSourceId}`,connection.credential);
      if(!response.ok)throw new EditorFailure('Could not verify this database. Your saved report was kept.');
      const info=destinationInfoSchema.parse(await response.json()),fields=draft.editor?.fields??draft.request;
      if(info.id!==message.destination.dataSourceId||info.issues.length||!info.projects.includes(message.destination.project))throw new EditorFailure(info.issues.join(' ')||'Choose a project available in this database.');
      if(fields.deadline&&!info.editable.includes('deadline')||fields.assigneeId&&!info.editable.includes('assignee'))throw new EditorFailure('Clear Deadline or Assignee before choosing a database that cannot keep them.');
      const revision=(draft.editor?.revision??0)+1;if(!validRevision(revision))throw new EditorFailure('This saved draft cannot accept another revision.');
      // A channel is a saved site's destination-bound preference, not a database-wide default.
      const keepSlack=draft.slackPreference?.destination.dataSourceId===message.destination.dataSourceId&&draft.slackPreference?.destination.project===message.destination.project;
      const {slackPreference,...withoutSlack}=draft;
      draft={...(keepSlack?draft:withoutSlack),requiresDestination:false,request:{...draft.request,destinationVersion:1,destination:message.destination},editor:{revision,fields:{title:fields.title,description:fields.description,priority:fields.priority,...(fields.deadline?{deadline:fields.deadline}:{}),...(fields.assigneeId?{assigneeId:fields.assigneeId}:{})}}};
      await writeProof(draft);return {ok:true,view:{...view(draft),selectedDestination:info}};
    }
    if (message.type === 'EDITOR_ANNOTATE') {
      if (draft.requestFrozen || draft.state !== 'draft') throw new EditorFailure('This report is locked after its first send attempt. Retry the saved version.');
      const source = draft.sourceScreenshot ?? draft.screenshot;
      const header = new Uint8Array(await source.slice(0,24).arrayBuffer());
      const original = new DataView(header.buffer);
      if (header.length < 24 || original.getUint32(16) !== message.annotations.width || original.getUint32(20) !== message.annotations.height) throw new EditorFailure('The original image dimensions changed. Reopen the saved draft.');
      const bytes = Uint8Array.from(atob(message.png), c => c.charCodeAt(0));
      const png = new DataView(bytes.buffer);
      const crop = sceneOf(message.annotations).crop;
      if (bytes.length < 33 || bytes.length > 5*1024*1024 || ![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v) || String.fromCharCode(...bytes.slice(12,16)) !== 'IHDR' || png.getUint32(16) !== crop.width || png.getUint32(20) !== crop.height) throw new EditorFailure('Could not verify the annotated PNG. Your previous saved image was kept.');
      const originalBytes=Uint8Array.from(atob(message.originalPng),c=>c.charCodeAt(0));
      const protectedHeader=new DataView(originalBytes.buffer);
      if(originalBytes.length<33 || originalBytes.length>5*1024*1024 || ![137,80,78,71,13,10,26,10].every((v,i)=>originalBytes[i]===v) || String.fromCharCode(...originalBytes.slice(12,16))!=='IHDR' || protectedHeader.getUint32(16)!==message.annotations.width || protectedHeader.getUint32(20)!==message.annotations.height || message.privacyRedacted!==sceneOf(message.annotations).shapes.some(s=>s.type==='pixelate')) throw new EditorFailure('Could not verify the protected original. Your previous saved images were kept.');
      const originalReference=draft.request.transportVersion===2 ? draft.request.originalScreenshot : {assetId:crypto.randomUUID(),contentType:'image/png' as const,bytes:originalBytes.length,privacyRedacted:message.privacyRedacted};
      const revision=message.revision+1;
      if (!Number.isSafeInteger(revision)) throw new EditorFailure('This draft cannot accept another revision.');
      draft={...draft, sourceScreenshot:source, annotations:message.annotations, screenshot:new Blob([bytes],{type:'image/png'}), originalOutput:new Blob([originalBytes],{type:'image/png'}), request:{...draft.request,transportVersion:2,originalScreenshot:{...originalReference,bytes:originalBytes.length,privacyRedacted:message.privacyRedacted},screenshot:{...draft.request.screenshot,bytes:bytes.length}},editor:{revision,fields:draft.editor?.fields ?? {title:draft.request.title,description:draft.request.description,priority:draft.request.priority,...(draft.request.deadline?{deadline:draft.request.deadline}:{}),...(draft.request.assigneeId?{assigneeId:draft.request.assigneeId}:{})}}};
      await writeProof(draft);
    } else if (message.type === 'EDITOR_SAVE') {
      if (draft.requestFrozen || draft.state !== 'draft') throw new EditorFailure('This report is locked after its first send attempt. Retry the saved version.');
      const previous = draft.editor?.fields ?? draft.request;
      if (!fieldsEqual(previous, message.fields)) {
        const revision = message.revision + 1;
        if (!Number.isSafeInteger(revision)) throw new EditorFailure('This draft cannot accept another revision.');
        draft = { ...draft, editor: { revision, fields: message.fields } };
        await writeProof(draft);
      }
    } else if (message.type === 'EDITOR_SEND') {
      if (!(draft.editor?.fields.title ?? draft.request.title).trim()) throw new EditorFailure('Add a title before creating the card.');
      try { await sendSavedProof(message.tabId); }
      catch { /* Return the persisted failure/lock state; never echo arbitrary exception text. */ }
      draft = await ownedDraft(message);
      if (draft.state === 'draft') throw new EditorFailure('Could not start sending. Your report is saved.');
    }
    return { ok: true, view: view(draft) };
  } catch (error) {
    return { ok: false, message: error instanceof EditorFailure ? error.message : 'Could not open or save this report. Your saved screenshot was not erased.' };
  }
}
