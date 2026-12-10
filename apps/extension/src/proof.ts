import { mappedCapture } from './site-mappings';
import { preferredDestination } from './settings-store';
import { sendDirect } from './direct-send';
import { readAttachment } from './local-attachments';
import { attachmentCapabilitySchema,attachmentStateSchema,ATTACHMENT_PART_BYTES,ATTACHMENT_SINGLE_BYTES } from '@chirp/shared/attachments';
import { destinationInfoSchema } from '@chirp/shared/destinations';
import { browser } from 'wxt/browser';
import {
  assetReplySchema,
  captureSchema,
  proofOutputConfigSchema,
  samePerson,
  sha256,
} from '@chirp/shared/auth';
import { proofFieldOptionsSchema } from '@chirp/shared/fields';
import { sendRequestSchema, sendResultSchema } from '@chirp/shared/send';
import { api, getConnection, restrictStorage } from './auth';
import { PROOF_FIXTURE, PROOF_API } from './proof-config';
import { readProof, writeProof } from './proof-store';
export function proofAvailable(): boolean {
  const manifest = browser.runtime.getManifest();
  return (
    ['activeTab', 'storage', 'identity'].every((permission) =>
      (manifest.permissions as string[] | undefined)?.includes(permission),
    ) && !!manifest.host_permissions?.includes(PROOF_API + '/*')
  );
}
async function activeTab() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab || tab.id === undefined || tab.windowId === undefined)
    throw Error('Open the owned test page first.');
  return tab;
}
export async function captureProof(page?:{tabId:number;verify:()=>Promise<void>;media?:()=>Promise<{dataUrl:string;viewport:{width:number;height:number;pixelRatio:number}}>;commit?:(draft:import('./proof-store').ProofDraft)=>Promise<void>}): Promise<void> {
  await restrictStorage();
  const connection = await getConnection();
  if (!connection) throw Error('Connect to Notion first.');
  const tab = await activeTab();
  const url = new URL(tab.url || '');
  const target = new URL(PROOF_FIXTURE);
  if (page&&tab.id!==page.tabId)throw Error('The source tab changed.');
  if (!page&&url.origin + url.pathname !== target.origin + target.pathname)
    throw Error('This proof only captures the owned local fixture.');
  const previous = await readProof(tab.id!);
  if (previous && previous.state !== 'sent')
    throw Error(
      'An unsent screenshot is saved. Send or keep it before taking another.',
    );
  const configured = await api('/v1/proof/outputs', {}, connection.credential);
  if (!configured.ok) throw Error('The staging proof is not configured.');
  const parsedDestination=proofOutputConfigSchema.safeParse(await configured.json());
  if(!parsedDestination.success)throw Error('The two-image output is not available in staging yet. Your saved reports were kept.');
  const {outputVersion:_,directSendVersion,...fallbackDestination}=parsedDestination.data;
  if(page&&directSendVersion!==1)throw Error('Direct sending is not available for this page. Your reports are kept.');
  const mapped=directSendVersion===1?await mappedCapture(connection.session,url.href):null;
  const preferred=mapped?.destination??(directSendVersion===1?await preferredDestination(connection.session):null);
  const destination=preferred??fallbackDestination;
  if(directSendVersion===1&&!browser.runtime.getManifest().host_permissions?.includes('https://api.notion.com/*'))throw Error('Could not enable direct Notion access. Reload the updated extension; your saved reports are kept.');
  if(page)await page.verify();
  const prepared=page?.media?await page.media():null;
  const data=prepared?.dataUrl??await browser.tabs.captureVisibleTab(tab.windowId,{format:'png'});
  const after = await activeTab();
  if (after.id !== tab.id || after.url !== tab.url)
    throw Error('The tab changed during capture. Capture again.');
  if(page)await page.verify();
  if (!data.startsWith('data:image/png;base64,'))
    throw Error('The screenshot format is invalid.');
  const bytes = Uint8Array.from(
    atob(data.slice('data:image/png;base64,'.length)),
    (character) => character.charCodeAt(0),
  );
  const screenshot = new Blob([bytes], { type: 'image/png' });
  if (!screenshot.size || screenshot.size > 5 * 1024 * 1024)
    throw Error('The proof screenshot exceeds the 5 MiB limit.');
  // Deliberately collect no inputs, referrer, query, fragment, custom logs or client-page title.
  // Actual pixels remain a user-visible capture; this proof fixture must contain no visible PII.
  url.search = '';
  url.hash = '';
  url.username = '';
  url.password = '';
  if (!tab.width || bytes.length < 24)
    throw Error('Could not measure the screenshot viewport.');
  const image = new DataView(bytes.buffer);
  const pixelRatio = prepared?.viewport.pixelRatio??image.getUint32(16) / tab.width;
  // Chrome tabs.Tab.height can differ from the visible capture surface (observed in native
  // Chromium). Derive its logical height from PNG pixels using the measured horizontal scale.
  const capturedHeight = prepared?.viewport.height??Math.round(image.getUint32(20) / pixelRatio);
  const ua = navigator.userAgent;
  const capture = captureSchema.parse({
    capturedAt: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    browser: ua.match(/(?:Chrome|Chromium)\/[\d.]+/)?.[0] || 'Unknown browser',
    os: /Mac/.test(ua)
      ? 'macOS'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Linux/.test(ua)
          ? 'Linux'
          : 'Unknown OS',
    width: prepared?.viewport.width??tab.width,
    height: capturedHeight,
    pixelRatio,
    locale: navigator.language,
  });
  const request = sendRequestSchema.parse({
    transportVersion: 2,
    ...(preferred?{destinationVersion:1}:{}),
    chirpId: crypto.randomUUID().replaceAll('-', ''),
    destination,
    title: page?'Untitled screenshot':'[TEST] Chirp screenshot proof',
    description:
      page?'':'Owned synthetic fixture; captured context is not enabled in this Phase 0 proof.',
    priority: 'Medium',
    page: { url: url.href, title: page?'Captured page':'Chirp proof fixture' },
    capture,
    originalScreenshot:{assetId:crypto.randomUUID(),contentType:'image/png',bytes:screenshot.size,privacyRedacted:false},
    screenshot: {
      assetId: crypto.randomUUID(),
      contentType: 'image/png',
      bytes: screenshot.size,
    },
  });
  const draft:import('./proof-store').ProofDraft={
    tabId: tab.id!,
    ...(mapped?.slackPreference?{slackPreference:mapped.slackPreference}:{}),
    ...(page?{requiresDestination:!mapped,editor:{revision:0,fields:{title:'',description:'',priority:'Medium' as const}}}:{}),
    delivery: directSendVersion===1 ? 'direct' : 'relay',
    request,
    screenshot,
    originalOutput:screenshot,
    identity: connection.session,
    state: 'draft',
  };
  if(page?.commit)await page.commit(draft);else await writeProof(draft);
}
export async function sendProof(): Promise<void> {
  const tab = await activeTab();
  await sendSavedProof(tab.id!);
}
export async function openProofEditor(): Promise<void> {
  const tab = await activeTab();
  const draft = await readProof(tab.id!);
  if (!draft) throw Error('Capture a screenshot first.');
  const url = new URL(browser.runtime.getURL('/editor.html'));
  url.searchParams.set('tabId', String(tab.id));
  url.searchParams.set('chirpId', draft.request.chirpId);
  await browser.tabs.create({ url: url.href });
}
// The editor pins the source tab/Chirp ID; its own tab must never become the capture target.
// Callers hold the same background Web Lock used by the original proof actions.
export async function sendSavedProof(tabId: number): Promise<void> {
  const saved = await readProof(tabId);
  if (!saved) throw Error('Capture a screenshot first.');
  if(saved.requiresDestination)throw Error('Choose a database and project for this website before sending.');
  if(saved.request.transportVersion===1 && saved.annotations && !saved.requestFrozen && saved.state==='draft')throw Error('Reopen the saved editor to prepare both screenshot outputs before sending.');
  const merged={...saved.request,...saved.editor?.fields};
  delete merged.deadline; delete merged.assigneeId;
  if(saved.editor?.fields.deadline)merged.deadline=saved.editor.fields.deadline;
  if(saved.editor?.fields.assigneeId)merged.assigneeId=saved.editor.fields.assigneeId;
  delete merged.attachments;
  if((saved.attachments??saved.request.attachments)?.length)merged.attachments=saved.attachments??saved.request.attachments;
  const request = saved.requestFrozen || saved.state !== 'draft' || !saved.editor
    ? saved.request
    : sendRequestSchema.parse(merged);
  const draft = { ...saved, request, requestFrozen: true,
    ...(saved.editor ? { editor: { revision: saved.editor.revision, fields: { title: request.title, description: request.description, priority: request.priority, ...(request.deadline?{deadline:request.deadline}:{}), ...(request.assigneeId?{assigneeId:request.assigneeId}:{}) } } } : {}),
  };
  if (draft.state === 'sent') return;
  const connection = await getConnection();
  if (!connection || !samePerson(connection.session, draft.identity))
    throw Error(
      'Reconnect with the person and workspace that captured this draft.',
    );
  if(draft.delivery==='direct'){
    await writeProof({...draft,state:'sending'});
    try{const pageUrl=await sendDirect(draft);await writeProof({...draft,state:'sent',pageUrl});return;}
    catch(error){const message=error instanceof Error&&/^(Reconnect|Could not|The card)/.test(error.message)?error.message:'Could not send. Your report and files are saved. Retry.';await writeProof({...draft,state:'failed',message});throw Error(message);}
  }
  if(draft.request.destinationVersion===1){
    let destination;
    try{const response=await api(`/v1/destinations/${draft.request.destination.dataSourceId}`,{},connection.credential);destination=response.ok?destinationInfoSchema.safeParse(await response.json()):null;}catch{/* Keep an unsupported/unavailable destination editable. */}
    if(!destination?.success||destination.data.id!==draft.request.destination.dataSourceId||destination.data.issues.length||!destination.data.projects.includes(draft.request.destination.project)||(draft.request.deadline&&!destination.data.editable.includes('deadline'))||(draft.request.assigneeId&&!destination.data.editable.includes('assignee')))throw Error('Could not verify the selected database and project. Your report and images are saved.');
  }
  if(draft.request.transportVersion===2&&draft.request.destinationVersion!==1){
    // Old deployed Workers must reject capability negotiation before any image is forwarded.
    let capabilities:ReturnType<typeof proofOutputConfigSchema.safeParse>|null=null;
    try { const response=await api('/v1/proof/outputs',{},connection.credential); capabilities=response.ok ? proofOutputConfigSchema.safeParse(await response.json()) : null; } catch { /* Keep provider/transport details out of the UI. */ }
    if(!capabilities?.success || capabilities.data.dataSourceId!==draft.request.destination.dataSourceId || capabilities.data.project!==draft.request.destination.project)throw Error('Could not enable two-image output in staging yet. Both screenshots are saved.');
  }
  if(draft.request.destinationVersion!==1&&(draft.request.deadline||draft.request.assigneeId)) {
    let fields;
    try {const response=await api('/v1/proof/fields',{},connection.credential);fields=response.ok?proofFieldOptionsSchema.safeParse(await response.json()):null;}catch{/* Preserve the saved request on unavailable servers. */}
    if(!fields?.success||fields.data.dataSourceId!==draft.request.destination.dataSourceId||fields.data.project!==draft.request.destination.project||
      (draft.request.deadline&&!fields.data.editable.includes('deadline'))||(draft.request.assigneeId&&!fields.data.editable.includes('assignee')))
      throw Error('Could not enable the saved report fields in staging yet. Both screenshots are saved.');
  }
  if(draft.request.attachments?.length){
    let capabilities;try{const response=await api('/v1/attachments/config',{},connection.credential);capabilities=response.ok?attachmentCapabilitySchema.safeParse(await response.json()):null;}catch{/* Preserve local files on old servers/outages. */}
    if(!capabilities?.success)throw Error('Could not enable attachments yet. Your report and files are saved.');
    for(const ref of draft.request.attachments){const local=await readAttachment(ref.assetId);if(local.tabId!==tabId||local.descriptor.chirpId!==draft.request.chirpId||local.descriptor.digest!==ref.digest)throw Error('Could not verify a saved attachment.');}
  }
  // The background Web Lock covers the complete operation; persisted sending survives its restart.
  await writeProof({ ...draft, state: 'sending' });
  try {
    const outputs = draft.request.transportVersion===2
      ? [{reference:draft.request.screenshot,blob:draft.screenshot},{reference:draft.request.originalScreenshot,blob:draft.originalOutput!}]
      : [{reference:draft.request.screenshot,blob:draft.screenshot}];
    for(const {reference,blob} of outputs){
      const uploaded=await api('/v1/assets/'+reference.assetId,{method:'PUT',headers:{'Content-Type':'image/png','X-Chirp-ID':draft.request.chirpId},body:blob},connection.credential);
      if(!uploaded.ok)throw Error(uploaded.status===401?'Reconnect to Notion. Both screenshots are saved.':'Could not upload. Both screenshots are saved. Retry.');
      const asset=assetReplySchema.parse(await uploaded.json());
      if(asset.assetId!==reference.assetId || asset.bytes!==blob.size || asset.digest!==await sha256(new Uint8Array(await blob.arrayBuffer())))throw Error('Could not verify the screenshot upload.');
    }
    for(const reference of draft.request.attachments??[]){
      const local=await readAttachment(reference.assetId),base='/v1/attachments/'+reference.assetId;
      const started=await api(base,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(local.descriptor)},connection.credential);
      if(!started.ok)throw Error('Could not prepare an attachment upload. Your files are saved. Retry.');
      let state=attachmentStateSchema.parse(await started.json());if(state.assetId!==reference.assetId)throw Error('Could not verify the attachment upload.');
      const headers={'Content-Type':'application/octet-stream','X-Chirp-ID':draft.request.chirpId,'X-Chirp-Upload':state.uploadId};
      const chunk=reference.bytes<=ATTACHMENT_SINGLE_BYTES?Math.max(1,reference.bytes):ATTACHMENT_PART_BYTES;
      for(let i=0;i<local.descriptor.parts.length;i++)if(!state.uploadedParts.includes(i+1)){
        const response=await api(base+'/parts/'+(i+1),{method:'PUT',headers,body:local.blob.slice(i*chunk,Math.min(reference.bytes,(i+1)*chunk))},connection.credential);
        if(!response.ok)throw Error('Could not upload an attachment. Your files are saved. Retry.');
        const next=attachmentStateSchema.parse(await response.json());if(next.assetId!==reference.assetId||next.uploadId!==state.uploadId||!next.uploadedParts.includes(i+1))throw Error('Could not verify an attachment part.');state=next;
      }
      const completed=await api(base+'/complete',{method:'POST',headers},connection.credential);
      if(!completed.ok)throw Error('Could not complete an attachment. Your files are saved. Retry.');
      const result=attachmentStateSchema.parse(await completed.json());if(!result.complete||result.assetId!==reference.assetId||result.uploadId!==state.uploadId)throw Error('Could not confirm an attachment.');
    }
    const sent = await api(
      '/v1/chirps',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft.request),
      },
      connection.credential,
    );
    const result = sendResultSchema.parse(await sent.json());
    if (!result.ok) throw Error(result.error.message);
    if (!sent.ok || result.chirpId !== draft.request.chirpId)
      throw Error('Could not confirm this card.');
    await writeProof({ ...draft, state: 'sent', pageUrl: result.pageUrl });
  } catch (error) {
    const message =
      error instanceof Error &&
      /^(Reconnect|Could not|The card)/.test(error.message)
        ? error.message
        : 'Could not send. Your screenshot is saved. Retry.';
    await writeProof({ ...draft, state: 'failed', message });
    throw Error(message);
  }
}
export async function proofStatus() {
  const tab = await activeTab();
  const draft = await readProof(tab.id!);
  const connection = await getConnection();
  return {
    connected: !!connection,
    person: connection?.session.personName || '',
    draft: draft
      ? {
          state: draft.state === 'sending' ? 'failed' : draft.state,
          message:
            draft.state === 'sending'
              ? 'Previous send was interrupted. Retry with the saved screenshot.'
              : draft.message || '',
          pageUrl: draft.pageUrl || '',
        }
      : null,
  };
}
