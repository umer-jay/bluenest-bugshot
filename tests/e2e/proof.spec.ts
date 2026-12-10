import { ATTACHMENT_PART_BYTES,ATTACHMENT_MAX_BYTES,ATTACHMENT_MAX_FILES,type AttachmentReference } from '../../packages/shared/src/attachments';
import {
  test,
  expect,
  chromium,
  type Page,
  type Worker,
} from '@playwright/test';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import { exerciseAnnotations } from './annotation-actions';
import type { SendRequest } from '../../packages/shared/src/send';
import {nativeDiagnostics} from './native-diagnostics';
import type { AnnotationDocument } from '../../apps/extension/src/editor/annotations';

declare const chrome: {
  tabs: { captureVisibleTab(): Promise<string> };
  storage: Record<
    'local' | 'session',
    {
      setAccessLevel(options: {
        accessLevel: 'TRUSTED_CONTEXTS';
      }): Promise<void>;
      set(items: Record<string, unknown>): Promise<void>;
    }
  >;
  identity: { getRedirectURL(path: string): string };
};
const api = 'https://chirp-v2-staging.axel-ece.workers.dev';
const identity = {
  workspaceId: '55555555-5555-4555-8555-555555555555',
  notionUserId: '44444444-4444-4444-8444-444444444444',
  workspaceName: 'Synthetic test',
  personName: 'Synthetic person',
};
const destination = {
  dataSourceId: '11111111-1111-4111-8111-111111111111',
  project: 'Test',
};
async function saved(worker: Worker,includeSource=false) {
  return worker.evaluate(async (includeSource) => {
    if (
      !(await indexedDB.databases()).some(
        (database) => database.name === 'chirp-proof',
      )
    )
      return null;
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('chirp-proof');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    try {
      const rows = await new Promise<
        Array<{
          request: SendRequest;
          editor?: { revision: number; fields: { title: string; description: string; priority: string } };
          requestFrozen?: boolean;
          attachments?:AttachmentReference[];
          screenshot: Blob;
          sourceScreenshot?: Blob;
          originalOutput?: Blob;
          annotations?: AnnotationDocument;
          state: string;
          pageUrl?: string;
        }>
      >((resolve, reject) => {
        const r = db.transaction('drafts').objectStore('drafts').getAll();
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
      const row = rows[0];
      if (!row) return null;
      const bitmap = await createImageBitmap(row.screenshot);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const drawing = canvas.getContext('2d');
      if (!drawing) throw Error('Missing screenshot pixel reader');
      drawing.drawImage(bitmap, 0, 0);
      bitmap.close();
      const firstPixel = Array.from(drawing.getImageData(0, 0, 1, 1).data);
      const bytes = await row.screenshot.arrayBuffer();
      let sourcePng:string|null=null;
      if(includeSource){const data=new Uint8Array(await (row.sourceScreenshot??row.screenshot).arrayBuffer());let binary='';for(let i=0;i<data.length;i+=32768)binary+=String.fromCharCode(...data.subarray(i,i+32768));sourcePng=btoa(binary);}
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      return {
        request: row.request,
        state: row.state,
        editor: row.editor,
        attachments:row.attachments??[],
        requestFrozen: row.requestFrozen,
        pageUrl: row.pageUrl || '',
        firstPixel,
        annotations:row.annotations,
        sourcePng,
        originalDigest:row.originalOutput ? btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',await row.originalOutput.arrayBuffer())))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'') : null,
        sourceDigest:row.sourceScreenshot ? btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',await row.sourceScreenshot.arrayBuffer())))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'') : null,
        bytes: bytes.byteLength,
        digest: btoa(String.fromCharCode(...hash))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, ''),
      };
    } finally {
      db.close();
    }
  },includeSource);
}

test('native saved editor retains edited fields and retries the same capture after reload', async () => {
  test.setTimeout(60_000);
  // Chrome exposes action popups as 'other' targets; include them in this owned test driver.
  const oldAttachOther = process.env.PW_CHROMIUM_ATTACH_TO_OTHER;
  process.env.PW_CHROMIUM_ATTACH_TO_OTHER = '1';
  const profile = await mkdtemp(join(tmpdir(), 'chirp-proof-native-'));
  const html = await readFile(resolve('tests/fixtures/fixture.html'));
  const server = createServer((request, response) => {
    if (
      new URL(request.url || '/', 'http://127.0.0.1:4173').pathname !==
      '/fixture.html'
    ) {
      response.writeHead(404);
      response.end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'text/html',
      'Cache-Control': 'no-store',
    });
    response.end(html);
  });
  let context;
  let diagnostics:ReturnType<typeof nativeDiagnostics>|undefined;
  let listening = false;
  const errors: string[] = [];
  let uncertainCreate = true;
  let uploadCount = 0;
  let failOriginal=true;
  let originalOutputId='';
  const uploadedById=new Map<string,Buffer[]>();
  let releaseCreate: () => void = () => undefined;
  const createGate = new Promise<void>((resolve) => { releaseCreate = resolve; });
  const outgoingBodies: unknown[] = [];
  const outgoingSerialized: string[] = [];
  let uploaded: Buffer | undefined;
  let outgoingReport: unknown;
  let originalId = '';
  let failFieldOptions=false;
  let omitAssignee=false;
  let failCatalog=false;
  let catalogRequests=0;
  const extraUploads=new Map<string,{uploadId:string;descriptor:{parts:string[];name:string};parts:Map<number,Buffer>;complete:boolean}>();
  const currentInfo={destinationVersion:1,id:destination.dataSourceId,name:'Staging Bugs',projects:[destination.project],editable:['priority','deadline','assignee'],issues:[],statusType:'select'};
  const alternativeInfo={...currentInfo,id:'88888888-8888-4888-8888-888888888888',name:'Client Bugs',projects:['Client A','Client B']};
  const brokenInfo={...currentInfo,id:'99999999-9999-4999-8999-999999999999',name:'Broken Bugs',issues:['Name: needs title; found missing.']};
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(4173, '127.0.0.1', () => {
        listening = true;
        resolve();
      });
    });
    context = await chromium.launchPersistentContext(profile, {
      channel: 'chromium',
      headless: process.env.CHIRP_HEADED !== '1',
      viewport: { width: 1100, height: 780 },
      ignoreDefaultArgs: ['--disable-extensions'],
      args: ['--enable-unsafe-extension-debugging'],
    });
    diagnostics=nativeDiagnostics(context,test.info());await diagnostics.ready;
    context.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    context.on('weberror', (error) => errors.push(error.error().message));
    await context.route(api + '/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if(url.pathname==='/v1/attachments/config'){await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({attachmentVersion:1,partBytes:ATTACHMENT_PART_BYTES,maxBytes:ATTACHMENT_MAX_BYTES,maxFiles:ATTACHMENT_MAX_FILES})});return;}
      if(url.pathname.startsWith('/v1/attachments/')){
        const id=url.pathname.split('/')[3]!;
        if(request.method()==='POST'&&!url.pathname.endsWith('/complete')){
          if(!extraUploads.has(id))extraUploads.set(id,{uploadId:crypto.randomUUID(),descriptor:request.postDataJSON(),parts:new Map(),complete:false});
        }
        const file=extraUploads.get(id)!;
        if(request.method()==='PUT')file.parts.set(Number(url.pathname.split('/').at(-1)),request.postDataBuffer()!);
        if(url.pathname.endsWith('/complete'))file.complete=true;
        await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({assetId:id,uploadId:file.uploadId,uploadedParts:[...file.parts.keys()],complete:file.complete})});return;
      }
      if(url.pathname==='/v1/destinations'){
        catalogRequests++;
        if(failCatalog){await route.fulfill({status:503,body:'Synthetic database-list outage'});return;}
        const second=request.headers()['x-chirp-cursor']==='databases-page-2';
        await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({destinationVersion:1,destinations:second?[alternativeInfo,brokenInfo]:[currentInfo],nextCursor:second?null:'databases-page-2'})});return;
      }
      if(url.pathname.startsWith('/v1/destinations/')){
        const info=url.pathname.includes(alternativeInfo.id)?alternativeInfo:currentInfo;
        if(url.pathname.endsWith('/fields')){
          if(failFieldOptions){await route.fulfill({status:503,body:'Synthetic field-options outage'});return;}
          const second=request.headers()['x-chirp-cursor']==='page-2';
          await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({...info,people:second?(omitAssignee?[]:[{id:'77777777-7777-4777-8777-777777777777',name:'Synthetic assignee'}]):[{id:identity.notionUserId,name:identity.personName}],nextCursor:second?null:'page-2'})});
        }else await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(info)});
        return;
      }
      if (url.pathname === '/v1/proof/fields') {
        if(failFieldOptions){await route.fulfill({status:503,body:'Synthetic field-options outage'});return;}
        const second=request.headers()['x-chirp-cursor']==='page-2';
        await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({...destination,fieldVersion:1,editable:['deadline','assignee'],people:second?(omitAssignee?[]:[{id:'77777777-7777-4777-8777-777777777777',name:'Synthetic assignee'}]):[{id:identity.notionUserId,name:identity.personName}],nextCursor:second?null:'page-2'})});return;
      }
      if (url.pathname === '/v1/proof/outputs') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({...destination,outputVersion:2}),
        });
        return;
      }
      if (url.pathname.startsWith('/v1/assets/')) {
        uploadCount++;
        uploaded = request.postDataBuffer()!;
        const id=url.pathname.split('/').at(-1)!;
        uploadedById.set(id,[...(uploadedById.get(id)??[]),uploaded]);
        if(id===originalOutputId&&failOriginal){failOriginal=false;await route.fulfill({status:503,body:'Synthetic original-upload failure'});return;}
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            assetId: url.pathname.split('/').pop(),
            bytes: uploaded.length,
            digest: createHash('sha256').update(uploaded).digest('base64url'),
          }),
        });
        return;
      }
      if (url.pathname === '/v1/chirps') {
        outgoingReport = request.postDataJSON();
        outgoingBodies.push(outgoingReport);
        outgoingSerialized.push(request.postData()!);
        if (uncertainCreate) {
          uncertainCreate = false;
          await createGate;
          await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, error: { code: 'UNAVAILABLE', message: 'The card result is uncertain. Your screenshot is saved. Retry to check again.', retryable: true } }) });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            chirpId: originalId,
            pageUrl: 'https://app.notion.com/chirp-local-proof',
          }),
        });
        return;
      }
      await route.abort();
      throw Error('Unexpected staging request in native test.');
    });
    const setup = await context.newPage();
    await setup.goto('chrome://extensions/');
    await setup.evaluate(
      'chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})',
    );
    await setup.close();
    const browser = context.browser();
    if (!browser) throw Error('Missing persistent browser');
    const debug = await browser.newBrowserCDPSession();
    const loaded = await debug.send('Extensions.loadUnpacked', {
      path: resolve('apps/extension/.output/chrome-mv3'),
    });
    let worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    expect(
      await worker.evaluate(
        'chrome.runtime.getManifest().action.default_popup',
      ),
    ).toBe('launch.html');
    const fixture = await context.newPage();
    await fixture.goto(
      'http://127.0.0.1:4173/fixture.html?email=synthetic-private-marker#token=synthetic-secret-marker',
    );
    await fixture.bringToFront();
    const before = await worker.evaluate(async () => {
      try {
        await chrome.tabs.captureVisibleTab();
        return true;
      } catch {
        return false;
      }
    });
    expect(before).toBe(false);
    const redirect = await worker.evaluate(
      async ({ identity }) => {
        await chrome.storage.local.setAccessLevel({
          accessLevel: 'TRUSTED_CONTEXTS',
        });
        await chrome.storage.session.setAccessLevel({
          accessLevel: 'TRUSTED_CONTEXTS',
        });
        await chrome.storage.local.set({
          'chirp:connection': { credential: 'a'.repeat(43), session: identity },
        });
        return chrome.identity.getRedirectURL('chirp-auth');
      },
      { identity },
    );
    expect(redirect).toBe(`https://${loaded.id}.chromiumapp.org/chirp-auth`);
    const targets = await debug.send('Target.getTargets', {
      filter: [{ type: 'tab' }, { exclude: true }],
    });
    const target = targets.targetInfos.find(
      (info) => info.type === 'tab' && info.url === fixture.url(),
    )?.targetId;
    if (!target)
      throw Error(
        'No fixture tab target: ' +
          JSON.stringify(
            targets.targetInfos.map((info) => ({
              type: info.type,
              url: info.url,
            })),
          ),
      );
    async function openAction(): Promise<Page> {
      worker=context!.serviceWorkers().find((w:Worker)=>w.url().startsWith(`chrome-extension://${loaded.id}/`))??await context!.waitForEvent('serviceworker',{timeout:5000});
      await worker.evaluate("chrome.action.setPopup({popup:'proof.html'})");
      await fixture.bringToFront();
      const popup = context!
        .waitForEvent('page', { timeout: 10000 })
        .catch(() => null);
      let actionError: unknown;
      const action = debug
        .send('Extensions.triggerAction', { id: loaded.id, targetId: target! })
        .catch((error) => {
          actionError = error;
        });
      const page = await popup;
      if (actionError) throw actionError;
      if (!page)
        throw Error(
          'Action did not open an extension popup page: ' +
            JSON.stringify(
              (
                await debug.send('Target.getTargets', { filter: [{}] })
              ).targetInfos.map((info) => ({ type: info.type, url: info.url })),
            ),
        );
      await action;
      await page.waitForURL(`chrome-extension://${loaded.id}/proof.html`, {
        timeout: 10000,
      });
      return page;
    }
    let popup = await openAction();
    await popup.getByRole('button', { name: 'capture', exact: true }).click();
    await expect.poll(async () => (await saved(worker))?.state).toBe('draft');
    const first = (await saved(worker,true))!;
    originalId = first.request.chirpId;
    if(first.request.transportVersion!==2)throw Error('Expected two-image capture');
    originalOutputId=first.request.originalScreenshot.assetId;
    expect(first.originalDigest).toBe(first.digest);
    const sourceImage=PNG.sync.read(Buffer.from(first.sourcePng!,'base64'));
    expect(first.bytes).toBeGreaterThan(1000);
    expect(first.firstPixel).toEqual([238, 242, 255, 255]);
    expect(first.request.page.url).toBe('http://127.0.0.1:4173/fixture.html');
    async function openEditor(popup: Page): Promise<Page> {
      const opened = context!.waitForEvent('page');
      await popup.getByRole('button', { name: 'Open saved editor', exact: true }).click();
      const page = await opened;
      await page.waitForURL((url: URL) => url.pathname === '/editor.html' && url.searchParams.get('chirpId') === originalId);
      await expect(page.getByRole('dialog', { name: 'Report a bug' })).toBeVisible();
      return page;
    }
    // Simulate an existing editable v1 record from before two-image output without changing bytes.
    await worker.evaluate(async()=>{
      const db=await new Promise<IDBDatabase>((ok,bad)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);});
      try{await new Promise<void>((ok,bad)=>{const tx=db.transaction('drafts','readwrite'),store=tx.objectStore('drafts'),r=store.getAll();r.onsuccess=()=>{const row=r.result[0];row.request.transportVersion=1;delete row.request.originalScreenshot;delete row.originalOutput;store.put(row);};tx.oncomplete=()=>ok();tx.onerror=()=>bad(tx.error);});}finally{db.close();}
    });
    let editor = await openEditor(popup);
    await expect.poll(async()=>(await saved(worker))!.request.transportVersion).toBe(2);
    const migrated=(await saved(worker))!;
    if(migrated.request.transportVersion!==2)throw Error('Legacy upgrade failed');
    originalOutputId=migrated.request.originalScreenshot.assetId;
    expect(migrated.originalDigest).toBe(first.digest);

    await expect(editor.locator('.reporter').getByText('Synthetic person', { exact: true })).toBeVisible();
    await expect(editor.getByLabel('Assignee', { exact: true })).toBeVisible();
    await expect(editor.getByLabel('Deadline', { exact: true })).toBeVisible();
    await expect(editor.getByRole('button', { name: 'Add attachments', exact: true })).toBeVisible();
    expect(catalogRequests).toBe(0);
    const document=async()=> (await saved(worker))!.annotations!;
    await test.step('lost pointer capture cancels an unfinished mark without persisting it', async () => {
      await editor.bringToFront();
      const surface=editor.getByRole('img',{name:'Screenshot annotation canvas'});
      await expect(editor.getByRole('button',{name:'Rectangle',exact:true})).toBeEnabled();
      await editor.getByRole('button',{name:'Rectangle',exact:true}).click();
      const before=(await document()).index;
      const beforeDigest=(await saved(worker))!.digest;
      await surface.evaluate(c=>{
        const canvas=c as HTMLCanvasElement & {cancelTestPointer?:number;cancelTestLost?:boolean};
        canvas.addEventListener('gotpointercapture',event=>{canvas.cancelTestPointer=(event as PointerEvent).pointerId;},{once:true});
        canvas.addEventListener('lostpointercapture',()=>{canvas.cancelTestLost=true;},{once:true});
      });
      const bounds=await surface.boundingBox();if(!bounds)throw Error('Missing annotation surface');
      await editor.mouse.move(bounds.x+bounds.width*.2,bounds.y+bounds.height*.2);await editor.mouse.down();
      await editor.mouse.move(bounds.x+bounds.width*.3,bounds.y+bounds.height*.3);
      await surface.evaluate(c=>{const canvas=c as HTMLCanvasElement & {cancelTestPointer?:number};if(canvas.cancelTestPointer===undefined)throw Error('Pointer capture did not start');canvas.releasePointerCapture(canvas.cancelTestPointer);});
      await editor.mouse.move(bounds.x+bounds.width*.4,bounds.y+bounds.height*.4);
      await expect.poll(()=>surface.evaluate(c=>(c as HTMLCanvasElement & {cancelTestLost?:boolean}).cancelTestLost)).toBe(true);
      await editor.mouse.up();
      expect((await document()).index).toBe(before);
      expect((await saved(worker))!.digest).toBe(beforeDigest);
      await surface.evaluate(c=>{const canvas=c as HTMLCanvasElement & {cancelTestPointer?:number;cancelTestLost?:boolean};delete canvas.cancelTestPointer;delete canvas.cancelTestLost;});
    });
    const crop=await exerciseAnnotations(editor,document,async()=>{expect((await saved(worker))!.originalDigest).toBe(first.digest);});
    const expectedImage=(await saved(worker))!;
    expect(expectedImage.digest).not.toBe(first.digest);
    expect(expectedImage.sourceDigest).toBe(first.digest);
    expect(expectedImage.originalDigest).not.toBe(first.digest);
    expect(expectedImage.request.transportVersion).toBe(2);
    if(expectedImage.request.transportVersion!==2)throw Error('Expected paired output');
    expect(expectedImage.request.originalScreenshot.privacyRedacted).toBe(true);
    const encoded=await editor.getByRole('img',{name:'Screenshot annotation canvas'}).evaluate(c=>(c as HTMLCanvasElement).toDataURL('image/png').split(',')[1]!);
    const displayed=PNG.sync.read(Buffer.from(encoded,'base64'));
    expect(displayed.width).toBe(crop.width);expect(displayed.height).toBe(crop.height);
    await writeFile(test.info().outputPath('annotated.png'),Buffer.from(encoded,'base64'));
    await editor.screenshot({path:test.info().outputPath('annotated-editor.png'),caret:'hide'});
    await editor.reload();
    await expect(editor.getByRole('button',{name:'Undo',exact:true})).toBeEnabled();
    expect((await document()).index).toBe(10);
    await editor.getByRole('button',{name:'Undo',exact:true}).click();await expect.poll(async()=>(await document()).index).toBe(9);
    await editor.getByRole('button',{name:'Redo',exact:true}).click();await expect.poll(async()=>(await document()).index).toBe(10);
    const fields = { title: '[TEST] Packing cube image overlaps title', description: 'Edited in the actual saved screenshot editor.', priority: 'High', deadline:'2026-12-31',assigneeId:'77777777-7777-4777-8777-777777777777' };
    await editor.getByLabel('Title', { exact: true }).fill(fields.title);
    await editor.getByLabel('Description', { exact: true }).fill(fields.description);
    await editor.getByLabel('Priority', { exact: true }).selectOption(fields.priority);
    await editor.getByLabel('Deadline',{exact:true}).fill(fields.deadline);
    await editor.getByLabel('Assignee',{exact:true}).selectOption(fields.assigneeId);
    await expect.poll(async()=>(await saved(worker))?.editor?.fields).toEqual(fields);
    await editor.getByLabel('Deadline',{exact:true}).fill('');
    await editor.getByLabel('Assignee',{exact:true}).selectOption('');
    await expect.poll(async()=>(await saved(worker))?.editor?.fields).toEqual({title:fields.title,description:fields.description,priority:fields.priority});
    await editor.getByLabel('Deadline',{exact:true}).fill(fields.deadline);
    await editor.getByLabel('Assignee',{exact:true}).selectOption(fields.assigneeId);
    await expect.poll(async () => (await saved(worker))?.editor?.fields).toEqual(fields);
    const otherEditor = await context.newPage();
    failFieldOptions=true;
    await otherEditor.goto(editor.url());
    await expect(otherEditor.getByRole('button',{name:'Retry loading fields',exact:true})).toBeVisible();
    await expect(otherEditor.getByRole('button',{name:'Create card',exact:true})).toBeDisabled();
    expect((await saved(worker))?.editor?.fields).toEqual(fields);
    const beforeFieldRetry = await saved(worker);
    fields.title += ' Edited while fields unavailable.';
    await otherEditor.getByLabel('Title',{exact:true}).fill(fields.title);
    await expect.poll(async()=>(await saved(worker))?.editor?.fields).toEqual(fields);
    await expect(otherEditor.getByRole('button',{name:'Create card',exact:true})).toBeDisabled();
    await otherEditor.screenshot({path:test.info().outputPath('field-outage-edits.png'),caret:'hide'});
    await otherEditor.getByRole('button',{name:'Close editor',exact:true}).click();
    await expect(otherEditor.getByRole('heading',{name:'Screenshot saved',exact:true})).toBeVisible();
    await otherEditor.getByRole('button',{name:'Reopen editor',exact:true}).click();
    await expect(otherEditor.getByLabel('Title',{exact:true})).toHaveValue(fields.title);
    failFieldOptions=false;await otherEditor.getByRole('button',{name:'Retry loading fields',exact:true}).click();
    await expect(otherEditor.getByLabel('Assignee',{exact:true})).toHaveValue(fields.assigneeId);
    await expect(otherEditor.getByRole('button',{name:'Create card',exact:true})).toBeEnabled();
    await expect(otherEditor.getByLabel('Title',{exact:true})).toHaveValue(fields.title);
    const afterFieldRetry = await saved(worker);
    expect(afterFieldRetry?.request.chirpId).toBe(beforeFieldRetry?.request.chirpId);
    expect(afterFieldRetry?.digest).toBe(beforeFieldRetry?.digest);
    expect(afterFieldRetry?.originalDigest).toBe(beforeFieldRetry?.originalDigest);
    expect(afterFieldRetry?.editor?.fields).toEqual(fields);
    await otherEditor.screenshot({path:test.info().outputPath('field-retry-restored.png'),caret:'hide'});
    omitAssignee=true;await otherEditor.reload();
    await expect(otherEditor.getByLabel('Assignee',{exact:true})).toHaveValue(fields.assigneeId);
    await expect(otherEditor.getByRole('button',{name:'Create card',exact:true})).toBeDisabled();
    expect((await saved(worker))?.editor?.fields).toEqual(fields);
    omitAssignee=false;await otherEditor.reload();
    await expect(otherEditor.getByRole('button',{name:'Create card',exact:true})).toBeEnabled();
    await expect(otherEditor.getByLabel('Title', { exact: true })).toHaveValue(fields.title);
    await expect(otherEditor.getByLabel('Deadline',{exact:true})).toHaveValue(fields.deadline);
    await expect(otherEditor.getByLabel('Assignee',{exact:true})).toHaveValue(fields.assigneeId);
    // The other editor saved the outage edit; bring this window to that revision before
    // deliberately making the second window stale in the existing conflict check below.
    await editor.reload();
    await expect(editor.getByLabel('Title',{exact:true})).toHaveValue(fields.title);
    fields.description += ' Saved with a second editor open.';
    await editor.getByLabel('Description', { exact: true }).fill(fields.description);
    await expect.poll(async () => (await saved(worker))?.editor?.fields).toEqual(fields);
    await otherEditor.getByLabel('Title', { exact: true }).fill('Stale local edits must not replace the saved report');
    await expect(otherEditor.getByRole('alert')).toContainText('newer version');
    expect((await saved(worker))?.editor?.fields.title).toBe(fields.title);
    const reloadSource=await otherEditor.evaluate(()=>{
      const records=(globalThis as any).__nativeBlobDiagnostics.records;
      return {label:records.find((entry:any)=>entry.event==='create'&&entry.kind==='Blob'&&entry.type==='image/png')?.label,index:records.length};
    });
    expect(reloadSource.label).toBeGreaterThan(0);
    await otherEditor.getByRole('button', { name: 'Discard local edits and reload saved draft', exact: true }).click();
    await expect(otherEditor.getByLabel('Title', { exact: true })).toHaveValue(fields.title);
    await expect(otherEditor.getByLabel('Description', { exact: true })).toHaveValue(fields.description);
    await expect.poll(()=>otherEditor.evaluate(marker=>(globalThis as any).__nativeBlobDiagnostics.records.slice(marker.index).some((entry:any)=>entry.event==='create'&&entry.kind==='Blob'&&entry.type==='image/png'&&entry.label!==marker.label),reloadSource)).toBe(true);
    expect(await otherEditor.evaluate(marker=>(globalThis as any).__nativeBlobDiagnostics.records.slice(marker.index).filter((entry:any)=>entry.event==='image-assign'&&entry.label===marker.label).length,reloadSource)).toBe(0);

    await otherEditor.close();

    expect(catalogRequests).toBe(0);
    await editor.getByRole('button',{name:'Change',exact:true}).click();
    await expect(editor.getByLabel('Database',{exact:true}).locator(`option[value="${brokenInfo.id}"]`)).toBeDisabled();
    await editor.getByLabel('Database',{exact:true}).selectOption(alternativeInfo.id);
    await expect(editor.getByLabel('Project',{exact:true})).toHaveValue('Client A');
    await expect(editor.getByRole('button',{name:'Create card',exact:true})).toBeEnabled();
    await editor.getByLabel('Project',{exact:true}).selectOption('Client B');
    await expect.poll(async()=>(await saved(worker))?.request.destination).toEqual({dataSourceId:alternativeInfo.id,project:'Client B'});
    await expect(editor.getByRole('button',{name:'Create card',exact:true})).toBeEnabled();
    expect((await saved(worker))?.editor?.fields).toEqual(fields);
    expect((await saved(worker))?.digest).toBe(expectedImage.digest);
    alternativeInfo.editable=['priority'];await editor.reload();
    await expect(editor.getByRole('button',{name:'Clear unsupported fields',exact:true})).toBeVisible();
    await expect(editor.getByLabel('Deadline',{exact:true})).toHaveCount(0);
    await expect(editor.getByRole('button',{name:'Create card',exact:true})).toBeDisabled();
    expect((await saved(worker))?.editor?.fields).toEqual(fields);
    await editor.getByRole('button',{name:'Clear unsupported fields',exact:true}).click();
    await expect.poll(async()=>(await saved(worker))?.editor?.fields).toEqual({title:fields.title,description:fields.description,priority:fields.priority});
    alternativeInfo.editable=['priority','deadline','assignee'];await editor.reload();
    await editor.getByLabel('Deadline',{exact:true}).fill(fields.deadline);
    await editor.getByLabel('Assignee',{exact:true}).selectOption(fields.assigneeId);
    await expect.poll(async()=>(await saved(worker))?.editor?.fields).toEqual(fields);
    failCatalog=true;await editor.reload();
    await editor.getByRole('button',{name:'Change',exact:true}).click();
    await expect(editor.getByRole('button',{name:'Retry loading databases',exact:true})).toBeVisible();
    await expect(editor.getByLabel('Project',{exact:true})).toHaveValue('Client B');
    await expect(editor.getByLabel('Deadline',{exact:true})).toHaveValue(fields.deadline);
    await expect(editor.getByLabel('Assignee',{exact:true})).toHaveValue(fields.assigneeId);
    failCatalog=false;await editor.getByRole('button',{name:'Retry loading databases',exact:true}).click();
    await expect(editor.getByRole('button',{name:'Retry loading databases',exact:true})).toHaveCount(0);
    await expect(editor.getByRole('button',{name:'Create card',exact:true})).toBeEnabled();
    await editor.screenshot({path:test.info().outputPath('saved-destination-selected.png'),caret:'hide'});
    await editor.getByLabel('Choose attachments',{exact:true}).setInputFiles({name:'remove-me.txt',mimeType:'text/plain',buffer:Buffer.from('Remove this owned fixture')});
    await expect.poll(async()=>(await saved(worker))?.attachments?.length).toBe(1);
    await editor.getByRole('button',{name:'Remove remove-me.txt',exact:true}).click();
    await expect.poll(async()=>(await saved(worker))?.attachments?.length).toBe(0);
    await editor.getByLabel('Choose attachments',{exact:true}).setInputFiles({name:'evidence.png',mimeType:'image/png',buffer:Buffer.from(first.sourcePng!,'base64')});
    await editor.getByLabel('Description',{exact:true}).evaluate(element=>{const transfer=new DataTransfer();transfer.items.add(new File(['Owned pasted note'], 'pasted-note.txt',{type:'text/plain'}));element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:transfer,bubbles:true,cancelable:true}));});
    await editor.locator('form').evaluate(element=>{const transfer=new DataTransfer();transfer.items.add(new File(['%PDF-1.4\nOwned dropped fixture'], 'dropped.pdf',{type:'application/pdf'}));element.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer,bubbles:true,cancelable:true}));});
    await expect.poll(async()=>(await saved(worker))?.attachments?.length).toBe(3);
    await editor.reload();
    await expect(editor.getByRole('button',{name:'Remove evidence.png',exact:true})).toBeVisible();
    await expect(editor.getByRole('button',{name:'Remove pasted-note.txt',exact:true})).toBeVisible();
    await expect(editor.getByRole('button',{name:'Remove dropped.pdf',exact:true})).toBeVisible();
    await expect(editor.getByRole('button',{name:'Create card',exact:true})).toBeEnabled();
    await expect(editor.locator('.attachment-image[alt="evidence.png"]')).toHaveAttribute('data-preview-ready','true');
    await editor.screenshot({path:test.info().outputPath('saved-attachments.png'),caret:'hide'});
    await editor.getByRole('button', { name: 'Close editor', exact: true }).click();
    await expect(editor.getByRole('heading', { name: 'Screenshot saved' })).toBeVisible();
    await editor.getByRole('button', { name: 'Reopen editor', exact: true }).click();
    await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(fields.title);
    // File preview swaps its original blob URL for a sampled thumbnail. Decode only the final
    // current source; a real corrupt image must still fail the decode assertion below.
    await expect(editor.locator('.attachment-image[alt="evidence.png"]')).toHaveAttribute('data-preview-ready','true');
    await editor.locator('img').evaluateAll(async (images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode())));
    await editor.screenshot({ path: test.info().outputPath('saved-editor-before-send.png'), caret: 'hide' });
    let identityBoundaryRequests=0;
    const countIdentityBoundaryRequest=(request:import('@playwright/test').Request)=>{
      if(request.url().startsWith(api+'/')||request.url().startsWith('https://api.notion.com/'))identityBoundaryRequests++;
    };
    context.on('request',countIdentityBoundaryRequest);
    for(const mode of ['person','workspace','disconnected'] as const){
      const beforeIdentityChange=await saved(worker,true);
      await worker.evaluate(async({identity,mode})=>{
        const storage=(globalThis as any).chrome.storage.local;
        if(mode==='disconnected')await storage.remove('chirp:connection');
        else await storage.set({'chirp:connection':{credential:'a'.repeat(43),session:{...identity,
          ...(mode==='person'?{notionUserId:'66666666-6666-4666-8666-666666666666'}:{workspaceId:'66666666-6666-4666-8666-666666666666'})}}});
      },{identity,mode});
      const requestsBeforeRefusal=identityBoundaryRequests;
      await editor.locator('form').evaluate(form=>(form as HTMLFormElement).requestSubmit());
      await expect(editor.getByRole('alert').filter({hasText:'Reconnect with the person and workspace that captured this draft.'})).toBeVisible();
      expect(await saved(worker,true)).toEqual(beforeIdentityChange);
      expect(identityBoundaryRequests).toBe(requestsBeforeRefusal);
      expect(uploadCount).toBe(0);expect(outgoingBodies).toHaveLength(0);
      await editor.screenshot({path:test.info().outputPath('open-editor-'+mode+'-refused.png'),caret:'hide'});
      await worker.evaluate(async identity=>{await (globalThis as any).chrome.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:identity}});},identity);
      await editor.reload();
      await expect(editor.getByRole('button',{name:'Create card',exact:true})).toBeEnabled();
      await expect(editor.getByLabel('Title',{exact:true})).toHaveValue(fields.title);
      expect(await saved(worker,true)).toEqual(beforeIdentityChange);
    }
    context.off('request',countIdentityBoundaryRequest);
    await editor.locator('form').evaluate(form=>{
      const root=form.getRootNode() as Document|ShadowRoot,original=URL.revokeObjectURL;
      (globalThis as any).__previewReleases=[];
      (globalThis as any).__restorePreviewRelease=()=>{URL.revokeObjectURL=original;};
      URL.revokeObjectURL=value=>{(globalThis as any).__previewReleases.push({referenced:Array.from(root.querySelectorAll('img.attachment-image')).some(image=>image.getAttribute('src')===value)});original(value);};
    });
    const filesBeforeRefresh=(await saved(worker))!.attachments;
    await editor.locator('form').evaluate((form) => { (form as HTMLFormElement).requestSubmit(); (form as HTMLFormElement).requestSubmit(); });
    await expect.poll(async()=>(await saved(worker))?.state).toBe('failed');
    expect(outgoingBodies).toHaveLength(0);expect(uploadCount).toBe(2);
    await expect.poll(()=>editor.evaluate(()=>(globalThis as any).__previewReleases.length)).toBeGreaterThan(0);
    await expect(editor.locator('.attachment-image[alt="evidence.png"]')).toHaveAttribute('data-preview-ready','true');
    expect(await editor.evaluate(()=>(globalThis as any).__previewReleases.every((entry:{referenced:boolean})=>!entry.referenced))).toBe(true);
    expect((await saved(worker))!.attachments).toEqual(filesBeforeRefresh);
    await editor.evaluate(()=>(globalThis as any).__restorePreviewRelease());
    expect((await saved(worker))!.originalDigest).toBe(expectedImage.originalDigest);
    await editor.getByRole('button',{name:'Retry',exact:true}).click();
    await expect.poll(() => outgoingBodies.length).toBe(1);
    await editor.getByRole('button', { name: 'Close editor', exact: true }).click();
    await editor.getByRole('button', { name: 'Reopen editor', exact: true }).click();
    await expect(editor.getByLabel('Title', { exact: true })).toHaveJSProperty('readOnly', true);
    await expect(editor.getByRole('button', { name: 'Creating card…', exact: true })).toBeDisabled();
    await editor.locator('form').evaluate((form) => (form as HTMLFormElement).requestSubmit());
    expect(outgoingBodies).toHaveLength(1);
    releaseCreate();

    await expect.poll(async () => (await saved(worker))?.state).toBe('failed');
    await expect(editor.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
    await expect(editor.getByLabel('Title', { exact: true })).toHaveJSProperty('readOnly', true);
    await expect(editor.getByLabel('Priority', { exact: true })).toBeDisabled();
    expect(outgoingBodies).toHaveLength(1);
    expect(uploadCount).toBe(4);
    await expect(editor.getByRole('button',{name:'Remove evidence.png',exact:true})).toBeDisabled();
    expect((await saved(worker))?.digest).toBe(expectedImage.digest);
    expect((await saved(worker))?.request).toMatchObject({...fields,destinationVersion:1,destination:{dataSourceId:alternativeInfo.id,project:'Client B'}});
    await expect(editor.getByRole('button',{name:'Change',exact:true})).toBeDisabled();
    await editor.screenshot({ path: test.info().outputPath('saved-editor-uncertain-retry.png'), caret: 'hide' });
    await editor.close();
    if (!popup.isClosed()) await popup.close();
    const closed = new Promise<void>((resolve) =>
      worker.once('close', () => resolve()),
    );
    await worker.evaluate('chrome.runtime.reload()').catch((error) => {
      if (!/closed|destroyed/i.test(String(error))) throw error;
    });
    await closed;
    popup = await openAction();
    worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    const restored = (await saved(worker))!;
    expect(restored.digest).toBe(expectedImage.digest);
    expect(restored.request.chirpId).toBe(originalId);
    editor = await openEditor(popup);
    await expect(editor.getByLabel('Title', { exact: true })).toHaveValue(fields.title);
    await expect(editor.getByLabel('Priority', { exact: true })).toHaveValue(fields.priority);
    await expect(editor.getByLabel('Title', { exact: true })).toHaveJSProperty('readOnly', true);
    await editor.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect.poll(async () => (await saved(worker))?.state).toBe('sent');
    uploaded=uploadedById.get(first.request.screenshot.assetId)!.at(-1)!;
    expect(uploaded).toBeDefined();
    expect(createHash('sha256').update(uploaded!).digest('base64url')).toBe(
      expectedImage.digest,
    );
    expect(uploaded!.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(uploaded!.readUInt32BE(16)).toBe(
      crop.width,
    );
    expect(uploaded!.readUInt32BE(20)).toBe(
      crop.height,
    );
    expect(JSON.stringify(outgoingReport)).not.toMatch(
      /synthetic-private-marker|synthetic-secret-marker/,
    );
    await expect(
      editor.getByRole('link', { name: 'Open in Notion' }),
    ).toHaveAttribute('href', 'https://app.notion.com/chirp-local-proof');
    expect(outgoingBodies).toHaveLength(2);
    expect(outgoingBodies[0]).toEqual(outgoingBodies[1]);
    expect(outgoingSerialized[0]).toBe(outgoingSerialized[1]);
    expect(extraUploads.size).toBe(3);for(const uploadedFile of extraUploads.values()){expect(uploadedFile.complete).toBe(true);expect(uploadedFile.parts.size).toBe(1);const bytes=uploadedFile.parts.get(1)!;if(uploadedFile.descriptor.name==='evidence.png')expect(bytes.equals(Buffer.from(first.sourcePng!,'base64'))).toBe(true);if(uploadedFile.descriptor.name==='pasted-note.txt')expect(bytes.toString()).toBe('Owned pasted note');}
    expect((await saved(worker))?.request.attachments).toHaveLength(3);
    await expect(editor.getByRole('heading', { name: 'Card created' })).toBeVisible();
    await editor.screenshot({ path: test.info().outputPath('saved-editor-sent.png'), caret: 'hide' });
    const received=PNG.sync.read(uploaded!);
    expect(createHash('sha256').update(received.data).digest('hex')).toBe(createHash('sha256').update(displayed.data).digest('hex'));
    expect((await saved(worker))!.sourceDigest).toBe(first.digest);
    const protectedBytes=uploadedById.get(originalOutputId)!.at(-1)!;
    const protectedOriginal=PNG.sync.read(protectedBytes);
    expect(protectedOriginal.width).toBe(sourceImage.width);expect(protectedOriginal.height).toBe(sourceImage.height);
    expect(createHash('sha256').update(protectedBytes).digest('base64url')).toBe(expectedImage.originalDigest);
    const model=(await saved(worker))!.annotations!;
    const mask=model.history[model.index]!.shapes.find(s=>s.type==='pixelate')!;
    const x0=Math.floor(Math.min(...mask.points.map(p=>p.x))),x1=Math.ceil(Math.max(...mask.points.map(p=>p.x)));
    const y0=Math.floor(Math.min(...mask.points.map(p=>p.y))),y1=Math.ceil(Math.max(...mask.points.map(p=>p.y)));
    let changedInside=0,changedOutside=0,changedMaskedOutsideCrop=0;
    for(let y=0;y<sourceImage.height;y++)for(let x=0;x<sourceImage.width;x++){const i=(y*sourceImage.width+x)*4;if(!sourceImage.data.subarray(i,i+4).equals(protectedOriginal.data.subarray(i,i+4))){if(x>=x0&&x<x1&&y>=y0&&y<y1){changedInside++;if(x<crop.x||x>=crop.x+crop.width||y<crop.y||y>=crop.y+crop.height)changedMaskedOutsideCrop++;}else changedOutside++;}}
    expect(changedInside).toBeGreaterThan(100);expect(changedOutside).toBe(0);expect(changedMaskedOutsideCrop).toBeGreaterThan(0);
    expect(uploadCount).toBe(6);
    for(const rows of uploadedById.values()){expect(rows).toHaveLength(3);expect(rows.every(b=>b.equals(rows[0]!))).toBe(true);expect(createHash('sha256').update(rows[0]!).digest('base64url')).not.toBe(first.digest);}
    await writeFile(test.info().outputPath('protected-original.png'),protectedBytes);
    await writeFile(test.info().outputPath('captured-original.png'),Buffer.from(first.sourcePng!,'base64'));
    expect(errors).toEqual([]);
    const finalDraft = (await saved(worker))!;
    await writeFile(test.info().outputPath('integration-evidence.json'), JSON.stringify({
      scope: 'Actual Chromium capture, IndexedDB, editor, background bridge and reload; synthetic session and staging HTTP responses. No new live Notion card.',
      viewport: editor.viewportSize(), capturedImageBytes: first.bytes, capturedImageDigest: first.digest,
      chirpId: originalId,attachments:finalDraft.request.attachments, fields: finalDraft.editor?.fields, revision: finalDraft.editor?.revision,
      requestFrozen: finalDraft.requestFrozen, state: finalDraft.state,
      uploadRequests: uploadCount, createRequests: outgoingBodies.length,
      identicalRequestBodies: outgoingSerialized[0] === outgoingSerialized[1],
      requestBodySha256: createHash('sha256').update(outgoingSerialized[0]!).digest('hex'),
      annotations:finalDraft.annotations, sourceDigest:finalDraft.sourceDigest, outputDimensions:crop, flattenedPixelsMatchUpload:true,
      originalOutputDigest:finalDraft.originalDigest,originalOutputDimensions:{width:protectedOriginal.width,height:protectedOriginal.height},originalOutsideRedactionsUnchanged:true,originalRedactionsOutsideCropPreserved:true,rawOriginalForwarded:false,
      finalImageDigest: finalDraft.digest, sourceUrl: first.request.page.url, consolePageErrors: errors,
    }, null, 2) + '\n');
  } finally {
    releaseCreate();
    await diagnostics?.finish();
    await context?.close();
    diagnostics?.mark('browser-closed');await diagnostics?.save();
    if (listening) {
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    await rm(profile, { recursive: true, force: true });
    if (oldAttachOther === undefined)
      delete process.env.PW_CHROMIUM_ATTACH_TO_OTHER;
    else process.env.PW_CHROMIUM_ATTACH_TO_OTHER = oldAttachOther;
  }
});
