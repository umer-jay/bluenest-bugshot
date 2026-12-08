import { beforeEach, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { connect, disconnect, getConnection, finishLogin } from './auth';
import { PROOF_API } from './proof-config';
import { randomOpaque, sha256 } from '@chirp/shared/auth';
const identity = {
  workspaceId: '55555555-5555-4555-8555-555555555555',
  notionUserId: '44444444-4444-4444-8444-444444444444',
  workspaceName: 'Test workspace',
  personName: 'Test person',
};
const credential = 'a'.repeat(43),
  state = 'b'.repeat(43),
  handoff = 'c'.repeat(43);
const redirect =
  'https://gmknjfdedebmobcefndohefichghmdfj.chromiumapp.org/chirp-auth';
function setup(session = identity) {
  const flow = vi
    .spyOn(fakeBrowser.identity, 'launchWebAuthFlow')
    .mockImplementation(
      async () => `${redirect}#state=${state}&handoff=${handoff}`,
    );
  const fetcher = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (url) => {
      if (String(url).endsWith('/start'))
        return Response.json({
          ok: true,
          authorizationUrl: `https://api.notion.com/v1/oauth/authorize?state=${state}&redirect_uri=${encodeURIComponent(PROOF_API + '/v1/auth/notion/callback')}&owner=user&response_type=code`,
        });
      if (String(url).endsWith('/complete'))
        return Response.json({ ok: true, credential, session });
      return Response.json({ ok: true });
    });
  return { flow, fetcher };
}
beforeEach(() => {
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
  vi.spyOn(fakeBrowser.identity, 'getRedirectURL').mockReturnValue(redirect);
});
it('persists a verifier before consent and keeps only the opaque credential after completion', async () => {
  const { flow, fetcher } = setup();
  flow.mockImplementation(async () => {
    const pending = (await fakeBrowser.storage.session.get('chirp:login'))[
      'chirp:login'
    ] as { verifier: string; state: string };
    expect(pending.state).toBe(state);
    const first = JSON.parse(fetcher.mock.calls[0]![1]!.body as string);
    expect(first.challenge).toBe(await sha256(pending.verifier));
    expect(JSON.stringify(first)).not.toContain(pending.verifier);
    return `${redirect}#state=${state}&handoff=${handoff}`;
  });
  await connect();
  expect(await getConnection()).toEqual({ credential, session: identity });
  expect(
    (await fakeBrowser.storage.session.get('chirp:login'))['chirp:login'],
  ).toBeUndefined();
  expect(fakeBrowser.storage.local.setAccessLevel).toHaveBeenCalledWith({
    accessLevel: 'TRUSTED_CONTEXTS',
  });
});
it('rejects a forged callback or state without redeeming and keeps saved draft data', async () => {
  const { flow, fetcher } = setup();
  await fakeBrowser.storage.session.set({
    'chirp:draft:9': { retained: 'screenshot reference' },
  });
  flow.mockImplementation(
    async () => `${redirect}#state=${'x'.repeat(43)}&handoff=${handoff}`,
  );
  await expect(connect()).rejects.toThrow('draft is saved');
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(
    (await fakeBrowser.storage.session.get('chirp:draft:9'))['chirp:draft:9'],
  ).toEqual({ retained: 'screenshot reference' });
});
it('rejects a mismatched origin, duplicate handoff and expired pending login', async () => {
  setup();
  for (const result of [
    `https://evil.example/chirp-auth#state=${state}&handoff=${handoff}`,
    `${redirect}#state=${state}&handoff=${handoff}&handoff=${handoff}`,
  ]) {
    await fakeBrowser.storage.session.set({
      'chirp:login': {
        state,
        verifier: randomOpaque(),
        expiresAt: Date.now() + 60000,
      },
    });
    await expect(finishLogin(result)).rejects.toThrow();
  }
  await fakeBrowser.storage.session.set({
    'chirp:login': {
      state,
      verifier: randomOpaque(),
      expiresAt: Date.now() - 1,
    },
  });
  await expect(
    finishLogin(`${redirect}#state=${state}&handoff=${handoff}`),
  ).rejects.toThrow('expired');
});
it('a transport failure retains a received handoff for explicit retry without a second consent', async () => {
  const { flow, fetcher } = setup();
  const original = fetcher.getMockImplementation()!;
  let fail = true;
  fetcher.mockImplementation(async (...args) => {
    if (String(args[0]).endsWith('/complete') && fail) {
      fail = false;
      throw Error('network failure');
    }
    return original(...args);
  });
  await expect(connect()).rejects.toThrow();
  expect(
    (await fakeBrowser.storage.session.get('chirp:login'))['chirp:login'],
  ).toHaveProperty('handoff', handoff);
  await connect();
  expect(flow).toHaveBeenCalledTimes(1);
  expect((await getConnection())?.credential).toBe(credential);
});
it('same-person reconnect preserves identity; a changed person is refused and its new session revoked', async () => {
  await fakeBrowser.storage.local.set({
    'chirp:connection': { credential, session: identity },
  });
  const { fetcher } = setup({
    ...identity,
    notionUserId: '88888888-8888-4888-8888-888888888888',
  });
  await expect(connect()).rejects.toThrow();
  expect((await getConnection())?.session).toEqual(identity);
  expect(
    fetcher.mock.calls.some(
      ([url, init]) =>
        String(url).endsWith('/session') && init?.method === 'DELETE',
    ),
  ).toBe(true);
});
it('cancelled consent never erases the old connection and clears the pending attempt', async () => {
  await fakeBrowser.storage.local.set({
    'chirp:connection': { credential, session: identity },
  });
  const { flow } = setup();
  flow.mockRejectedValue(Error('cancelled'));
  await expect(connect()).rejects.toThrow();
  expect(await getConnection()).toEqual({ credential, session: identity });
  expect(
    (await fakeBrowser.storage.session.get('chirp:login'))['chirp:login'],
  ).toBeUndefined();
});
it('disconnect revokes the server session before removing local auth, retaining unrelated drafts', async () => {
  setup();
  await connect();
  await fakeBrowser.storage.session.set({ 'chirp:draft:9': { keep: true } });
  await disconnect();
  expect(await getConnection()).toBeNull();
  expect(
    (await fakeBrowser.storage.session.get('chirp:draft:9'))['chirp:draft:9'],
  ).toEqual({ keep: true });
});
it('recovers stale server credentials with fresh consent while keeping the expected person pinned', async () => {
  await fakeBrowser.storage.local.set({
    'chirp:connection': { credential, session: identity },
  });
  const { fetcher } = setup();
  const original = fetcher.getMockImplementation()!;
  let starts = 0;
  fetcher.mockImplementation(async (...args) => {
    if (String(args[0]).endsWith('/start')) {
      starts++;
      if (starts === 1) return Response.json({ ok: false }, { status: 401 });
      expect(new Headers(args[1]?.headers).has('Authorization')).toBe(false);
    }
    return original(...args);
  });
  await connect();
  expect(starts).toBe(2);
  expect((await getConnection())?.session).toEqual(identity);
});
