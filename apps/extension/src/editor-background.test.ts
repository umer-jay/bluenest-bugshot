import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { sha256 } from '@chirp/shared/auth';
import { readProof, writeProof } from './proof-store';
import { handleEditorMessage, isEditorSender } from './editor-background';
import { parseEditorMessage } from './editor-contract';
import { savedEditorTarget } from './editor/SavedEditor';

const identity = { workspaceId: '55555555-5555-4555-8555-555555555555', notionUserId: '44444444-4444-4444-8444-444444444444', workspaceName: 'Synthetic workspace', personName: 'Synthetic reporter' };
const credential = 'a'.repeat(43);
const chirpId = 'c'.repeat(32);
const tabId = 9;
const assetId = '22222222-2222-4222-8222-222222222222';
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII='), (c) => c.charCodeAt(0));
const load = { type: 'EDITOR_LOAD', tabId, chirpId } as const;
const fields = { title: 'Edited title', description: 'Edited description', priority: 'High' as const };
const save = { type: 'EDITOR_SAVE', tabId, chirpId, revision: 0, fields } as const;
const send = { type: 'EDITOR_SEND', tabId, chirpId, revision: 1 } as const;

beforeEach(async () => {
  vi.restoreAllMocks(); fakeBrowser.reset();
  Object.defineProperty(fakeBrowser.runtime, 'id', { configurable: true, value: 'b'.repeat(32) });
  vi.spyOn(fakeBrowser.runtime, 'getURL').mockImplementation((path) => `chrome-extension://${fakeBrowser.runtime.id}/${path.replace(/^\//, '')}`);
  await new Promise<void>((resolve, reject) => { const r = indexedDB.deleteDatabase('chirp-proof'); r.onsuccess = () => resolve(); r.onerror = () => reject(r.error); });
  await fakeBrowser.storage.local.set({ 'chirp:connection': { credential, session: identity } });
  await writeProof({ tabId, screenshot: new Blob([png], { type: 'image/png' }), identity, state: 'draft', request: {
    transportVersion: 1, chirpId,
    destination: { dataSourceId: '11111111-1111-4111-8111-111111111111', project: 'Test' },
    title: 'Original title', description: '', priority: 'Medium',
    page: { url: 'http://127.0.0.1:4173/fixture.html', title: 'Chirp proof fixture' },
    screenshot: { assetId, contentType: 'image/png', bytes: png.length },
  } });
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(Error('Synthetic unavailable transport'));
});

it('accepts only bounded field edits and pinned source links', () => {
  expect(parseEditorMessage(save)).toEqual(save);
  expect(parseEditorMessage({ ...save, fields: { ...fields, title: '' } })).not.toBeNull();
  for (const value of [{ ...save, reporter: identity }, { ...save, tabId: -1 }, { ...save, revision: .5 }, { ...save, fields: { ...fields, title: 'x'.repeat(201) } }, { ...save, fields: { ...fields, destination: 'foreign' } }]) expect(parseEditorMessage(value)).toBeNull();
  expect(savedEditorTarget(`?tabId=9&chirpId=${chirpId}`)).toEqual({ tabId, chirpId });
  for (const search of [`?tabId=09&chirpId=${chirpId}`, `?tabId=9&tabId=9&chirpId=${chirpId}`, '?tabId=9&chirpId=bad', `?tabId=9&chirpId=${chirpId}&url=https://example.com`]) expect(savedEditorTarget(search)).toBeNull();
});

it('rejects content scripts, other extension pages and mismatched target URLs', () => {
  const sender = { id: fakeBrowser.runtime.id, origin: `chrome-extension://${fakeBrowser.runtime.id}`, url: fakeBrowser.runtime.getURL(`/editor.html?tabId=9&chirpId=${chirpId}`) };
  expect(isEditorSender(sender, load)).toBe(true);
  expect(isEditorSender({ ...sender, tab: { id: 9 } }, load)).toBe(true);
  expect(isEditorSender({ ...sender, origin: 'https://client.example', tab: { id: 9 } }, load)).toBe(false);
  expect(isEditorSender({ ...sender, frameId: 1 }, load)).toBe(false);
  expect(isEditorSender({ ...sender, id: 'foreign' }, load)).toBe(false);
  expect(isEditorSender({ ...sender, url: 'https://client.example/editor.html' }, load)).toBe(false);
  expect(isEditorSender({ ...sender, url: fakeBrowser.runtime.getURL('/proof.html') }, load)).toBe(false);
  expect(isEditorSender(sender, { ...load, tabId: 10 })).toBe(false);
});

it('returns only view data and binds it to the original report and reporter', async () => {
  const result = await handleEditorMessage(load);
  expect(result).toMatchObject({ ok: true, view: { reporter: { name: identity.personName, id: identity.notionUserId }, revision: 0, locked: false } });
  expect(JSON.stringify(result)).not.toContain(credential);
  expect(JSON.stringify(result)).not.toMatch(/credential|screenshot|assetId/);
  expect(await handleEditorMessage({ ...load, chirpId: 'd'.repeat(32) })).toMatchObject({ ok: false });
  expect(fetch).not.toHaveBeenCalled();
});

it('persists empty in-progress titles and rejects a stale writer without losing newer edits', async () => {
  const before = (await readProof(tabId))!;
  expect(await handleEditorMessage({ ...save, fields: { ...fields, title: '' } })).toMatchObject({ ok: true, view: { fields: { title: '' }, revision: 1 } });
  expect(await handleEditorMessage(save)).toMatchObject({ ok: false, message: expect.stringContaining('newer version') });
  const restored = (await readProof(tabId))!;
  expect(restored.editor?.fields.title).toBe('');
  expect(restored.request.chirpId).toBe(before.request.chirpId);
  expect(await restored.screenshot.arrayBuffer()).toEqual(await before.screenshot.arrayBuffer());
  expect(await handleEditorMessage(send)).toMatchObject({ ok: false, message: expect.stringContaining('Add a title') });
  expect(fetch).not.toHaveBeenCalled();
});

it('seals normalized fields before upload and rejects editing an interrupted send', async () => {
  await handleEditorMessage({ ...save, fields: { ...fields, title: '  Edited title  ' } });
  const result = await handleEditorMessage(send);
  expect(result).toMatchObject({ ok: true, view: { state: 'failed', locked: true, fields } });
  const frozen = (await readProof(tabId))!;
  expect(frozen.requestFrozen).toBe(true);
  expect(frozen.request).toMatchObject(fields);
  expect(await handleEditorMessage({ ...save, revision: 1 })).toMatchObject({ ok: false, message: expect.stringContaining('locked') });
  await writeProof({ ...frozen, state: 'sending' });
  expect(await handleEditorMessage(load)).toMatchObject({ ok: true, view: { locked: true, state: 'failed', message: expect.stringContaining('interrupted') } });
});

it('retries an uncertain POST with exactly the same report body and skips sent repeats', async () => {
  await handleEditorMessage(save);
  const bodies: string[] = [];
  const fetcher = vi.mocked(fetch);
  fetcher.mockImplementation(async (url, init) => {
    if (String(url).includes('/assets/')) return Response.json({ ok: true, assetId, bytes: png.length, digest: await sha256(png) });
    bodies.push(String(init?.body));
    if (bodies.length === 1) throw Error('Synthetic lost receipt after POST');
    return Response.json({ ok: true, chirpId, pageUrl: 'https://app.notion.com/synthetic-receipt' });
  });
  expect(await handleEditorMessage(send)).toMatchObject({ ok: true, view: { state: 'failed', locked: true } });
  expect(await handleEditorMessage(send)).toMatchObject({ ok: true, view: { state: 'sent' } });
  expect(bodies).toHaveLength(2);
  expect(bodies[0]).toBe(bodies[1]);
  expect(JSON.parse(bodies[0]!)).toMatchObject({ ...fields, chirpId });
  const count = fetcher.mock.calls.length;
  expect(await handleEditorMessage(send)).toMatchObject({ ok: true, view: { state: 'sent' } });
  expect(fetcher.mock.calls).toHaveLength(count);
});

it('refuses a different person or workspace before loading or sending', async () => {
  await handleEditorMessage(save);
  for (const session of [{ ...identity, notionUserId: '88888888-8888-4888-8888-888888888888' }, { ...identity, workspaceId: '77777777-7777-4777-8777-777777777777' }]) {
    await fakeBrowser.storage.local.set({ 'chirp:connection': { credential, session } });
    expect(await handleEditorMessage(load)).toMatchObject({ ok: false, message: expect.stringContaining('Reconnect') });
    expect(await handleEditorMessage(send)).toMatchObject({ ok: false });
  }
  expect(fetch).not.toHaveBeenCalled();
});

it('refuses tampering with a frozen local snapshot and keeps the last valid record', async () => {
  await handleEditorMessage(save); await handleEditorMessage(send);
  const frozen = (await readProof(tabId))!;
  await expect(writeProof({ ...frozen, editor: { revision: 2, fields: { ...fields, title: 'Changed after POST' } } })).rejects.toThrow('invalid');
  expect((await readProof(tabId))?.request.title).toBe(fields.title);
});


it('atomically saves an annotated PNG/history with original bytes and rejects stale, mismatched or frozen replacement', async () => {
  const annotations = { width:1,height:1,index:0,history:[{crop:{x:0,y:0,width:1,height:1},shapes:[]}] };
  const pngText=btoa(String.fromCharCode(...png));
  const annotate={type:'EDITOR_ANNOTATE' as const,tabId,chirpId,revision:0,annotations,png:pngText,originalPng:pngText,privacyRedacted:false};
  expect(parseEditorMessage(annotate)).toEqual(annotate);
  expect(parseEditorMessage({...annotate,png:'!'.repeat(44)})).toBeNull();
  expect(parseEditorMessage({...annotate,png:'A'.repeat(7_000_000)})).toBeNull();
  expect(await handleEditorMessage({...annotate,annotations:{...annotations,width:2}})).toMatchObject({ok:false});
  expect((await readProof(tabId))?.annotations).toBeUndefined();
  expect(await handleEditorMessage(annotate)).toMatchObject({ok:true,view:{revision:1}});
  const restored=(await readProof(tabId))!;
  expect(restored.annotations).toEqual(annotations);
  expect(await restored.sourceScreenshot!.arrayBuffer()).toEqual(png.buffer);
  expect(restored.request.screenshot.bytes).toBe(restored.screenshot.size);
  expect(restored.request.transportVersion).toBe(2);
  expect(await restored.originalOutput!.arrayBuffer()).toEqual(png.buffer);
  if(restored.request.transportVersion!==2)throw Error('Missing paired output');
  expect(restored.request.originalScreenshot.assetId).not.toBe(restored.request.screenshot.assetId);
  expect(await handleEditorMessage({...annotate,revision:1,privacyRedacted:true})).toMatchObject({ok:false});
  expect(await handleEditorMessage(annotate)).toMatchObject({ok:false,message:expect.stringContaining('newer version')});
  expect(await handleEditorMessage({...annotate,revision:1,png:btoa('x'.repeat(40))})).toMatchObject({ok:false});
  expect((await readProof(tabId))?.editor?.revision).toBe(1);
  vi.mocked(fetch).mockImplementation(async(url)=>String(url).includes('/proof/outputs')?Response.json({dataSourceId:'11111111-1111-4111-8111-111111111111',project:'Test',outputVersion:2}):Promise.reject(Error('Synthetic unavailable transport')));
  await handleEditorMessage({...send,revision:1});
  expect(await handleEditorMessage({...annotate,revision:1})).toMatchObject({ok:false,message:expect.stringContaining('locked')});
  expect((await readProof(tabId))?.annotations).toEqual(annotations);
});

it('keeps date/assignee edits across reopen and supports clearing without losing the images',async()=>{
 const extended={...fields,deadline:'2026-12-31',assigneeId:identity.notionUserId};
 expect(await handleEditorMessage({...save,fields:extended})).toMatchObject({ok:true,view:{fields:extended,revision:1}});
 expect(await handleEditorMessage(load)).toMatchObject({ok:true,view:{fields:extended}});
 const image=(await readProof(tabId))!.screenshot;
 expect(await handleEditorMessage({...save,revision:1,fields})).toMatchObject({ok:true,view:{revision:2}});
 const restored=(await readProof(tabId))!;expect(restored.editor!.fields).toEqual(fields);expect(await restored.screenshot.arrayBuffer()).toEqual(await image.arrayBuffer());
 for(const value of [{...save,fields:{...fields,deadline:'2026-02-30'}},{...save,fields:{...fields,assigneeId:'not-a-user'}},{type:'EDITOR_OPTIONS',tabId,chirpId,cursor:'x'.repeat(257)}])expect(parseEditorMessage(value)).toBeNull();
});
it('fails field-capability negotiation before forwarding images to an older Worker',async()=>{
 await handleEditorMessage({...save,fields:{...fields,deadline:'2026-12-31'}});
 const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('not available',{status:404}));
 expect(await handleEditorMessage({...send,revision:1})).toMatchObject({ok:false});
 const draft=(await readProof(tabId))!;expect(draft.state).toBe('draft');expect(draft.requestFrozen).not.toBe(true);expect(draft.editor!.fields.deadline).toBe('2026-12-31');
 expect(fetcher.mock.calls.every(([,init])=>!init?.method||init.method==='GET')).toBe(true);
});
it('freezes optional choices into byte-identical retries and refuses later mutation',async()=>{
 const extended={...fields,deadline:'2026-12-31',assigneeId:identity.notionUserId};await handleEditorMessage({...save,fields:extended});
 const bodies:string[]=[];let first=true;const report=(await readProof(tabId))!.request;
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
  if(String(url).endsWith('/v1/proof/fields'))return Response.json({dataSourceId:report.destination.dataSourceId,project:report.destination.project,fieldVersion:1,editable:['deadline','assignee'],people:[{id:identity.notionUserId,name:'Person'}],nextCursor:null});
  if(init?.method==='PUT')return Response.json({ok:true,assetId:report.screenshot.assetId,bytes:png.length,digest:await sha256(png)});
  bodies.push(init!.body as string);if(first){first=false;return Response.json({ok:false,error:{code:'UNAVAILABLE',message:'The card result is uncertain. Retry.',retryable:true}},{status:503});}
  return Response.json({ok:true,chirpId,pageUrl:'https://app.notion.com/proof'});
 });
 expect(await handleEditorMessage({...send,revision:1})).toMatchObject({ok:true,view:{locked:true,fields:extended}});
 expect(await handleEditorMessage({...save,revision:1,fields:{...extended,deadline:'2027-01-01'}})).toMatchObject({ok:false});
 expect(await handleEditorMessage({...send,revision:1})).toMatchObject({ok:true,view:{state:'sent'}});expect(bodies).toHaveLength(2);expect(bodies[0]).toBe(bodies[1]);expect(JSON.parse(bodies[0]!)).toMatchObject(extended);
});

it('clears values inherited from an older saved request before freezing the new send',async()=>{
 const initial=(await readProof(tabId))!;
 await writeProof({...initial,request:{...initial.request,deadline:'2026-12-31',assigneeId:identity.notionUserId}});
 await handleEditorMessage({...save,fields});
 const bodies:string[]=[];
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
  if(init?.method==='PUT')return Response.json({ok:true,assetId,bytes:png.length,digest:await sha256(png)});
  bodies.push(init!.body as string);return Response.json({ok:true,chirpId,pageUrl:'https://app.notion.com/proof'});
 });
 expect(await handleEditorMessage(send)).toMatchObject({ok:true,view:{state:'sent'}});
 const body=JSON.parse(bodies[0]!);expect(body).not.toHaveProperty('deadline');expect(body).not.toHaveProperty('assigneeId');
 expect(fetcher.mock.calls.some(([url])=>String(url).includes('/proof/fields'))).toBe(false);
});
it('an unavailable field-options request preserves the selected choices and saved media',async()=>{
 const extended={...fields,deadline:'2026-12-31',assigneeId:identity.notionUserId};await handleEditorMessage({...save,fields:extended});
 vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(null,{status:503}));
 expect(await handleEditorMessage({type:'EDITOR_OPTIONS',tabId,chirpId})).toMatchObject({ok:false});
 const restored=(await readProof(tabId))!;expect(restored.editor!.fields).toEqual(extended);expect(await restored.screenshot.arrayBuffer()).toEqual(png.buffer);expect(restored.requestFrozen).not.toBe(true);
});

const alternative={destinationVersion:1 as const,id:'77777777-7777-4777-8777-777777777777',name:'Client Bugs',projects:['Client A','Client B'],editable:['priority','deadline','assignee'] as const,issues:[],statusType:'select' as const};
it('changes database/project atomically with revision, identity, fields and image preservation',async()=>{
 const fetcher=vi.mocked(fetch).mockResolvedValue(Response.json(alternative));
 await handleEditorMessage(save);const before=(await readProof(tabId))!;
 const change={type:'EDITOR_DESTINATION',tabId,chirpId,revision:1,destination:{dataSourceId:alternative.id,project:'Client B'}} as const;
 expect(parseEditorMessage(change)).toEqual(change);
 expect(await handleEditorMessage(change)).toMatchObject({ok:true,view:{revision:2,destination:change.destination,fields}});
 const after=(await readProof(tabId))!;expect(after.request.destinationVersion).toBe(1);expect(after.request.destination).toEqual(change.destination);expect(after.identity).toEqual(before.identity);expect(await after.screenshot.arrayBuffer()).toEqual(await before.screenshot.arrayBuffer());
 expect(await handleEditorMessage(change)).toMatchObject({ok:false});expect(fetcher).toHaveBeenCalledTimes(1);
 after.requestFrozen=true;after.request={...after.request,...fields};await writeProof(after);
 expect(await handleEditorMessage({...change,revision:2})).toMatchObject({ok:false,message:expect.stringContaining('locked')});
});
it('keeps the original destination on inaccessible schemas, unknown projects or incompatible saved choices',async()=>{
 await handleEditorMessage({...save,fields:{...fields,deadline:'2026-12-31'}});
 const change={type:'EDITOR_DESTINATION',tabId,chirpId,revision:1,destination:{dataSourceId:alternative.id,project:'Client B'}} as const;
 for(const data of [{...alternative,issues:['Name: needs title.']},{...alternative,projects:['Other']},{...alternative,editable:['priority']}]){
 vi.mocked(fetch).mockResolvedValue(Response.json(data));expect(await handleEditorMessage(change)).toMatchObject({ok:false});expect((await readProof(tabId))?.request.destination.project).toBe('Test');expect((await readProof(tabId))?.editor?.fields.deadline).toBe('2026-12-31');
 }
});
it('keeps a selected destination editable when an older Worker lacks the capability',async()=>{
 vi.mocked(fetch).mockResolvedValue(Response.json(alternative));await handleEditorMessage({type:'EDITOR_DESTINATION',tabId,chirpId,revision:0,destination:{dataSourceId:alternative.id,project:'Client A'}});
 const fetcher=vi.mocked(fetch).mockReset().mockResolvedValue(new Response('',{status:404}));expect(await handleEditorMessage(send)).toMatchObject({ok:false});
 const kept=(await readProof(tabId))!;expect(kept.state).toBe('draft');expect(kept.requestFrozen).not.toBe(true);expect(fetcher.mock.calls.some(([,init])=>init?.method==='PUT'||init?.method==='POST')).toBe(false);
});

it('saves and removes owned attachments with revision checks while preserving the captured image',async()=>{
 const {stageAttachment,readAttachment}=await import('./local-attachments');const assetId=crypto.randomUUID();await stageAttachment(tabId,chirpId,assetId,new File(['Owned note'],'note.txt',{type:'text/plain'}));
 const add={type:'EDITOR_ATTACH',tabId,chirpId,revision:0,assetId} as const;
 expect(parseEditorMessage(add)).toEqual(add);expect(await handleEditorMessage(add)).toMatchObject({ok:true,view:{revision:1,attachments:[{assetId,name:'note.txt'}]}});
 expect(await handleEditorMessage(add)).toMatchObject({ok:false});expect(await(await readAttachment(assetId)).blob.text()).toBe('Owned note');
 const before=(await readProof(tabId))!;expect(await handleEditorMessage({type:'EDITOR_REMOVE_ATTACHMENT',tabId,chirpId,revision:1,assetId})).toMatchObject({ok:true,view:{revision:2,attachments:[]}});expect(await(await readProof(tabId))!.screenshot.arrayBuffer()).toEqual(await before.screenshot.arrayBuffer());
});
it('refuses attachment records from a different report or a frozen draft',async()=>{
 const {stageAttachment}=await import('./local-attachments');const assetId=crypto.randomUUID();await stageAttachment(tabId,'d'.repeat(32),assetId,new File(['x'],'other.txt',{type:'text/plain'}));
 expect(await handleEditorMessage({type:'EDITOR_ATTACH',tabId,chirpId,revision:0,assetId})).toMatchObject({ok:false});expect((await readProof(tabId))?.attachments).toBeUndefined();
 const draft=(await readProof(tabId))!;await writeProof({...draft,requestFrozen:true});expect(await handleEditorMessage({type:'EDITOR_REMOVE_ATTACHMENT',tabId,chirpId,revision:0,assetId})).toMatchObject({ok:false,message:expect.stringContaining('locked')});
});
it('keeps attachments editable and never forwards images when the Worker lacks file support',async()=>{
 const {stageAttachment}=await import('./local-attachments');const assetId=crypto.randomUUID();await stageAttachment(tabId,chirpId,assetId,new File(['saved'],'kept.txt',{type:'text/plain'}));await handleEditorMessage({type:'EDITOR_ATTACH',tabId,chirpId,revision:0,assetId});
 const fetcher=vi.mocked(fetch).mockResolvedValue(new Response('',{status:404}));expect(await handleEditorMessage(send)).toMatchObject({ok:false});const kept=(await readProof(tabId))!;expect(kept.state).toBe('draft');expect(kept.requestFrozen).not.toBe(true);expect(kept.attachments).toHaveLength(1);expect(fetcher.mock.calls.some(([,init])=>init?.method==='PUT'||init?.method==='POST')).toBe(false);
});

it('accepts bounded database-people requests only for a pinned report and rejects disconnected accounts',async()=>{
 const message={type:'EDITOR_DATABASE_PEOPLE',tabId,chirpId,cursor:'abc_DEF-123'};expect(parseEditorMessage(message)).toEqual(message);expect(parseEditorMessage({...message,cursor:'x'.repeat(2049)})).toBeNull();expect(parseEditorMessage({...message,sourceId:crypto.randomUUID()})).toBeNull();
 await fakeBrowser.storage.local.remove('chirp:connection');expect((await handleEditorMessage({type:'EDITOR_DATABASE_PEOPLE',tabId,chirpId})).ok).toBe(false);expect(fetch).not.toHaveBeenCalled();
});

const slackPreference={teamId:'T123',channel:{id:'C123',name:'qa'},enabled:true,destination:{dataSourceId:'11111111-1111-4111-8111-111111111111',project:'Test'}};
const toggleSlack={type:'EDITOR_SLACK',tabId,chirpId,revision:0,enabled:false} as const;
async function withSlack(){const draft=(await readProof(tabId))!;await writeProof({...draft,slackPreference});return draft;}
it('persists per-report Slack off through reload without changing the outbound request or image',async()=>{
 const before=await withSlack();expect(await handleEditorMessage(load)).toMatchObject({ok:true,view:{slackPreference}});
 expect(parseEditorMessage(toggleSlack)).toEqual(toggleSlack);
 expect(await handleEditorMessage(toggleSlack)).toMatchObject({ok:true,view:{revision:1,slackPreference:{...slackPreference,enabled:false}}});
 const after=(await readProof(tabId))!;expect(after.request).toEqual(before.request);expect(await after.screenshot.arrayBuffer()).toEqual(await before.screenshot.arrayBuffer());expect(after.identity).toEqual(before.identity);
 expect(await handleEditorMessage(load)).toMatchObject({ok:true,view:{revision:1,slackPreference:{enabled:false}}});expect(fetch).not.toHaveBeenCalled();
});
it('refuses Slack channel injection, stale revisions, absent channels and frozen reports',async()=>{
 expect((await handleEditorMessage(load)).ok).toBe(true);expect((await handleEditorMessage(toggleSlack)).ok).toBe(false);
 for(const value of [{...toggleSlack,enabled:'false'},{...toggleSlack,channel:{id:'COTHER',name:'foreign'}},{...toggleSlack,teamId:'TOTHER'}])expect(parseEditorMessage(value)).toBeNull();
 await withSlack();await handleEditorMessage(toggleSlack);expect((await handleEditorMessage(toggleSlack)).ok).toBe(false);
 const saved=(await readProof(tabId))!;await writeProof({...saved,requestFrozen:true});expect((await handleEditorMessage({...toggleSlack,revision:1,enabled:true})).ok).toBe(false);expect((await readProof(tabId))?.slackPreference?.enabled).toBe(false);
});
it('keeps old drafts readable and rejects mismatched destination metadata without erasing the saved report',async()=>{
 const old=(await readProof(tabId))!;expect(old.slackPreference).toBeUndefined();await withSlack();
 await expect(writeProof({...old,slackPreference:{...slackPreference,destination:{...slackPreference.destination,project:'Other'}}})).rejects.toThrow('different destination');
 expect((await readProof(tabId))?.slackPreference).toEqual(slackPreference);
 await expect(writeProof({...old,slackPreference:{...slackPreference,enabled:'false' as any}})).rejects.toThrow();expect((await readProof(tabId))?.request).toEqual(old.request);
});
it.each(['person','workspace'])('refuses Slack toggle by another %s without any provider call',async kind=>{
 await withSlack();await fakeBrowser.storage.local.set({'chirp:connection':{credential,session:{...identity,...(kind==='person'?{notionUserId:crypto.randomUUID()}:{workspaceId:crypto.randomUUID()})}}});
 expect((await handleEditorMessage(toggleSlack)).ok).toBe(false);expect((await readProof(tabId))?.slackPreference).toEqual(slackPreference);expect(fetch).not.toHaveBeenCalled();
});
it('clears the saved channel when a report destination changes',async()=>{
 await withSlack();vi.mocked(fetch).mockResolvedValue(Response.json(alternative));
 const reply=await handleEditorMessage({type:'EDITOR_DESTINATION',tabId,chirpId,revision:0,destination:{dataSourceId:alternative.id,project:'Client A'}});
 expect(reply).toMatchObject({ok:true,view:{revision:1,destination:{dataSourceId:alternative.id,project:'Client A'}}});expect((await readProof(tabId))?.slackPreference).toBeUndefined();
});
