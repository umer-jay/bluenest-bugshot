import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { captureProof, sendProof, proofAvailable } from './proof';
import { readProof, writeProof } from './proof-store';
import { PROOF_FIXTURE } from './proof-config';
import { sha256 } from '@chirp/shared/auth';
const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII=';
const identity = {
  workspaceId: '55555555-5555-4555-8555-555555555555',
  notionUserId: '44444444-4444-4444-8444-444444444444',
  workspaceName: 'Test workspace',
  personName: 'Test person',
};
const credential = 'a'.repeat(43);
const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
const destination = {
  dataSourceId: '11111111-1111-4111-8111-111111111111',
  project: 'Test',
};
beforeEach(async () => {
  vi.restoreAllMocks();
  fakeBrowser.reset();
  vi.spyOn(fakeBrowser.storage.local, 'setAccessLevel').mockResolvedValue(
    undefined,
  );
  vi.spyOn(fakeBrowser.storage.session, 'setAccessLevel').mockResolvedValue(
    undefined,
  );
  vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({
    manifest_version: 3,
    name: 'Chirp',
    version: '1.6.0',
    permissions: [],
    host_permissions: [],
  });
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('chirp-proof');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  await fakeBrowser.storage.local.set({
    'chirp:connection': { credential, session: identity },
  });
  vi.spyOn(fakeBrowser.tabs, 'query').mockImplementation(async () => [
    {
      id: 9,
      windowId: 1,
      url:
        PROOF_FIXTURE + '?email=synthetic-private-marker#token=secret-marker',
      width: 1,
      height: 1,
      active: true,
      index: 0,
      pinned: false,
      highlighted: true,
      incognito: false,
      selected: true,
      discarded: false,
      autoDiscardable: true,
    },
  ]);
  vi.spyOn(fakeBrowser.tabs, 'captureVisibleTab').mockImplementation(
    async () => 'data:image/png;base64,' + png,
  );
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({...destination,outputVersion:2}),
  );
});
it('stores actual PNG bytes and identity together, omitting query, fragment and typed context', async () => {
  await captureProof();
  const saved = await readProof(9);
  expect(saved?.identity).toEqual(identity);
  expect(saved?.request.page.url).toBe(PROOF_FIXTURE);
  expect(JSON.stringify(saved?.request)).not.toMatch(
    /synthetic-private-marker|secret-marker/,
  );
  expect(new Uint8Array(await saved!.screenshot.arrayBuffer())).toEqual(bytes);
  expect(saved?.state).toBe('draft');
});
it('refuses another page, a tab switch during capture and replacement of an unsent draft', async () => {
  await captureProof();
  await expect(captureProof()).rejects.toThrow('unsent');
  const original = await readProof(9);
  await writeProof({ ...original!, state: 'sent' });
  const query = vi.mocked(fakeBrowser.tabs.query);
  query.mockImplementationOnce(async () => [
    {
      ...(await fakeBrowser.tabs.query({}))[0]!,
      url: 'https://client.example',
    },
  ]);
  await expect(captureProof()).rejects.toThrow('owned');
  query
    .mockImplementationOnce(async () => [
      { ...(await fakeBrowser.tabs.query({}))[0]!, url: PROOF_FIXTURE },
    ])
    .mockImplementationOnce(async () => [
      { ...(await fakeBrowser.tabs.query({}))[0]!, id: 10, url: PROOF_FIXTURE },
    ]);
  await expect(captureProof()).rejects.toThrow('changed');
});
it('keeps bytes and Chirp ID on upload failure, then sends that same saved draft', async () => {
  await captureProof();
  const saved = (await readProof(9))!;
  const fetcher = vi.mocked(fetch);
  fetcher.mockRejectedValueOnce(Error('private-network-detail'));
  await expect(sendProof()).rejects.toThrow('saved');
  const failed = (await readProof(9))!;
  expect(failed.request.chirpId).toBe(saved.request.chirpId);
  expect(new Uint8Array(await failed.screenshot.arrayBuffer())).toEqual(bytes);
  fetcher.mockImplementation(async (url) =>
    String(url).includes('/assets/')
      ? Response.json({
          ok: true,
          assetId: String(url).split('/').at(-1),
          bytes: bytes.length,
          digest: await sha256(bytes),
        })
      : String(url).includes('/proof/outputs') ? Response.json({...destination,outputVersion:2}) : Response.json({
          ok: true,
          chirpId: saved.request.chirpId,
          pageUrl: 'https://app.notion.com/proof',
        }),
  );
  await sendProof();
  expect(await readProof(9)).toMatchObject({
    state: 'sent',
    request: { chirpId: saved.request.chirpId },
    pageUrl: 'https://app.notion.com/proof',
  });
});
it('refuses a changed reporter before any upload or card send', async () => {
  await captureProof();
  await fakeBrowser.storage.local.set({
    'chirp:connection': {
      credential,
      session: {
        ...identity,
        notionUserId: '88888888-8888-4888-8888-888888888888',
      },
    },
  });
  const fetcher = vi.mocked(fetch);
  fetcher.mockClear();
  await expect(sendProof()).rejects.toThrow('person');
  expect(fetcher).not.toHaveBeenCalled();
  expect((await readProof(9))?.state).toBe('draft');
});
it('retains the draft after an invalid upload hash or mismatched receipt', async () => {
  await captureProof();
  const saved = (await readProof(9))!;
  const fetcher = vi.mocked(fetch);
  fetcher.mockImplementation(async(url)=>String(url).includes('/proof/outputs')?Response.json({...destination,outputVersion:2}):Response.json({ok:true,assetId:String(url).split('/').at(-1),bytes:bytes.length,digest:'a'.repeat(43)}));
  await expect(sendProof()).rejects.toThrow();
  expect((await readProof(9))?.state).toBe('failed');
  fetcher.mockImplementation(async (url) =>
    String(url).includes('/assets/')
      ? Response.json({
          ok: true,
          assetId: String(url).split('/').at(-1),
          bytes: bytes.length,
          digest: await sha256(bytes),
        })
      : String(url).includes('/proof/outputs') ? Response.json({...destination,outputVersion:2}) : Response.json({
          ok: true,
          chirpId: 'different-chirp-0001',
          pageUrl: 'https://app.notion.com/proof',
        }),
  );
  await expect(sendProof()).rejects.toThrow();
  expect((await readProof(9))?.state).toBe('failed');
});
it('does not enable the proof when the actual manifest has no grants', () => {
  expect(proofAvailable()).toBe(false);
});
it('records the captured surface height when Chrome reports a different tab height', async () => {
  const tab = (
    await fakeBrowser.tabs.query({ active: true, currentWindow: true })
  )[0]!;
  vi.mocked(fakeBrowser.tabs.query).mockImplementation(async () => [
    { ...tab, height: 693 },
  ]);
  await captureProof();
  expect((await readProof(9))?.request.capture).toMatchObject({
    width: 1,
    height: 1,
    pixelRatio: 1,
  });
});

it('requires two-image capability before uploading and preserves an unfrozen draft on an old Worker',async()=>{
  await captureProof();const before=(await readProof(9))!;
  vi.mocked(fetch).mockClear().mockResolvedValue(Response.json(destination));
  await expect(sendProof()).rejects.toThrow('two-image');
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(String(vi.mocked(fetch).mock.calls[0]![0])).toContain('/proof/outputs');
  const kept=(await readProof(9))!;expect(kept.request).toEqual(before.request);expect(kept.requestFrozen).not.toBe(true);expect(kept.state).toBe('draft');
  expect(new Uint8Array(await kept.originalOutput!.arrayBuffer())).toEqual(bytes);
});
