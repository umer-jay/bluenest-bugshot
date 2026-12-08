import { browser } from 'wxt/browser';
import {
  connectionSchema,
  pendingLoginSchema,
  startReplySchema,
  completeReplySchema,
  samePerson,
  randomOpaque,
  sha256,
} from '@chirp/shared/auth';
import { PROOF_API } from './proof-config';
const CONNECTION = 'chirp:connection';
const PENDING = 'chirp:login';
export async function restrictStorage(): Promise<void> {
  await browser.storage.local.setAccessLevel({
    accessLevel: 'TRUSTED_CONTEXTS',
  });
  await browser.storage.session.setAccessLevel({
    accessLevel: 'TRUSTED_CONTEXTS',
  });
}
export async function getConnection() {
  const value = (await browser.storage.local.get(CONNECTION))[CONNECTION];
  return value === undefined ? null : connectionSchema.parse(value);
}
export async function api(
  path: string,
  init: RequestInit = {},
  credential?: string,
): Promise<Response> {
  if (!/^\/v1\/[a-z0-9/_-]+$/.test(path)) throw Error('Invalid Chirp route.');
  const headers = new Headers(init.headers);
  if (credential) headers.set('Authorization', `Bearer ${credential}`);
  return fetch(PROOF_API + path, {
    ...init,
    headers,
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
}
export async function connect(): Promise<void> {
  await restrictStorage();
  // Only the background handler calls this under a Web Lock. Pending state survives its restart.
  const old = await getConnection();
  const existing = (await browser.storage.session.get(PENDING))[PENDING];
  if (existing) {
    const pending = pendingLoginSchema.parse(existing);
    if (pending.handoff && pending.expiresAt > Date.now()) {
      await redeem(pending);
      return;
    }
    if (pending.expiresAt > Date.now())
      throw Error('Sign-in is already in progress. Try again when it expires.');
  }
  const verifier = randomOpaque();
  let response = await api(
    '/v1/auth/start',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge: await sha256(verifier) }),
    },
    old?.credential,
  );
  // A lost completion reply can supersede our old server generation. Fresh consent may start
  // without that stale credential, while the local expected person remains pinned below.
  if (response.status === 401 && old)
    response = await api('/v1/auth/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge: await sha256(verifier) }),
    });
  if (!response.ok)
    throw Error('Could not start Notion sign-in. Your draft is saved.');
  const { authorizationUrl } = startReplySchema.parse(await response.json());
  const url = new URL(authorizationUrl);
  const state = url.searchParams.get('state');
  if (
    url.origin + url.pathname !== 'https://api.notion.com/v1/oauth/authorize' ||
    url.searchParams.get('redirect_uri') !==
      PROOF_API + '/v1/auth/notion/callback' ||
    url.searchParams.get('owner') !== 'user' ||
    url.searchParams.get('response_type') !== 'code' ||
    !state ||
    !/^[A-Za-z0-9_-]{43}$/.test(state)
  )
    throw Error('Invalid sign-in response.');
  const pending = pendingLoginSchema.parse({
    verifier,
    state,
    expiresAt: Date.now() + 10 * 60_000,
    ...(old ? { expected: old.session } : {}),
  });
  await browser.storage.session.set({ [PENDING]: pending });
  try {
    const result = await browser.identity.launchWebAuthFlow({
      url: authorizationUrl,
      interactive: true,
    });
    if (!result) throw Error('Sign-in was cancelled.');
    await finishLogin(result);
  } catch {
    // A callback received before a transport failure remains redeemable for an explicit retry.
    // A cancelled browser flow must start new consent; it never erases a screenshot draft.
    const current = (await browser.storage.session.get(PENDING))[PENDING];
    if (current && !('handoff' in Object(current)))
      await browser.storage.session.remove(PENDING);
    throw Error(
      'Notion sign-in did not finish. Your draft is saved. Try again.',
    );
  }
}
export async function finishLogin(result: string): Promise<void> {
  const raw = (await browser.storage.session.get(PENDING))[PENDING];
  const pending = pendingLoginSchema.parse(raw);
  if (pending.expiresAt <= Date.now()) throw Error('Sign-in expired.');
  const redirect = new URL(result);
  const expected = new URL(browser.identity.getRedirectURL('chirp-auth'));
  const params = new URLSearchParams(redirect.hash.slice(1));
  if (
    redirect.origin !== expected.origin ||
    redirect.pathname !== expected.pathname ||
    redirect.search ||
    params.getAll('state').length !== 1 ||
    params.get('state') !== pending.state
  )
    throw Error('Invalid sign-in return.');
  const handoff = params.get('handoff');
  if (
    params.has('error') ||
    params.getAll('handoff').length !== 1 ||
    !handoff ||
    !/^[A-Za-z0-9_-]{43}$/.test(handoff)
  )
    throw Error('Sign-in was cancelled.');
  const ready = {
    ...pending,
    handoff,
    expiresAt: Math.min(pending.expiresAt, Date.now() + 2 * 60_000),
  };
  await browser.storage.session.set({ [PENDING]: ready });
  await redeem(ready);
}
async function redeem(
  pending: ReturnType<typeof pendingLoginSchema.parse>,
): Promise<void> {
  const response = await api('/v1/auth/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      handoff: pending.handoff,
      verifier: pending.verifier,
    }),
  });
  if (!response.ok) {
    if (response.status < 500) await browser.storage.session.remove(PENDING);
    throw Error(
      'Sign-in could not be confirmed. Start fresh sign-in if necessary.',
    );
  }
  const value = completeReplySchema.parse(await response.json());
  if (pending.expected && !samePerson(pending.expected, value.session)) {
    await api('/v1/auth/session', { method: 'DELETE' }, value.credential).catch(
      () => undefined,
    );
    await browser.storage.session.remove(PENDING);
    throw Error('Reconnect with the same Notion person and workspace.');
  }
  await browser.storage.local.set({
    [CONNECTION]: connectionSchema.parse({
      credential: value.credential,
      session: value.session,
    }),
  });
  await browser.storage.session.remove(PENDING);
}
export async function disconnect(): Promise<void> {
  const connection = await getConnection();
  if (connection) {
    const response = await api(
      '/v1/auth/session',
      { method: 'DELETE' },
      connection.credential,
    );
    if (!response.ok && response.status !== 401)
      throw Error('Could not disconnect. Try again.');
  }
  await browser.storage.local.remove(CONNECTION);
  await browser.storage.session.remove(PENDING);
}
