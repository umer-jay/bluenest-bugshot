import { NotionFailure } from '@chirp/shared/notion';
import { decryptTokens } from './auth-crypto';
import { refreshNotionToken, AuthFailure } from './auth';
import type { Env, Session } from './session';
export { NotionFailure } from '@chirp/shared/notion';
export function tokenReader(env: Env, session: Session): () => Promise<string> {
  // Request-local only. Authorization remains a fresh primary-D1 read after every queue wait.
  let cached: { envelope: string; key: string; keyId: string; access: string } | undefined;
  return async () => {
    const row = await env.AUTH_DB.prepare(
      `SELECT c.token_pair,c.refresh_lease FROM connections c JOIN sessions s
      ON s.connection_id=c.id AND s.generation=c.generation WHERE c.id=? AND c.generation=?
      AND s.credential_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND c.status='active'`,
    )
      .bind(
        session.connectionId,
        session.generation,
        session.credentialHash,
        Date.now(),
      )
      .first<{ token_pair: string; refresh_lease: string | null }>();
    if (!row)
      throw new AuthFailure(
        401,
        'RECONNECT_REQUIRED',
        'Reconnect to Notion. Your screenshot is saved.',
      );
    if (row.refresh_lease) throw new NotionFailure(503);
    try {
      if (cached?.envelope === row.token_pair && cached.key === env.TOKEN_ENCRYPTION_KEY &&
          cached.keyId === env.TOKEN_ENCRYPTION_KEY_ID) return cached.access;
      const pair = await decryptTokens(row.token_pair, `${session.connectionId}:${session.generation}`, env);
      cached = { envelope: row.token_pair, key: env.TOKEN_ENCRYPTION_KEY,
        keyId: env.TOKEN_ENCRYPTION_KEY_ID, access: pair.access_token };
      return pair.access_token;
    } catch {
      throw new AuthFailure(
        401,
        'RECONNECT_REQUIRED',
        'Reconnect to Notion. Your screenshot is saved.',
      );
    }
  };
}
export async function queue(env: Env): Promise<void> {
  const now = Date.now();
  const row = await env.AUTH_DB.prepare(
    `INSERT INTO notion_queue(integration_id,next_at) VALUES(?,?)
    ON CONFLICT(integration_id) DO UPDATE SET next_at=MAX(next_at,?)+400 WHERE next_at<? RETURNING next_at-400 AS slot`,
  )
    .bind(env.NOTION_CLIENT_ID, now + 400, now, now + 5000)
    .first<{ slot: number }>();
  if (!row) throw new NotionFailure(429);
  const delay = Math.max(0, row.slot - Date.now());
  if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
}
export type { NotionClient } from '@chirp/shared/notion';
import type { NotionClient } from '@chirp/shared/notion';

// Construct once per incoming upload/send, never at module scope or across sessions/requests.
export function createNotionClient(env: Env, session: Session): NotionClient {
  const readToken = tokenReader(env, session);
  return (path, method = 'GET', body) => notionRequest(env, session, path, method, body, readToken);
}
export function notion(env: Env, session: Session, path: string, method = 'GET', body?: object | FormData): Promise<unknown> {
  return createNotionClient(env, session)(path, method, body);
}
async function notionRequest(
  env: Env,
  session: Session,
  path: string,
  method: string,
  body: object | FormData | undefined,
  readToken: () => Promise<string>,
): Promise<unknown> {
  const receiptLookup=method==='POST'&&/^\/data_sources\/[a-fA-F0-9-]{36}\/query\?filter_properties=Reported%20by&filter_properties=Chirp%20ID$/.test(path);
  const peopleList = method === 'GET' && /^\/users\?page_size=100(?:&start_cursor=[A-Za-z0-9%_.!~*'()-]+)?$/.test(path) && path.length<=1100;
  if (
    !receiptLookup && !(path==='/search'&&method==='POST') && !peopleList && !/^\/(?:data_sources|file_uploads|pages|users)(?:\/[a-fA-F0-9-]{36})?(?:\/(?:query|send|complete))?$/.test(
      path,
    )
  )
    throw new NotionFailure(400);
  async function run() {
    await queue(env);
    // Re-check after the queue wait; logout/reconnect must stop this generation before an upload/create.
    const access = await readToken();
    const form = body instanceof FormData;
    try {
      return await fetch('https://api.notion.com/v1' + path, {
        method,
        redirect: 'error',
        signal: AbortSignal.timeout(10_000),
        headers: {
          Authorization: `Bearer ${access}`,
          'Notion-Version': '2026-12-01',
          ...(!form && body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: form ? body : JSON.stringify(body) } : {}),
      });
    } catch {
      throw new NotionFailure(503, true);
    }
  }
  let response = await run();
  if (response.status === 401) {
    await response.body?.cancel();
    await refreshNotionToken(env, session);
    response = await run();
  }
  if (response.status === 429) {
    const header = response.headers.get('Retry-After');
    const seconds =
      header && /^\d+(?:\.\d+)?$/.test(header)
        ? Number(header)
        : header
          ? Math.max(0, (Date.parse(header) - Date.now()) / 1000)
          : 1;
    const delay = Number.isFinite(seconds) ? Math.max(1, seconds) * 1000 : 1000;
    await env.AUTH_DB.prepare(
      'UPDATE notion_queue SET next_at=MAX(next_at,?) WHERE integration_id=?',
    )
      .bind(Date.now() + delay, env.NOTION_CLIENT_ID)
      .run();
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new NotionFailure(response.status, response.status >= 500);
  }
  // API metadata is bounded even on trusted upstreams; never buffer arbitrary signed downloads.
  if (!response.body) throw new NotionFailure(502, true);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024 * 1024) {
        await reader.cancel();
        throw new NotionFailure(502, true);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new NotionFailure(502, true);
  }
}
