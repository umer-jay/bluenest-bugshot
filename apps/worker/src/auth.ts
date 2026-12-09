import { AuthFailure } from '@chirp/shared/notion';
import { z } from 'zod';
import { authenticate, bearer, INACTIVITY_MS, sessionKey, type Env, type Session } from './session';
import { decryptTokens, digest, encryptTokens, opaque, randomCredential, tokenPairSchema, validKey } from './auth-crypto';

const CALLBACK_PATH = '/v1/auth/notion/callback';
const LOGIN_MS = 10 * 60_000;
const HANDOFF_MS = 2 * 60_000;
const REFRESH_MS = 15_000;
export { AuthFailure } from '@chirp/shared/notion';
const invalid = () => new AuthFailure(400, 'INVALID_REQUEST', 'Start Notion sign-in again. Your draft is saved.');
const reconnect = () => new AuthFailure(401, 'RECONNECT_REQUIRED', 'Reconnect to Notion. Your draft is saved.');
const unavailable = () => new AuthFailure(503, 'UNAVAILABLE', 'Notion sign-in is unavailable. Your draft is saved. Try again.');

function configured(env: Env): boolean {
  try {
    const callback = new URL(env.NOTION_OAUTH_CALLBACK);
    return !!env.AUTH_DB && /^chrome-extension:\/\/[a-p]{32}$/.test(env.EXTENSION_ORIGIN)
      && z.uuid().safeParse(env.NOTION_CLIENT_ID).success
      && !!env.NOTION_CLIENT_SECRET && validKey(env)
      && callback.protocol === 'https:' && !callback.username && !callback.password
      && !callback.search && !callback.hash && callback.pathname === CALLBACK_PATH;
  } catch { return false; }
}
async function jsonBody(source: Request | Response, limit: number): Promise<unknown> {
  if (!source.body) throw invalid();
  const reader = source.body.getReader(); const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      total += value.byteLength;
      if (total > limit) { await reader.cancel(); throw invalid(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { throw invalid(); }
}
async function input<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') throw invalid();
  const parsed = schema.safeParse(await jsonBody(request, 4096));
  if (!parsed.success) throw invalid();
  return parsed.data;
}
async function providerTokens(env: Env, body: object): Promise<unknown> {
  // Neither provider credentials nor arbitrary provider errors are returned to the extension.
  const response = await fetch('https://api.notion.com/v1/oauth/token', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Basic ${btoa(`${env.NOTION_CLIENT_ID}:${env.NOTION_CLIENT_SECRET}`)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) { await response.body?.cancel(); throw reconnect(); }
  return jsonBody(response, 32 * 1024);
}
const ownerResponse = tokenPairSchema.extend({
  workspace_id: z.uuid(), workspace_name: z.string().max(200).nullable(),
  owner: z.object({ type: z.literal('user'), user: z.object({ id: z.uuid(), type: z.literal('person'), name: z.string().max(200).nullable() }) }),
});
const display = (session: Session) => ({ workspaceId: session.workspaceId, notionUserId: session.notionUserId, workspaceName: session.workspaceName, personName: session.personName });
function returnToExtension(env: Env, params: Record<string, string>): Response {
  const id = env.EXTENSION_ORIGIN.slice('chrome-extension://'.length);
  const url = new URL(`https://${id}.chromiumapp.org/chirp-auth`);
  // One-use handoff in fragment; no access/refresh token or bearer in any redirect.
  url.hash = new URLSearchParams(params).toString();
  return new Response(null, { status: 302, headers: { Location: url.href } });
}

async function start(request: Request, env: Env): Promise<Response> {
  const { challenge } = await input(request, z.strictObject({ challenge: opaque }));
  let expected: { workspace_id: string; notion_user_id: string } | null = null;
  if (request.headers.has('Authorization')) {
    const credential = bearer(request); if (!credential) throw reconnect();
    // An expired credential may pin reconnect identity, but cannot authorize a send.
    expected = await env.AUTH_DB.prepare(`SELECT c.workspace_id, c.notion_user_id FROM sessions s
      JOIN connections c ON s.connection_id=c.id AND s.generation=c.generation
      WHERE s.credential_hash=? AND s.revoked_at IS NULL`).bind(await sessionKey(credential)).first();
    if (!expected) throw reconnect();
  }
  const now = Date.now(); const window = Math.floor(now / 60_000) * 60_000;
  const bucket = await digest(`${window}:${request.headers.get('CF-Connecting-IP') || 'local'}`);
  const limited = await env.AUTH_DB.prepare(`INSERT INTO login_limits(bucket,window_start,count) VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<10 RETURNING count`).bind(bucket, window).first();
  if (!limited) throw new AuthFailure(429, 'UNAVAILABLE', 'Too many sign-in attempts. Wait a minute and try again.');
  const state = randomCredential();
  await env.AUTH_DB.batch([
    env.AUTH_DB.prepare('DELETE FROM login_limits WHERE window_start<?').bind(window - 60_000),
    env.AUTH_DB.prepare('DELETE FROM handoffs WHERE expires_at<?').bind(now),
    env.AUTH_DB.prepare('DELETE FROM oauth_attempts WHERE expires_at<? AND NOT EXISTS(SELECT 1 FROM handoffs WHERE handoffs.state_hash=oauth_attempts.state_hash)').bind(now),
    env.AUTH_DB.prepare(`INSERT INTO oauth_attempts(state_hash,challenge,expires_at,status,expected_workspace,expected_user)
      VALUES(?,?,?,'pending',?,?)`).bind(await digest(state), challenge, now + LOGIN_MS, expected?.workspace_id ?? null, expected?.notion_user_id ?? null),
  ]);
  const url = new URL('https://api.notion.com/v1/oauth/authorize');
  url.search = new URLSearchParams({ client_id: env.NOTION_CLIENT_ID, redirect_uri: env.NOTION_OAUTH_CALLBACK, response_type: 'code', owner: 'user', state }).toString();
  return Response.json({ ok: true, authorizationUrl: url.href });
}
interface Attempt { challenge: string; expires_at: number; expected_workspace: string | null; expected_user: string | null }
async function callback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (`${url.origin}${url.pathname}` !== env.NOTION_OAUTH_CALLBACK) throw invalid();
  const state = opaque.safeParse(url.searchParams.get('state'));
  if (!state.success || url.searchParams.getAll('state').length !== 1) throw invalid();
  const hash = await digest(state.data); const now = Date.now();
  const attempt = await env.AUTH_DB.prepare(`UPDATE oauth_attempts SET status='claimed'
    WHERE state_hash=? AND status='pending' AND expires_at>? RETURNING challenge,expires_at,expected_workspace,expected_user`)
    .bind(hash, now).first<Attempt>();
  if (!attempt) throw invalid();
  let phase = 'token_exchange';
  try {
    if (url.searchParams.has('error')) {
      await env.AUTH_DB.prepare("UPDATE oauth_attempts SET status='denied' WHERE state_hash=?").bind(hash).run();
      return returnToExtension(env, { state: state.data, error: 'access_denied' });
    }
    const code = url.searchParams.get('code');
    if (!code || code.length > 2048 || url.searchParams.getAll('code').length !== 1) throw invalid();
    const parsed = ownerResponse.safeParse(await providerTokens(env, { grant_type: 'authorization_code', code, redirect_uri: env.NOTION_OAUTH_CALLBACK }));
    if (!parsed.success) throw reconnect();
    const person = parsed.data.owner.user; const workspace = parsed.data.workspace_id;
    if (attempt.expected_workspace && (attempt.expected_workspace !== workspace || attempt.expected_user !== person.id)) throw reconnect();
    phase = 'encrypt';
    const connection = await digest(`notion:${workspace}:${person.id}`); const generation = crypto.randomUUID();
    const encrypted = await encryptTokens(parsed.data, `${connection}:${generation}`, env);
    const handoff = randomCredential();
    phase = 'persist_handoff';
    await env.AUTH_DB.batch([
      env.AUTH_DB.prepare(`INSERT INTO handoffs(code_hash,state_hash,challenge,connection_id,generation,
        workspace_id,notion_user_id,workspace_name,person_name,token_pair,expires_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`).bind(await digest(handoff), hash, attempt.challenge, connection, generation,
          workspace, person.id, parsed.data.workspace_name || '', person.name || '', encrypted, Math.min(Date.now() + HANDOFF_MS, attempt.expires_at)),
      env.AUTH_DB.prepare("UPDATE oauth_attempts SET status='ready' WHERE state_hash=?").bind(hash),
    ]);
    return returnToExtension(env, { state: state.data, handoff });
  } catch (error) {
    if (!(error instanceof AuthFailure)) console.warn('[chirp] OAuth callback failure', { phase, name: error instanceof Error ? error.name : 'unknown' });
    await env.AUTH_DB.prepare("UPDATE oauth_attempts SET status='failed' WHERE state_hash=? AND status='claimed'").bind(hash).run();
    throw error;
  }
}
async function complete(request: Request, env: Env): Promise<Response> {
  const { handoff, verifier } = await input(request, z.strictObject({ handoff: opaque, verifier: opaque }));
  const hash = await digest(handoff); const challenge = await digest(verifier);
  const credential = randomCredential(); const credentialHash = await sessionKey(credential); const now = Date.now();
  const results = await env.AUTH_DB.batch([
    env.AUTH_DB.prepare(`UPDATE handoffs SET consumed_by=? WHERE code_hash=? AND challenge=?
      AND consumed_by IS NULL AND expires_at>? RETURNING connection_id`).bind(credentialHash, hash, challenge, now),
    env.AUTH_DB.prepare(`INSERT INTO connections(id,workspace_id,notion_user_id,workspace_name,person_name,generation,token_pair,status)
      SELECT connection_id,workspace_id,notion_user_id,workspace_name,person_name,generation,token_pair,'active'
      FROM handoffs WHERE code_hash=? AND consumed_by=?
      ON CONFLICT(id) DO UPDATE SET workspace_name=excluded.workspace_name,person_name=excluded.person_name,
      generation=excluded.generation,token_pair=excluded.token_pair,status='active',refresh_lease=NULL,refresh_started=NULL`)
      .bind(hash, credentialHash),
    env.AUTH_DB.prepare(`INSERT INTO sessions(credential_hash,connection_id,generation,last_used_at,expires_at)
      SELECT ?,connection_id,generation,?,? FROM handoffs WHERE code_hash=? AND consumed_by=?`)
      .bind(credentialHash, now, now + INACTIVITY_MS, hash, credentialHash),
    env.AUTH_DB.prepare('UPDATE handoffs SET token_pair=NULL WHERE code_hash=? AND consumed_by=?').bind(hash, credentialHash),
  ]);
  if (results[2]?.meta.changes !== 1) throw invalid();
  const session = await authenticate(new Request(request.url, { headers: { Authorization: `Bearer ${credential}` } }), env);
  // A concurrent reconnect may supersede this generation before the response; never issue it then.
  if (!session) throw reconnect();
  return Response.json({ ok: true, credential, session: display(session) });
}
async function sessionRoute(request: Request, env: Env): Promise<Response> {
  const session = await authenticate(request, env); if (!session) throw reconnect();
  if (request.method === 'GET') return Response.json({ ok: true, session: display(session) });
  if (request.method !== 'DELETE') throw new AuthFailure(405, 'INVALID_REQUEST', 'Use GET or DELETE for this route.');
  await env.AUTH_DB.batch([
    env.AUTH_DB.prepare('UPDATE sessions SET revoked_at=? WHERE credential_hash=?').bind(Date.now(), session.credentialHash),
    env.AUTH_DB.prepare(`UPDATE connections SET status='reconnect',token_pair=NULL,refresh_lease=NULL,refresh_started=NULL
      WHERE id=? AND generation=? AND NOT EXISTS(SELECT 1 FROM sessions WHERE connection_id=?
      AND generation=? AND revoked_at IS NULL AND expires_at>?)`)
      .bind(session.connectionId, session.generation, session.connectionId, session.generation, Date.now()),
  ]);
  return Response.json({ ok: true });
}

export async function authRoute(request: Request, env: Env): Promise<Response> {
  const headers = new Headers({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' });
  const origin = request.headers.get('Origin');
  if (origin === env.EXTENSION_ORIGIN) headers.set('Access-Control-Allow-Origin', origin);
  try {
    if (!configured(env)) throw unavailable();
    const path = new URL(request.url).pathname;
    if (path !== CALLBACK_PATH && origin !== env.EXTENSION_ORIGIN) throw new AuthFailure(403, 'ORIGIN_DENIED', 'An extension origin is required.');
    if (request.method === 'OPTIONS' && path !== CALLBACK_PATH) {
      headers.set('Access-Control-Allow-Methods', path === '/v1/auth/session' ? 'GET, DELETE' : 'POST');
      headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      return new Response(null, { status: 204, headers });
    }
    let response: Response;
    if (path === '/v1/auth/start' && request.method === 'POST') response = await start(request, env);
    else if (path === CALLBACK_PATH && request.method === 'GET') response = await callback(request, env);
    else if (path === '/v1/auth/complete' && request.method === 'POST') response = await complete(request, env);
    else if (path === '/v1/auth/session') response = await sessionRoute(request, env);
    else throw new AuthFailure(404, 'INVALID_REQUEST', 'Route not found.');
    response.headers.forEach((value, name) => headers.set(name, value));
    return new Response(response.body, { status: response.status, headers });
  } catch (error) {
    const failure = error instanceof AuthFailure ? error : unavailable();
    return Response.json({ ok: false, error: { code: failure.code, message: failure.message, retryable: failure.status >= 500 || failure.status === 429 } }, { status: failure.status, headers });
  }
}

// Refresh secrets stay Worker-side. The gated direct transport exports only access tokens.
export async function refreshNotionToken(env: Env, session: Session, expectedFingerprint?: string): Promise<string> {
  if (!configured(env)) throw unavailable();
  const now = Date.now(); const lease = crypto.randomUUID();
  await env.AUTH_DB.prepare(`UPDATE connections SET status='reconnect',token_pair=NULL
    WHERE id=? AND generation=? AND refresh_lease IS NOT NULL AND refresh_started<?`)
    .bind(session.connectionId, session.generation, now - REFRESH_MS).run();
  const owned = await env.AUTH_DB.prepare(`UPDATE connections SET refresh_lease=?,refresh_started=?
    WHERE id=? AND generation=? AND status='active' AND refresh_lease IS NULL
    AND EXISTS(SELECT 1 FROM sessions WHERE credential_hash=? AND generation=connections.generation
      AND connection_id=connections.id AND revoked_at IS NULL AND expires_at>?) RETURNING token_pair`)
    .bind(lease, now, session.connectionId, session.generation, session.credentialHash, now).first<{ token_pair: string }>();
  if (!owned) {
    const current = await env.AUTH_DB.prepare(`SELECT 1 FROM sessions s JOIN connections c
      ON c.id=s.connection_id AND c.generation=s.generation WHERE s.credential_hash=?
      AND c.id=? AND c.generation=? AND c.status='active' AND s.revoked_at IS NULL AND s.expires_at>?`)
      .bind(session.credentialHash, session.connectionId, session.generation, now).first();
    if (!current) throw reconnect();
    throw unavailable();
  }
  try {
    const pair = await decryptTokens(owned.token_pair, `${session.connectionId}:${session.generation}`, env);
    if (expectedFingerprint && await digest(pair.access_token)!==expectedFingerprint) {
      await env.AUTH_DB.prepare('UPDATE connections SET refresh_lease=NULL,refresh_started=NULL WHERE id=? AND generation=? AND refresh_lease=?').bind(session.connectionId,session.generation,lease).run();
      return pair.access_token;
    }
    const parsed = tokenPairSchema.safeParse(await providerTokens(env, { grant_type: 'refresh_token', refresh_token: pair.refresh_token }));
    if (!parsed.success) throw reconnect();
    const encrypted = await encryptTokens(parsed.data, `${session.connectionId}:${session.generation}`, env);
    const result = await env.AUTH_DB.prepare(`UPDATE connections SET token_pair=?,refresh_lease=NULL,refresh_started=NULL
      WHERE id=? AND generation=? AND refresh_lease=? AND status='active'`)
      .bind(encrypted, session.connectionId, session.generation, lease).run();
    if (result.meta.changes !== 1) throw reconnect();
    return parsed.data.access_token;
  } catch {
    // A timeout or failed persistence after rotation has an uncertain provider outcome. Never retry
    // the old pair or allow another caller to steal this lease; fresh consent is required instead.
    await env.AUTH_DB.prepare(`UPDATE connections SET status='reconnect',token_pair=NULL
      WHERE id=? AND generation=? AND refresh_lease=?`).bind(session.connectionId, session.generation, lease).run();
    throw reconnect();
  }
}
