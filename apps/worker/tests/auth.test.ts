import { expect, it, vi } from 'vitest';
import { exports } from 'cloudflare:workers';
import worker from '../src/index';
import { authenticate, INACTIVITY_MS, sessionKey, type Session } from '../src/session';
import { digest, randomCredential, decryptTokens, encryptTokens } from '../src/auth-crypto';
import { refreshNotionToken } from '../src/auth';
import { bindings, call, request, databaseHooks, personId, workspaceId } from './helpers';

databaseHooks();
const provider = {
  access_token: 'synthetic-provider-access', refresh_token: 'synthetic-provider-refresh',
  workspace_id: workspaceId, workspace_name: 'Test workspace', bot_id: '77777777-7777-4777-8777-777777777777',
  owner: { type: 'user', user: { id: personId, type: 'person', name: 'Test person' } },
};
const mockProvider = (value: unknown = provider) => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(value));
async function begin(credential?: string) {
  const verifier = randomCredential();
  const response = await call('/v1/auth/start', 'POST', { challenge: await digest(verifier) }, credential);
  expect(response.status).toBe(200);
  const { authorizationUrl } = await response.json() as { authorizationUrl: string };
  const url = new URL(authorizationUrl); const state = url.searchParams.get('state')!;
  expect(url.origin + url.pathname).toBe('https://api.notion.com/v1/oauth/authorize');
  expect(url.searchParams.get('redirect_uri')).toBe(bindings.NOTION_OAUTH_CALLBACK);
  return { verifier, state, authorizationUrl };
}
async function callback(state: string, query = 'code=synthetic-code') {
  return worker.fetch(new Request(`${bindings.NOTION_OAUTH_CALLBACK}?state=${encodeURIComponent(state)}&${query}`), bindings);
}
async function ready(credential?: string) {
  const flow = await begin(credential); const response = await callback(flow.state);
  expect(response.status).toBe(302);
  const redirect = new URL(response.headers.get('Location')!);
  expect(redirect.origin + redirect.pathname).toBe('https://gmknjfdedebmobcefndohefichghmdfj.chromiumapp.org/chirp-auth');
  expect(response.headers.get('Referrer-Policy')).toBe('no-referrer');
  const params = new URLSearchParams(redirect.hash.slice(1));
  expect(params.get('state')).toBe(flow.state);
  return { ...flow, handoff: params.get('handoff')! };
}
async function complete(flow: { handoff: string; verifier: string }) {
  return call('/v1/auth/complete', 'POST', { handoff: flow.handoff, verifier: flow.verifier });
}
async function login() {
  const flow = await ready(); const response = await complete(flow); expect(response.status).toBe(200);
  const value = await response.json() as { credential: string; session: { notionUserId: string } };
  return { ...flow, ...value };
}
async function authenticated(credential: string): Promise<Session> {
  const session = await authenticate(request('/v1/auth/session', 'GET', undefined, credential), bindings);
  if (!session) throw Error('Expected authenticated fixture session');
  return session;
}

it('exchanges real Worker/D1 login flow for an opaque credential and provider-owner identity', async () => {
  const outgoing = mockProvider(); const value = await login();
  expect(value.credential).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(value.session.notionUserId).toBe(personId);
  const response = await exports.default.fetch(request('/v1/auth/session', 'GET', undefined, value.credential));
  expect(response.status).toBe(200); expect(response.headers.get('Cache-Control')).toBe('no-store');
  const text = await response.text(); expect(text).not.toContain('synthetic-provider'); expect(text).not.toContain('credential');
  const rows = await bindings.AUTH_DB.prepare('SELECT * FROM connections').all();
  expect(JSON.stringify(rows)).not.toContain('synthetic-provider');
  const handoff = await bindings.AUTH_DB.prepare('SELECT token_pair, consumed_by FROM handoffs').first();
  expect(handoff?.token_pair).toBeNull(); expect(handoff?.consumed_by).toBe(await sessionKey(value.credential));
  const sessions = await bindings.AUTH_DB.prepare('SELECT * FROM sessions').all();
  expect(JSON.stringify(sessions)).not.toContain(value.credential);
  expect(outgoing).toHaveBeenCalledTimes(1);
  const [url, init] = outgoing.mock.calls[0]!;
  expect(url).toBe('https://api.notion.com/v1/oauth/token');
  expect(JSON.parse(init!.body as string)).toEqual({ grant_type: 'authorization_code', code: 'synthetic-code', redirect_uri: bindings.NOTION_OAUTH_CALLBACK });
});
it('rejects missing/foreign origin, extra fields, oversize input and bad configuration without upstream calls', async () => {
  const outgoing = mockProvider();
  for (const origin of ['', 'https://evil.example']) {
    const response = await worker.fetch(request('/v1/auth/start', 'POST', { challenge: randomCredential() }, undefined, { Origin: origin }), bindings);
    expect(response.status).toBe(403);
  }
  expect((await call('/v1/auth/start', 'POST', { challenge: randomCredential(), redirectUri: 'https://evil.example' })).status).toBe(400);
  expect((await call('/v1/auth/start', 'POST', { challenge: 'x'.repeat(5000) })).status).toBe(400);
  for (const changed of [{ TOKEN_ENCRYPTION_KEY: 'bad-key' }, { TOKEN_ENCRYPTION_KEY_ID: '' }, { NOTION_OAUTH_CALLBACK: 'https://evil.example/other' }]) {
    expect((await worker.fetch(request('/v1/auth/start','POST',{challenge:randomCredential()}),{...bindings,...changed})).status).toBe(503);
  }
  expect(outgoing).not.toHaveBeenCalled();
});
it('allows exact-origin preflight and never allows wildcard CORS or raw-token routes', async () => {
  const response = await call('/v1/auth/session', 'OPTIONS');
  expect(response.status).toBe(204); expect(response.headers.get('Access-Control-Allow-Origin')).toBe(bindings.EXTENSION_ORIGIN);
  expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, DELETE');
  for (const path of ['/token', '/v1/auth/token', '/v1/auth/refresh']) expect((await call(path, 'GET')).status).toBe(404);
});
it('limits concurrent login starts transactionally', async () => {
  const responses = await Promise.all(Array.from({length:11},()=>call('/v1/auth/start','POST',{challenge:randomCredential()})));
  expect(responses.filter(r=>r.status===200)).toHaveLength(10);
  expect(responses.filter(r=>r.status===429)).toHaveLength(1);
});
it('rejects tampered, expired and replayed state before exchanging any code', async () => {
  const outgoing = mockProvider(); const flow = await begin();
  expect((await callback(randomCredential())).status).toBe(400);
  await bindings.AUTH_DB.prepare('UPDATE oauth_attempts SET expires_at=?').bind(Date.now()-1).run();
  expect((await callback(flow.state)).status).toBe(400); expect(outgoing).not.toHaveBeenCalled();
  const fresh = await begin(); const responses = await Promise.all([callback(fresh.state), callback(fresh.state)]);
  expect(responses.map(r=>r.status).sort()).toEqual([302,400]); expect(outgoing).toHaveBeenCalledTimes(1);
});
it('provider denial consumes state safely without a session or upstream call', async () => {
  const outgoing = mockProvider(); const flow = await begin();
  const response = await callback(flow.state, 'error=access_denied&error_description=secret-marker');
  expect(response.status).toBe(302); expect(response.headers.get('Location')).not.toContain('secret-marker');
  expect(new URL(response.headers.get('Location')!).hash).toContain('error=access_denied');
  expect((await callback(flow.state)).status).toBe(400); expect(outgoing).not.toHaveBeenCalled();
  expect((await bindings.AUTH_DB.prepare('SELECT COUNT(*) AS n FROM sessions').first())?.n).toBe(0);
});
it('refuses bot/malformed identity and provider errors without leaking their contents', async () => {
  const outgoing = mockProvider({ ...provider, owner: { type:'workspace',workspace:true } });
  const first = await begin(); const bad = await callback(first.state); expect(bad.status).toBe(401);
  expect(await bad.text()).not.toContain('synthetic-provider');
  outgoing.mockImplementation(async()=>new Response('secret-marker-provider-error',{status:400}));
  const second = await begin(); const error = await callback(second.state); expect(error.status).toBe(401);
  expect(await error.text()).not.toContain('secret-marker');
  expect((await bindings.AUTH_DB.prepare('SELECT COUNT(*) AS n FROM handoffs').first())?.n).toBe(0);
});
it('wrong verifier cannot consume a handoff; concurrent correct redemption issues one session', async () => {
  mockProvider(); const flow = await ready();
  expect((await complete({...flow,verifier:randomCredential()})).status).toBe(400);
  const responses = await Promise.all([complete(flow),complete(flow)]);
  expect(responses.map(r=>r.status).sort()).toEqual([200,400]);
  expect((await complete(flow)).status).toBe(400);
  expect((await bindings.AUTH_DB.prepare('SELECT COUNT(*) AS n FROM sessions').first())?.n).toBe(1);
});
it('expired handoffs cannot mint a bearer', async () => {
  mockProvider(); const flow = await ready();
  await bindings.AUTH_DB.prepare('UPDATE handoffs SET expires_at=?').bind(Date.now()-1).run();
  expect((await complete(flow)).status).toBe(400);
});
it('failed completion persistence rolls back connection/session and leaves a safe retry', async () => {
  mockProvider(); const flow = await ready();
  await bindings.AUTH_DB.exec("CREATE TRIGGER fail_session BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT,'synthetic-storage-secret'); END;");
  try {
    const response = await complete(flow); expect(response.status).toBe(503); expect(await response.text()).not.toContain('synthetic-storage-secret');
    expect((await bindings.AUTH_DB.prepare('SELECT COUNT(*) AS n FROM connections').first())?.n).toBe(0);
    expect((await bindings.AUTH_DB.prepare('SELECT consumed_by FROM handoffs').first())?.consumed_by).toBeNull();
  } finally { await bindings.AUTH_DB.exec('DROP TRIGGER fail_session;'); }
  expect((await complete(flow)).status).toBe(200);
});
it('callback persistence failure cannot replay a provider code or issue a session', async () => {
  const outgoing=mockProvider();const flow=await begin();
  await bindings.AUTH_DB.exec("CREATE TRIGGER fail_handoff BEFORE INSERT ON handoffs BEGIN SELECT RAISE(ABORT,'synthetic-storage-secret'); END;");
  try { const response=await callback(flow.state);expect(response.status).toBe(503);expect(await response.text()).not.toContain('synthetic-storage-secret'); }
  finally { await bindings.AUTH_DB.exec('DROP TRIGGER fail_handoff;'); }
  expect((await callback(flow.state)).status).toBe(400);expect(outgoing).toHaveBeenCalledTimes(1);
  expect((await bindings.AUTH_DB.prepare('SELECT COUNT(*) AS n FROM sessions').first())?.n).toBe(0);
});
it('sliding inactivity expiry rejects a send until same-person reconnect and invalidates the old generation', async () => {
  mockProvider(); const value = await login();
  await bindings.AUTH_DB.prepare('UPDATE sessions SET expires_at=?').bind(Date.now()+60_000).run();
  expect((await call('/v1/auth/session','GET',undefined,value.credential)).status).toBe(200);
  const row=await bindings.AUTH_DB.prepare('SELECT expires_at FROM sessions WHERE credential_hash=?').bind(await sessionKey(value.credential)).first<{expires_at:number}>();
  expect(row!.expires_at).toBeGreaterThan(Date.now()+INACTIVITY_MS-2000);
  await bindings.AUTH_DB.prepare('UPDATE sessions SET expires_at=?').bind(Date.now()-1).run();
  expect((await call('/v1/auth/session','GET',undefined,value.credential)).status).toBe(401);
  const flow=await ready(value.credential);const response=await complete(flow);expect(response.status).toBe(200);
  const next=await response.json() as {credential:string};
  expect((await call('/v1/auth/session','GET',undefined,value.credential)).status).toBe(401);
  expect((await call('/v1/auth/session','GET',undefined,next.credential)).status).toBe(200);
});
it('reconnect rejects a different provider person without replacing the current identity', async () => {
  const outgoing=mockProvider();const value=await login();const flow=await begin(value.credential);
  outgoing.mockImplementation(async()=>Response.json({...provider,owner:{type:'user',user:{id:'88888888-8888-4888-8888-888888888888',type:'person',name:'Other person'}}}));
  expect((await callback(flow.state)).status).toBe(401);
  expect((await call('/v1/auth/session','GET',undefined,value.credential)).status).toBe(200);
});
it('disconnect immediately revokes local authorization and clears the unused encrypted pair', async () => {
  mockProvider();const value=await login();
  expect((await call('/v1/auth/session','DELETE',undefined,value.credential)).status).toBe(200);
  expect((await call('/v1/auth/session','GET',undefined,value.credential)).status).toBe(401);
  expect((await bindings.AUTH_DB.prepare('SELECT token_pair,status FROM connections').first())).toMatchObject({token_pair:null,status:'reconnect'});
});
it('AES-GCM detects wrong key, context, version and ciphertext tampering', async () => {
  const encrypted=await encryptTokens(provider,'connection:generation',bindings);
  expect(await decryptTokens(encrypted,'connection:generation',bindings)).toEqual({access_token:provider.access_token,refresh_token:provider.refresh_token});
  for(const [value,context,config] of [
    [encrypted,'other:generation',bindings],
    [encrypted,'connection:generation',{...bindings,TOKEN_ENCRYPTION_KEY:randomCredential()}],
    [encrypted,'connection:generation',{...bindings,TOKEN_ENCRYPTION_KEY_ID:'test-v2'}],
    [JSON.stringify({...JSON.parse(encrypted),v:2}),'connection:generation',bindings],
    [JSON.stringify({...JSON.parse(encrypted),ciphertext:'AAAA'}),'connection:generation',bindings],
  ] as const) await expect(decryptTokens(value,context,config)).rejects.toThrow();
});
it('serializes refresh and atomically persists the rotated pair before returning access', async () => {
  const outgoing=mockProvider();const value=await login();const session=await authenticated(value.credential);
  let release!:(response:Response)=>void;let started!:()=>void;
  const reached=new Promise<void>(resolve=>{started=resolve;});
  outgoing.mockImplementation(()=>{started();return new Promise<Response>(resolve=>{release=resolve;});});
  const first=refreshNotionToken(bindings,session);await reached;
  await expect(refreshNotionToken(bindings,session)).rejects.toMatchObject({status:503});
  release(Response.json({access_token:'rotated-access',refresh_token:'rotated-refresh'}));
  expect(await first).toBe('rotated-access');expect(outgoing).toHaveBeenCalledTimes(2);
  const row=await bindings.AUTH_DB.prepare('SELECT token_pair,refresh_lease FROM connections').first<{token_pair:string;refresh_lease:null}>();
  expect(row!.refresh_lease).toBeNull();
  expect(await decryptTokens(row!.token_pair,`${session.connectionId}:${session.generation}`,bindings)).toEqual({access_token:'rotated-access',refresh_token:'rotated-refresh'});
});
it('an uncertain refresh outcome requires reconnect and never retries the old refresh token', async () => {
  const outgoing=mockProvider();const value=await login();const session=await authenticated(value.credential);
  outgoing.mockRejectedValue(Error('secret-marker-network-timeout'));
  await expect(refreshNotionToken(bindings,session)).rejects.toMatchObject({status:401});
  await expect(refreshNotionToken(bindings,session)).rejects.toMatchObject({status:401});
  expect(outgoing).toHaveBeenCalledTimes(2);
  expect((await call('/v1/auth/session','GET',undefined,value.credential)).status).toBe(401);
});
it('failed persistence after provider rotation blocks the connection rather than reusing the old pair', async () => {
  const outgoing=mockProvider();const value=await login();const session=await authenticated(value.credential);
  outgoing.mockImplementation(async()=>Response.json({access_token:'rotated-access',refresh_token:'rotated-refresh'}));
  await bindings.AUTH_DB.exec("CREATE TRIGGER fail_rotation BEFORE UPDATE ON connections WHEN NEW.token_pair IS NOT NULL AND OLD.refresh_lease IS NOT NULL AND NEW.refresh_lease IS NULL BEGIN SELECT RAISE(ABORT,'synthetic-storage-secret'); END;");
  try {await expect(refreshNotionToken(bindings,session)).rejects.toMatchObject({status:401});}
  finally {await bindings.AUTH_DB.exec('DROP TRIGGER fail_rotation;');}
  expect((await bindings.AUTH_DB.prepare('SELECT status,token_pair FROM connections').first())).toMatchObject({status:'reconnect',token_pair:null});
});
it('a stale refresh lease after worker interruption requires reconnect without a provider call', async () => {
  const outgoing=mockProvider();const value=await login();const session=await authenticated(value.credential);
  await bindings.AUTH_DB.prepare('UPDATE connections SET refresh_lease=?,refresh_started=?').bind('interrupted',Date.now()-20_000).run();
  await expect(refreshNotionToken(bindings,session)).rejects.toMatchObject({status:401});expect(outgoing).toHaveBeenCalledTimes(1);
});
it('disconnect during provider refresh cannot resurrect or return credentials', async () => {
  const outgoing=mockProvider();const value=await login();const session=await authenticated(value.credential);
  let release!:(response:Response)=>void;let started!:()=>void;const reached=new Promise<void>(resolve=>{started=resolve;});
  outgoing.mockImplementation(()=>{started();return new Promise<Response>(resolve=>{release=resolve;});});
  const pending=refreshNotionToken(bindings,session);const rejected=expect(pending).rejects.toMatchObject({status:401});await reached;
  expect((await call('/v1/auth/session','DELETE',undefined,value.credential)).status).toBe(200);
  release(Response.json({access_token:'rotated-access',refresh_token:'rotated-refresh'}));await rejected;
  expect((await call('/v1/auth/session','GET',undefined,value.credential)).status).toBe(401);
});
it('provider timeout consumes the callback state and returns a secret-safe failure', async () => {
  const outgoing=mockProvider();outgoing.mockRejectedValue(Error('synthetic-provider-secret-timeout'));
  const flow=await begin();const response=await callback(flow.state);
  expect(response.status).toBe(503);expect(await response.text()).not.toContain('synthetic-provider-secret');
  expect((await callback(flow.state)).status).toBe(400);expect(outgoing).toHaveBeenCalledTimes(1);
});
it('reconnect during an old refresh preserves the new generation and rejects the old result', async () => {
  const outgoing=mockProvider();const value=await login();const session=await authenticated(value.credential);
  let release!:(response:Response)=>void;let started!:()=>void;const reached=new Promise<void>(resolve=>{started=resolve;});
  outgoing.mockImplementationOnce(()=>{started();return new Promise<Response>(resolve=>{release=resolve;});});
  const pending=refreshNotionToken(bindings,session);const rejected=expect(pending).rejects.toMatchObject({status:401});await reached;
  const flow=await ready(value.credential);const next=await complete(flow);expect(next.status).toBe(200);
  const nextValue=await next.json() as {credential:string};
  release(Response.json({access_token:'obsolete-access',refresh_token:'obsolete-refresh'}));await rejected;
  expect((await call('/v1/auth/session','GET',undefined,nextValue.credential)).status).toBe(200);
  const current=await authenticated(nextValue.credential);
  const row=await bindings.AUTH_DB.prepare('SELECT token_pair FROM connections').first<{token_pair:string}>();
  expect(await decryptTokens(row!.token_pair,`${current.connectionId}:${current.generation}`,bindings)).toEqual({access_token:provider.access_token,refresh_token:provider.refresh_token});
});
