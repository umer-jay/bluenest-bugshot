import { beforeEach, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { encryptTokens } from '../src/auth-crypto';
import { sha256 } from '@chirp/shared/auth';
import { notion, createNotionClient } from '../src/notion';
import { authenticate } from '../src/session';
import { report as base } from '../../../packages/shared/src/test-fixture';
import {
  bindings,
  credential,
  seedSession,
  databaseHooks,
  request,
  connectionId,
  generation,
  personId,
  workspaceId,
} from './helpers';

databaseHooks();
const png = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII=',
  ),
  (c) => c.charCodeAt(0),
);
const report = {
  ...base,
  page: {
    url: 'http://127.0.0.1:4173/fixture.html',
    title: 'Chirp proof fixture',
  },
  screenshot: { ...base.screenshot, bytes: png.length },
  capture: {
    capturedAt: '2026-12-08T10:00:00Z',
    timezone: 'UTC',
    browser: 'Chrome 159',
    os: 'Test OS',
    width: 1,
    height: 1,
    pixelRatio: 1,
    locale: 'en-GB',
  },
};
const env = {
  ...bindings,
  SCREENSHOT_SEND_ENABLED: 'phase0-proof',
  PROOF_DATA_SOURCE_ID: base.destination.dataSourceId,
  PROOF_WORKSPACE_ID: workspaceId,
  PROOF_PROJECT: 'Test',
};
const properties = Object.fromEntries(
  Object.entries({
    Name: 'title',
    Project: 'select',
    Priority: 'select',
    Deadline: 'date',
    Assignee: 'people',
    Status: 'select',
    'Reported by': 'people',
    'Page URL': 'url',
    Environment: 'rich_text',
    'Console errors': 'number',
    'Failed requests': 'number',
    'Chirp ID': 'rich_text',
  }).map(([name, type]) => [
    name,
    {
      type,
      ...(type === 'select'
        ? {
            select: {
              options: (name === 'Project'
                ? ['Test']
                : name === 'Priority'
                  ? ['Low', 'Medium', 'High', 'Critical']
                  : ['Triage', 'To do', 'In progress', 'In review', 'Done']
              ).map((name) => ({ name })),
            },
          }
        : {}),
    },
  ]),
);
const receipt = () => ({
  id: '99999999-9999-4999-8999-999999999999',
  url: 'https://app.notion.com/proof',
  parent: {
    type: 'data_source_id',
    data_source_id: base.destination.dataSourceId,
  },
  properties: {
    'Reported by': { people: [{ id: personId }] },
    'Chirp ID': { rich_text: [{ plain_text: report.chirpId }] },
  },
});
const send = (value: unknown = report) =>
  worker.fetch(request('/v1/chirps', 'POST', value, credential), env);
const upload = (data: Uint8Array<ArrayBuffer> = png, assetId=report.screenshot.assetId) =>
  worker.fetch(
    new Request(`https://local.test/v1/assets/${assetId}`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer ' + credential,
        Origin: bindings.EXTENSION_ORIGIN,
        'Content-Type': 'image/png',
        'X-Chirp-ID': report.chirpId,
      },
      body: data,
    }),
    env,
  );
interface PageBody {
  properties: Record<string, unknown>;
  children: unknown[];
}
function provider() {
  let receiptDestinationId=base.destination.dataSourceId;
  const pageReceipt=()=>({...receipt(),parent:{type:'data_source_id',data_source_id:receiptDestinationId}});
  const sources=new Map<string,unknown>([[base.destination.dataSourceId,{id:base.destination.dataSourceId,title:[{plain_text:'Staging Bugs'}],properties}]]);
  const searches=new Map<string,unknown>();
  let creates = 0;
  let files = 0;
  let mode: 'normal' | 'save503' | 'empty503' | 'file503' | 'send503' | 'badExpiry' = 'normal';
  let pages: unknown[] = [];
  let directory=new Map<string,unknown>([['',{results:[{id:personId,type:'person',name:'Test person',person:{email:'synthetic-email-marker'}}],has_more:false,next_cursor:null}]]);
  const bodies: PageBody[] = [];
  const uploads = new Map<string, Uint8Array>();
  const uploadsById = new Map<string, Uint8Array>();
  const spy = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (url, init) => {
      // Simulate upstream processing time freeing the reserved queue slot; a separate test below
      // exercises a real persisted Retry-After block without this shortcut.
      await bindings.AUTH_DB.prepare('UPDATE notion_queue SET next_at=0').run();
      expect(new Headers(init?.headers).get('Authorization')).toBe(
        'Bearer synthetic-access',
      );
      const parsedUrl=new URL(String(url));const path = parsedUrl.pathname;
      if(path==='/v1/users')return Response.json(directory.get(parsedUrl.searchParams.get('start_cursor')??'')??{results:[],has_more:false,next_cursor:null});
      if(path==='/v1/search')return Response.json(searches.get(JSON.parse(String(init?.body)).start_cursor??'')??{results:[...sources.values()],has_more:false,next_cursor:null});
      if(path.startsWith('/v1/data_sources/')&&!path.endsWith('/query'))return sources.has(path.split('/')[3]!)?Response.json(sources.get(path.split('/')[3]!)):new Response('inaccessible',{status:404});
      if (path === `/v1/users/${personId}`)
        return Response.json({ id: personId, type: 'person' });
      if (path.endsWith('/query'))
        return Response.json({ results: pages, has_more: false });
      if (path === '/v1/file_uploads') {
        files++;
        if (mode === 'file503')
          return new Response('private-file-error', { status: 503 });
        return Response.json({ id: crypto.randomUUID(), expiry_time: mode === 'badExpiry' ? 'invalid' : new Date(Date.now() + 3600_000).toISOString() });
      }
      if (path.endsWith('/send')) {
        if (mode === 'send503') return new Response('private-binary-error', { status: 503 });
        const file = (init!.body as FormData).get('file') as File;
        const bytes=new Uint8Array(await file.arrayBuffer());
        uploads.set(file.name,bytes);uploadsById.set(path.split('/')[3]!,bytes);
        return Response.json({ id: path.split('/')[3], status: 'uploaded' });
      }
      if (path === '/v1/pages') {
        creates++;
        bodies.push(JSON.parse(init!.body as string));
        if (mode === 'save503') {
          pages = [pageReceipt()];
          return new Response('private-create-error', { status: 503 });
        }
        if (mode === 'empty503')
          return new Response('private-create-error', { status: 503 });
        pages = [pageReceipt()];
        return Response.json(pageReceipt());
      }
      throw Error('Unexpected provider path: ' + path);
    });
  return {
    spy,
    uploads,
    uploadsById,
    bodies,
    get creates() {
      return creates;
    },
    get files() {
      return files;
    },
    setSource(id:string,value:unknown){sources.set(id,value);},
    setSearch(cursor:string,value:unknown){searches.set(cursor,value);},
    setReceiptDestination(id:string){receiptDestinationId=id;},
    setPeople(value:Map<string,unknown>){directory=value;},
    setMode(value: typeof mode) {
      mode = value;
    },
    setPages(value: unknown[]) {
      pages = value;
    },
  };
}
beforeEach(async () => {
  await seedSession();
  await bindings.AUTH_DB.prepare(
    'UPDATE connections SET token_pair=? WHERE id=?',
  )
    .bind(
      await encryptTokens(
        {
          access_token: 'synthetic-access',
          refresh_token: 'synthetic-refresh',
        },
        `${connectionId}:${generation}`,
        bindings,
      ),
      connectionId,
    )
    .run();
});
it('relays original PNG directly to Notion and reuses its upload ID without any R2 binding', async () => {
  const outgoing = provider();
  const first = await upload();
  expect(first.status).toBe(200);
  expect(await first.json()).toMatchObject({ ok: true, bytes: png.length, digest: await sha256(png) });
  expect(outgoing.uploads.get('screenshot.png')).toEqual(png);
  expect((await upload()).status).toBe(200);
  expect(outgoing.files).toBe(1);
  const changed = png.slice();
  changed[changed.length - 1] = changed[changed.length - 1]! ^ 1;
  expect((await upload(changed)).status).toBe(409);
  expect(outgoing.files).toBe(1);
  const asset = await bindings.AUTH_DB.prepare('SELECT * FROM screenshot_assets').first();
  expect(asset).toMatchObject({ connection_id: connectionId, digest: await sha256(png), bytes: png.length });
  expect(asset!.notion_upload_id).toMatch(/^[0-9a-f-]{36}$/);
  expect(env).not.toHaveProperty('MEDIA');
});
it('retains the immutable binding after an upload failure and retries the same bytes', async () => {
  const outgoing = provider();
  outgoing.setMode('file503');
  expect((await upload()).status).toBe(503);
  expect(outgoing.creates).toBe(0);
  const changed = png.slice();
  changed[changed.length - 1] = changed[changed.length - 1]! ^ 1;
  expect((await upload(changed)).status).toBe(409);
  outgoing.setMode('normal');
  expect((await upload()).status).toBe(200);
  expect(outgoing.uploads.get('screenshot.png')).toEqual(png);
  expect((await send()).status).toBe(200);
});
it('concurrent asset relays preserve one immutable ID and one card', async () => {
  const outgoing = provider();
  const responses = await Promise.all([upload(), upload()]);
  expect(responses.every(r => r.status === 200)).toBe(true);
  expect((await send()).status).toBe(200);
  expect(outgoing.creates).toBe(1);
  // Concurrent relays may leave an extra unattached Notion file, never an extra card.
  expect(outgoing.files).toBeLessThanOrEqual(3);
});
it('sends one complete proof card with server identity, original bytes and truthful context', async () => {
  const outgoing = provider();
  await upload();
  const response = await send({
    ...report,
    page: {
      ...report.page,
      url:
        report.page.url + '?email=synthetic-private-marker#token=secret-marker',
    },
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    ok: true,
    chirpId: report.chirpId,
    pageUrl: 'https://app.notion.com/proof',
  });
  expect(outgoing.creates).toBe(1);
  const body = outgoing.bodies[0]!;
  expect(body.properties['Reported by']).toEqual({
    people: [{ id: personId }],
  });
  expect(body.properties.Status).toEqual({ select: { name: 'Triage' } });
  expect(body.properties.Priority).toEqual({ select: { name: 'Medium' } });
  expect(body.properties.Project).toEqual({ select: { name: 'Test' } });
  expect(body.children).toHaveLength(11);
  expect(outgoing.uploads.get('screenshot.png')).toEqual(png);
  const context = JSON.parse(
    new TextDecoder().decode(outgoing.uploads.get('chirp-context.json')),
  );
  expect(context.chirp).toMatchObject({
    version: 2,
    reporter: { name: 'Test person', notionUserId: personId },
  });
  expect(context.events).toEqual([]);
  expect(context.captureAvailability.console).toBe(false);
  expect(
    JSON.stringify(
      [...outgoing.uploads.values()].map((v) => new TextDecoder().decode(v)),
    ) + JSON.stringify(body),
  ).not.toMatch(/synthetic-private-marker|secret-marker/);
});
it('a retry returns the same stored receipt without another page creation', async () => {
  const outgoing = provider();
  await upload();
  expect((await send()).status).toBe(200);
  expect((await send()).status).toBe(200);
  expect(outgoing.creates).toBe(1);
  expect(outgoing.files).toBe(2);
});
it('concurrent sends create one page even with separate request handlers', async () => {
  const outgoing = provider();
  await upload();
  const responses = await Promise.all([send(), send()]);
  expect(responses.some((r) => r.status === 200)).toBe(true);
  expect(outgoing.creates).toBe(1);
  expect((await send()).status).toBe(200);
});
it('ambiguous create success is reconciled by ID after a retry, with no second create', async () => {
  const outgoing = provider();
  outgoing.setMode('save503');
  await upload();
  const first = await send();
  expect(first.status).toBe(503);
  expect(await first.text()).not.toContain('private-create-error');
  expect((await send()).status).toBe(200);
  expect(outgoing.creates).toBe(1);
});
it('an unknown create outcome with no visible match stays uncertain instead of risking duplicates', async () => {
  const outgoing = provider();
  outgoing.setMode('empty503');
  await upload();
  expect((await send()).status).toBe(503);
  expect((await send()).status).toBe(503);
  expect((await send()).status).toBe(503);
  expect(outgoing.creates).toBe(1);
  expect(
    (await bindings.AUTH_DB.prepare('SELECT state FROM chirp_sends').first())
      ?.state,
  ).toBe('uncertain');
});
it('a failure before create releases its lease and safely retries', async () => {
  const outgoing = provider();
  await upload();
  outgoing.setMode('file503');
  expect((await send()).status).toBe(503);
  expect(outgoing.creates).toBe(0);
  expect(
    await bindings.AUTH_DB.prepare(
      'SELECT state,lease FROM chirp_sends',
    ).first(),
  ).toMatchObject({ state: 'prepared', lease: null });
  outgoing.setMode('normal');
  expect((await send()).status).toBe(200);
  expect(outgoing.creates).toBe(1);
});
it('lost receipt persistence reconciles the already-created page instead of posting again', async () => {
  const outgoing = provider();
  await upload();
  await bindings.AUTH_DB.exec(
    "CREATE TRIGGER fail_receipt BEFORE UPDATE ON chirp_sends WHEN NEW.state='done' BEGIN SELECT RAISE(ABORT,'private-receipt-error'); END;",
  );
  try {
    const response = await send();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('private-receipt-error');
  } finally {
    await bindings.AUTH_DB.exec('DROP TRIGGER fail_receipt;');
  }
  expect((await send()).status).toBe(200);
  expect(outgoing.creates).toBe(1);
});
it('refuses a changed report for the same ID, wrong destination and different workspace', async () => {
  const outgoing = provider();
  await upload();
  expect((await send()).status).toBe(200);
  expect((await send({ ...report, title: 'changed' })).status).toBe(409);
  outgoing.spy.mockClear();
  expect(
    (
      await send({
        ...report,
        destination: { ...report.destination, project: 'Wrong' },
      })
    ).status,
  ).toBe(403);
  expect(
    (
      await worker.fetch(
        request('/v1/proof/config', 'GET', undefined, credential),
        { ...env, PROOF_WORKSPACE_ID: '88888888-8888-4888-8888-888888888888' },
      )
    ).status,
  ).toBe(403);
  expect(outgoing.spy).not.toHaveBeenCalled();
});
it('refuses expired, missing, legacy or differently-owned screenshot references before creating', async () => {
  const outgoing = provider();
  expect((await send()).status).toBe(422);
  await upload();
  await bindings.AUTH_DB.prepare('UPDATE screenshot_assets SET expires_at=?')
    .bind(Date.now() - 1)
    .run();
  expect((await send()).status).toBe(422);
  await upload();
  await bindings.AUTH_DB.prepare(
    "INSERT INTO connections(id,workspace_id,notion_user_id,workspace_name,person_name,generation,status) VALUES('foreign-connection',?,'88888888-8888-4888-8888-888888888888','Test','Other',?,'active')",
  )
    .bind(workspaceId, generation)
    .run();
  await bindings.AUTH_DB.prepare(
    "UPDATE screenshot_assets SET connection_id='foreign-connection'",
  ).run();
  expect((await send()).status).toBe(422);
  expect((await upload()).status).toBe(409);
  await bindings.AUTH_DB.prepare('UPDATE screenshot_assets SET connection_id=?')
    .bind(connectionId)
    .run();
  await bindings.AUTH_DB.prepare("UPDATE screenshot_assets SET notion_upload_id='legacy-r2-key'").run();
  expect((await send()).status).toBe(422);
  expect(outgoing.creates).toBe(0);
});
it('rejects another reporter’s duplicate card and ambiguous duplicates', async () => {
  const outgoing = provider();
  const other = receipt();
  other.properties['Reported by'].people[0]!.id =
    '88888888-8888-4888-8888-888888888888';
  outgoing.setPages([other]);
  expect((await send()).status).toBe(409);
  outgoing.setPages([receipt(), receipt()]);
  expect((await send()).status).toBe(409);
  expect(outgoing.creates).toBe(0);
});
it('honors Retry-After by persisting a queue block before any further provider attempt', async () => {
  const outgoing = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response('rate limited', {
      status: 429,
      headers: { 'Retry-After': '60' },
    }),
  );
  const session = await authenticate(
    request('/v1/proof/config', 'GET', undefined, credential),
    bindings,
  );
  expect(session).not.toBeNull();
  await expect(
    notion(env, session!, `/data_sources/${base.destination.dataSourceId}`),
  ).rejects.toMatchObject({ status: 429 });
  const row = await bindings.AUTH_DB.prepare(
    'SELECT next_at FROM notion_queue',
  ).first<{ next_at: number }>();
  expect(row!.next_at).toBeGreaterThan(Date.now() + 59000);
  await expect(
    notion(env, session!, `/data_sources/${base.destination.dataSourceId}`),
  ).rejects.toMatchObject({ status: 429 });
  expect(outgoing).toHaveBeenCalledTimes(1);
});
it('rejects invalid PNG and missing schema without creating or sending files', async () => {
  const outgoing = provider();
  expect((await upload(new Uint8Array([1, 2, 3]))).status).toBe(400);
  const copy = { ...properties };
  delete copy['Reported by'];
  outgoing.spy.mockImplementation(async () =>
    Response.json({ id: base.destination.dataSourceId, properties: copy }),
  );
  expect((await send()).status).toBe(422);
  expect(outgoing.creates).toBe(0);
  expect(outgoing.files).toBe(0);
});

it('reuploads an expired Notion file from the original local bytes', async () => {
  const outgoing = provider();
  expect((await upload()).status).toBe(200);
  const before = await bindings.AUTH_DB.prepare('SELECT notion_upload_id FROM screenshot_assets').first();
  await bindings.AUTH_DB.prepare('UPDATE screenshot_assets SET expires_at=?').bind(Date.now() - 1).run();
  expect((await upload()).status).toBe(200);
  const after = await bindings.AUTH_DB.prepare('SELECT notion_upload_id FROM screenshot_assets').first();
  expect(after!.notion_upload_id).not.toBe(before!.notion_upload_id);
  expect(outgoing.uploads.get('screenshot.png')).toEqual(png);
  expect(outgoing.files).toBe(2);
  expect((await send()).status).toBe(200);
});

it('rejects oversized bodies before any Notion upload', async () => {
  const outgoing = provider();
  const bytes = new Uint8Array(5 * 1024 * 1024 + 1);
  bytes.set(png);
  expect((await upload(bytes)).status).toBe(413);
  expect(outgoing.spy).not.toHaveBeenCalled();
});
it('a failed binary forward never creates a card and retries from the same local bytes', async () => {
  const outgoing = provider();
  outgoing.setMode('send503');
  const failed = await upload();
  expect(failed.status).toBe(503);
  expect(await failed.text()).not.toContain('private-binary-error');
  expect(outgoing.creates).toBe(0);
  outgoing.setMode('normal');
  expect((await upload()).status).toBe(200);
  expect(outgoing.uploads.get('screenshot.png')).toEqual(png);
  expect((await send()).status).toBe(200);
  expect(outgoing.creates).toBe(1);
});
it('refuses malformed upstream expiry rather than retaining a usable-looking upload reference', async () => {
  const outgoing = provider();
  outgoing.setMode('badExpiry');
  expect((await upload()).status).toBe(503);
  const row = await bindings.AUTH_DB.prepare('SELECT expires_at,notion_upload_id FROM screenshot_assets').first();
  expect(row).toMatchObject({ expires_at: 0, notion_upload_id: '' });
  expect(outgoing.creates).toBe(0);
});
it('recovers from lost upload-reference persistence using the retained local draft', async () => {
  const outgoing = provider();
  await bindings.AUTH_DB.exec("CREATE TRIGGER fail_asset BEFORE UPDATE ON screenshot_assets BEGIN SELECT RAISE(ABORT,'private-store-error'); END;");
  try {
    const response = await upload();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain('private-store-error');
  } finally {
    await bindings.AUTH_DB.exec('DROP TRIGGER fail_asset;');
  }
  expect(outgoing.creates).toBe(0);
  expect((await upload()).status).toBe(200);
  expect((await send()).status).toBe(200);
  expect(outgoing.creates).toBe(1);
});

const originalAssetId='33333333-3333-4333-8333-333333333333';
const paired={...report,transportVersion:2 as const,originalScreenshot:{assetId:originalAssetId,contentType:'image/png' as const,bytes:png.length,privacyRedacted:true}};
it('negotiates two outputs only on the explicit capability query, preserving the legacy config shape',async()=>{
 const legacy=await worker.fetch(request('/v1/proof/config','GET',undefined,credential),env);
 expect(await legacy.json()).toEqual(report.destination);
 const modern=await worker.fetch(request('/v1/proof/outputs','GET',undefined,credential),env);
 expect(await modern.json()).toEqual({...report.destination,outputVersion:2});
});
it('attaches distinct annotated and protected original IDs and binds both roles into the immutable report',async()=>{
 const outgoing=provider();const original=png.slice();original[original.length-1]=original[original.length-1]!^1;
 expect((await upload()).status).toBe(200);
 expect((await upload(original,originalAssetId)).status).toBe(200);
 expect((await send(paired)).status).toBe(200);
 const blocks=outgoing.bodies[0]!.children as Array<{type:string;image?:{file_upload:{id:string}};file?:{file_upload:{id:string};name:string}}>;
 const image=blocks.find(b=>b.type==='image')!.image!.file_upload.id;
 const file=blocks.find(b=>b.type==='file'&&b.file?.name==='screenshot.png')!.file!.file_upload.id;
 expect(file).not.toBe(image);expect(outgoing.uploadsById.get(image)).toEqual(png);expect(outgoing.uploadsById.get(file)).toEqual(original);
 expect(JSON.stringify(blocks)).toContain('Privacy pixelation is applied in both images');
 const context=JSON.parse(new TextDecoder().decode(outgoing.uploads.get('chirp-context.json')));
 expect(context.media.originalPrivacyRedacted).toBe(true);
 expect((await send({...paired,originalScreenshot:{...paired.originalScreenshot,privacyRedacted:false}})).status).toBe(409);
 expect((await send(paired)).status).toBe(200);expect(outgoing.creates).toBe(1);
});
it('refuses missing, expired or foreign original references before page creation, then retries with both assets',async()=>{
 const outgoing=provider();await upload();
 expect((await send(paired)).status).toBe(422);expect(outgoing.creates).toBe(0);
 await upload(png,originalAssetId);
 await bindings.AUTH_DB.prepare('UPDATE screenshot_assets SET expires_at=? WHERE id=?').bind(Date.now()-1,originalAssetId).run();
 expect((await send(paired)).status).toBe(422);
 await upload(png,originalAssetId);
 await bindings.AUTH_DB.prepare('UPDATE screenshot_assets SET chirp_id=? WHERE id=?').bind('foreign-chirp-id-0001',originalAssetId).run();
 expect((await send(paired)).status).toBe(422);expect(outgoing.creates).toBe(0);
 await bindings.AUTH_DB.prepare('UPDATE screenshot_assets SET chirp_id=? WHERE id=?').bind(report.chirpId,originalAssetId).run();
 expect((await send(paired)).status).toBe(200);expect(outgoing.creates).toBe(1);
});
it('reconciles an ambiguous two-image create without a second page or changed attachment roles',async()=>{
 const outgoing=provider();await upload();await upload(png,originalAssetId);outgoing.setMode('save503');
 expect((await send(paired)).status).toBe(503);expect((await send(paired)).status).toBe(200);
 expect(outgoing.creates).toBe(1);expect(outgoing.files).toBe(3);
});

it.each([['single-image', report], ['two-image', paired]])('bounds token decryptions for %s without skipping provider checks', async (_name, payload) => {
  const outgoing = provider();
  const decrypt = vi.spyOn(crypto.subtle, 'decrypt');
  expect((await upload()).status).toBe(200);
  expect(decrypt).toHaveBeenCalledTimes(1);
  if (payload.transportVersion === 2) {
    expect((await upload(png, originalAssetId)).status).toBe(200);
    expect(decrypt).toHaveBeenCalledTimes(2);
  }
  decrypt.mockClear(); outgoing.spy.mockClear();
  const statements = vi.spyOn(env.AUTH_DB, 'prepare');
  expect((await send(payload)).status).toBe(200);
  const workerQueries = statements.mock.calls.filter(([sql]) => sql !== 'UPDATE notion_queue SET next_at=0');
  expect(workerQueries).toHaveLength(19);
  expect(outgoing.spy).toHaveBeenCalledTimes(6);
  expect(decrypt).toHaveBeenCalledTimes(1);
});

it.each([
  ['logout', 'UPDATE sessions SET revoked_at=1', 401],
  ['expiry', 'UPDATE sessions SET expires_at=1', 401],
  ['reconnect', "UPDATE connections SET generation='new-generation'", 401],
  ['disabled connection', "UPDATE connections SET status='reconnect'", 401],
  ['refresh in progress', "UPDATE connections SET refresh_lease='another-request'", 503],
] as const)('request-local token reuse stops after %s', async (_name, sql, status) => {
  const outgoing = provider();
  const session = await authenticate(request('/v1/proof/config', 'GET', undefined, credential), bindings);
  const client = createNotionClient(env, session!);
  await client(`/users/${personId}`);
  await bindings.AUTH_DB.prepare(sql).run();
  await expect(client(`/users/${personId}`)).rejects.toMatchObject({ status });
  expect(outgoing.spy).toHaveBeenCalledTimes(1);
});

it('reads a rotated encrypted pair within the same request and isolates fresh clients', async () => {
  const session = await authenticate(request('/v1/proof/config', 'GET', undefined, credential), bindings);
  const client = createNotionClient(env, session!);
  const outgoing = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    await bindings.AUTH_DB.prepare('UPDATE notion_queue SET next_at=0').run();
    return Response.json({ id: personId, type: 'person' });
  });
  const decrypt = vi.spyOn(crypto.subtle, 'decrypt');
  await client(`/users/${personId}`);
  await client(`/users/${personId}`);
  expect(decrypt).toHaveBeenCalledTimes(1);
  const rotated = await encryptTokens({ access_token: 'rotated-access', refresh_token: 'rotated-refresh' }, `${connectionId}:${generation}`, bindings);
  await bindings.AUTH_DB.prepare('UPDATE connections SET token_pair=?').bind(rotated).run();
  await client(`/users/${personId}`);
  expect(decrypt).toHaveBeenCalledTimes(2);
  expect(new Headers(outgoing.mock.calls[2]![1]!.headers).get('Authorization')).toBe('Bearer rotated-access');
  await createNotionClient(env, session!)(`/users/${personId}`);
  expect(decrypt).toHaveBeenCalledTimes(3);
});

it('does not use a cached plaintext token after the encryption key changes', async () => {
  const outgoing = provider();
  const session = await authenticate(request('/v1/proof/config', 'GET', undefined, credential), bindings);
  const config = { ...env };
  const client = createNotionClient(config, session!);
  await client(`/users/${personId}`);
  config.TOKEN_ENCRYPTION_KEY = 'invalid';
  await expect(client(`/users/${personId}`)).rejects.toMatchObject({ status: 401 });
  expect(outgoing.spy).toHaveBeenCalledTimes(1);
});

it('refreshes a rejected cached token once and uses the persisted rotated pair', async () => {
  const session = await authenticate(request('/v1/proof/config', 'GET', undefined, credential), bindings);
  const client = createNotionClient(env, session!);
  const authorizations: string[] = [];
  let userCalls = 0;
  let refreshCalls = 0;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    await bindings.AUTH_DB.prepare('UPDATE notion_queue SET next_at=0').run();
    if (String(url).endsWith('/oauth/token')) {
      refreshCalls++;
      return Response.json({ access_token: 'refreshed-access', refresh_token: 'refreshed-refresh' });
    }
    authorizations.push(new Headers(init?.headers).get('Authorization')!);
    userCalls++;
    return userCalls === 2 ? new Response(null, { status: 401 }) : Response.json({ id: personId, type: 'person' });
  });
  await client(`/users/${personId}`);
  await client(`/users/${personId}`);
  await client(`/users/${personId}`);
  expect(refreshCalls).toBe(1);
  expect(authorizations).toEqual(['Bearer synthetic-access', 'Bearer synthetic-access', 'Bearer refreshed-access', 'Bearer refreshed-access']);
});

it('checks revocation after the queue wait even when the token is cached', async () => {
  const outgoing = provider();
  const session = await authenticate(request('/v1/proof/config', 'GET', undefined, credential), bindings);
  const client = createNotionClient(env, session!);
  await client(`/users/${personId}`);
  await bindings.AUTH_DB.prepare('UPDATE notion_queue SET next_at=?').bind(Date.now()+1000).run();
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  let queued!: () => void;
  const reachedQueue = new Promise<void>(resolve => { queued = resolve; });
  vi.spyOn(globalThis, 'setTimeout').mockImplementationOnce(((callback: () => void) => {
    queued(); void waiting.then(callback); return 0;
  }) as typeof setTimeout);
  const pending = client(`/users/${personId}`);
  const rejected = expect(pending).rejects.toMatchObject({ status: 401 });
  await reachedQueue;
  await bindings.AUTH_DB.prepare('UPDATE sessions SET revoked_at=1').run();
  release();
  await rejected;
  expect(outgoing.spy).toHaveBeenCalledTimes(1);
});

it('returns authenticated field choices without emails/bots and follows an explicit cursor',async()=>{
 const outgoing=provider();const other='77777777-7777-4777-8777-777777777777';
 outgoing.setPeople(new Map([
  ['',{results:[{id:personId,type:'person',name:'Member',person:{email:'private-email-marker'}},{id:other,type:'bot',name:'Bot'}],has_more:true,next_cursor:'next?page=two&untrusted=1'}],
  ['next?page=two&untrusted=1',{results:[{id:other,type:'person',name:'Second member'}],has_more:false,next_cursor:null}],
 ]));
 const first=await worker.fetch(request('/v1/proof/fields','GET',undefined,credential),env);
 expect(first.status).toBe(200);const body=await first.json();expect(body).toMatchObject({fieldVersion:1,editable:['deadline','assignee'],people:[{id:personId,name:'Member'}],nextCursor:'next?page=two&untrusted=1'});expect(JSON.stringify(body)).not.toContain('private-email-marker');
 const second=await worker.fetch(request('/v1/proof/fields','GET',undefined,credential,{'X-Chirp-Cursor':'next?page=two&untrusted=1'}),env);
 expect(await second.json()).toMatchObject({people:[{id:other,name:'Second member'}],nextCursor:null});
 outgoing.spy.mockClear();
 expect((await worker.fetch(request('/v1/proof/fields','GET',undefined,credential,{'X-Chirp-Cursor':'x'.repeat(257)}),env)).status).toBe(400);expect(outgoing.spy).not.toHaveBeenCalled();
});
it('writes deadline and workspace assignee into the page/context without changing the reporter',async()=>{
 const outgoing=provider();const assignee='77777777-7777-4777-8777-777777777777';
 outgoing.setPeople(new Map([
  ['',{results:[{id:personId,type:'person',name:'Reporter'}],has_more:true,next_cursor:'page-2'}],
  ['page-2',{results:[{id:assignee,type:'person',name:'Assignee'}],has_more:false,next_cursor:null}],
 ]));
 await upload();await upload(png,originalAssetId);
 const value={...paired,deadline:'2026-12-31',assigneeId:assignee};
 expect((await send(value)).status).toBe(200);
 expect(outgoing.bodies[0]!.properties).toMatchObject({Deadline:{date:{start:'2026-12-31'}},Assignee:{people:[{id:assignee}]},'Reported by':{people:[{id:personId}]}});
 expect(JSON.parse(new TextDecoder().decode(outgoing.uploads.get('chirp-context.json'))).report).toMatchObject({deadline:value.deadline,assigneeId:assignee});
 expect((await send({...value,deadline:'2027-01-01'})).status).toBe(409);expect(outgoing.creates).toBe(1);
});
it.each(['bot','missing'])('rejects a %s assignee before context/page creation',async(kind)=>{
 const outgoing=provider();const assignee='77777777-7777-4777-8777-777777777777';
 outgoing.setPeople(new Map([['',{results:kind==='bot'?[{id:assignee,type:'bot',name:'Bot'}]:[],has_more:false,next_cursor:null}]]));
 await upload();expect((await send({...report,assigneeId:assignee})).status).toBe(422);
 expect(outgoing.creates).toBe(0);expect(outgoing.uploads.has('chirp-context.json')).toBe(false);
});
it('reconciles a saved create even if its assignee later leaves the member list',async()=>{
 const outgoing=provider();await upload();outgoing.setMode('save503');
 const value={...report,deadline:'2026-12-31',assigneeId:personId};
 expect((await send(value)).status).toBe(503);
 outgoing.setPeople(new Map([['',{results:[],has_more:false,next_cursor:null}]]));outgoing.setMode('normal');
 expect((await send(value)).status).toBe(200);expect(outgoing.creates).toBe(1);
});
it('rejects an invalid deadline before contacting Notion',async()=>{
 const outgoing=provider();expect((await send({...report,deadline:'2026-02-30'})).status).toBe(422);expect(outgoing.spy).not.toHaveBeenCalled();
});

it('does not expose workspace field options without the approved workspace/session',async()=>{
 const outgoing=provider();
 expect((await worker.fetch(request('/v1/proof/fields','GET'),env)).status).toBe(401);
 await bindings.AUTH_DB.prepare("UPDATE connections SET workspace_id='88888888-8888-4888-8888-888888888888'").run();
 expect((await worker.fetch(request('/v1/proof/fields','GET',undefined,credential),env)).status).toBe(403);
 expect(outgoing.spy).not.toHaveBeenCalled();
});
it('fails closed on a looping people cursor without creating context or a page',async()=>{
 const outgoing=provider();outgoing.setPeople(new Map([
  ['',{results:[],has_more:true,next_cursor:'loop'}],['loop',{results:[],has_more:true,next_cursor:'loop'}],
 ]));await upload();
 expect((await send({...report,assigneeId:personId})).status).toBe(503);expect(outgoing.creates).toBe(0);expect(outgoing.uploads.has('chirp-context.json')).toBe(false);
});

const otherSourceId='77777777-7777-4777-8777-777777777777';
const sourceInfo=(id=otherSourceId)=>({id,title:[{plain_text:'Other Bugs'}],properties:{...structuredClone(properties),Project:{type:'select',select:{options:[{name:'Client A'},{name:'Client B'}]}}}});
it('discovers safe database summaries and exact schema issues through paginated search',async()=>{
 const out=provider();out.setSearch('',{results:[sourceInfo()],has_more:true,next_cursor:'next&cursor'});
 const res=await worker.fetch(request('/v1/destinations','GET',undefined,credential),env);expect(res.status).toBe(200);
 expect(await res.json()).toMatchObject({destinationVersion:1,destinations:[{id:otherSourceId,name:'Other Bugs',projects:['Client A','Client B'],issues:[]}],nextCursor:'next&cursor'});
 const call=out.spy.mock.calls.find(([url])=>String(url).endsWith('/search'))!;expect(JSON.parse(String(call[1]?.body))).toEqual({filter:{property:'object',value:'data_source'},page_size:100});
 const broken=sourceInfo();delete (broken.properties as Record<string,unknown>).Name;out.setSource(otherSourceId,broken);
 const detail=await worker.fetch(request('/v1/destinations/'+otherSourceId,'GET',undefined,credential),env);expect((await detail.json() as {issues:string[]}).issues).toContain('Name: needs title; found missing.');
});
it('rejects database discovery without a session or outside the pinned workspace',async()=>{
 const out=provider();expect((await worker.fetch(request('/v1/destinations','GET'),env)).status).toBe(401);
 await bindings.AUTH_DB.prepare("UPDATE connections SET workspace_id='88888888-8888-4888-8888-888888888888'").run();
 expect((await worker.fetch(request('/v1/destinations','GET',undefined,credential),env)).status).toBe(403);expect(out.spy).not.toHaveBeenCalled();
});
it('rejects search cursor loops and malformed cursors before exposing partial lists',async()=>{
 const out=provider();out.setSearch('loop',{results:[],has_more:true,next_cursor:'loop'});
 const req=request('/v1/destinations','GET',undefined,credential);req.headers.set('X-Chirp-Cursor','loop');expect((await worker.fetch(req,env)).status).toBe(503);
 const bad=request('/v1/destinations','GET',undefined,credential);bad.headers.set('X-Chirp-Cursor','bad cursor');const calls=out.spy.mock.calls.length;expect((await worker.fetch(bad,env)).status).toBe(400);expect(out.spy.mock.calls.length).toBe(calls);
});
it('sends to a newly selected accessible source and project and reconciles one immutable card',async()=>{
 const out=provider();out.setSource(otherSourceId,sourceInfo());out.setReceiptDestination(otherSourceId);await upload();
 const value={...report,destinationVersion:1 as const,destination:{dataSourceId:otherSourceId,project:'Client B'}};
 expect((await send(value)).status).toBe(200);expect((await send(value)).status).toBe(200);expect(out.creates).toBe(1);
 expect(out.bodies[0]?.properties.Project).toEqual({select:{name:'Client B'}});
 expect((await send({...value,destination:{...value.destination,project:'Client A'}})).status).toBe(409);
 expect((await send({...value,destination:report.destination})).status).toBe(409);
 expect((await send(report)).status).toBe(409);expect(out.creates).toBe(1);
});
it('does not auto-create missing project or status options in a selected database',async()=>{
 const out=provider();const broken=sourceInfo();(broken.properties as Record<string,unknown>).Status={type:'status',status:{options:[{name:'Triage'}]}};out.setSource(otherSourceId,broken);await upload();
 const value={...report,destinationVersion:1 as const,destination:{dataSourceId:otherSourceId,project:'Client B'}};
 expect((await send(value)).status).toBe(422);expect(out.creates).toBe(0);expect(out.uploads.has('chirp-context.json')).toBe(false);
});
it('omits absent optional fields without losing required properties or allowing hidden saved choices',async()=>{
 const out=provider();const source=sourceInfo();for(const key of ['Priority','Deadline','Assignee'])delete (source.properties as Record<string,unknown>)[key];out.setSource(otherSourceId,source);out.setReceiptDestination(otherSourceId);await upload();
 const value={...report,destinationVersion:1 as const,destination:{dataSourceId:otherSourceId,project:'Client A'}};
 expect((await send(value)).status).toBe(200);expect(out.bodies[0]?.properties).not.toHaveProperty('Priority');expect(out.bodies[0]?.properties).toHaveProperty('Reported by');
});
it('refuses inaccessible sources and invalid projects before context upload or page creation',async()=>{
 const out=provider();await upload();
 const value={...report,destinationVersion:1 as const,destination:{dataSourceId:otherSourceId,project:'missing'}};
 expect((await send(value)).status).toBe(503);out.setSource(otherSourceId,sourceInfo());expect((await send(value)).status).toBe(422);
 expect(out.creates).toBe(0);expect(out.uploads.has('chirp-context.json')).toBe(false);
});

it('attaches owned images/files in report order and retains references in downloaded context',async()=>{
 const out=provider();await upload();const {attachmentManifest}=await import('@chirp/shared/attachments');const extra=[];
 for(const [i,contentType,name] of [[0,'image/png','reference.png'],[1,'text/plain','notes.txt']] as const){const assetId=i?'88888888-8888-4888-8888-888888888888':'77777777-7777-4777-8777-777777777777';const parts=[await sha256(png)],descriptor={assetId,chirpId:report.chirpId,name,contentType,bytes:png.length,parts,digest:await sha256(attachmentManifest({name,contentType,bytes:png.length,parts}))};const {parts:omit,chirpId,...reference}=descriptor;extra.push(reference);await bindings.AUTH_DB.prepare("INSERT INTO attachment_assets(id,connection_id,chirp_id,descriptor,digest,upload_id,expires_at,complete,uploaded_parts) VALUES(?,?,?,?,?,?,?,1,'[1]')").bind(assetId,connectionId,report.chirpId,JSON.stringify(descriptor),descriptor.digest,i?'abababab-abab-4bab-8bab-abababababab':'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd',Date.now()+600000).run();}
 expect((await send({...report,attachments:extra})).status).toBe(200);const body=out.bodies[0]!;expect(body.children[1]).toMatchObject({type:'image',image:{caption:[{text:{content:'reference.png'}}]}});expect(body.children[2]).toMatchObject({type:'file',file:{name:'notes.txt'}});expect(JSON.parse(new TextDecoder().decode(out.uploads.get('chirp-context.json'))).attachments).toEqual(extra);
});
it('refuses missing or foreign attachment references before context upload or card creation',async()=>{
 const out=provider();await upload();const extra={assetId:'77777777-7777-4777-8777-777777777777',name:'missing.txt',contentType:'text/plain',bytes:4,digest:'a'.repeat(43)};expect((await send({...report,attachments:[extra]})).status).toBe(409);expect(out.creates).toBe(0);expect(out.uploads.has('chirp-context.json')).toBe(false);
});
