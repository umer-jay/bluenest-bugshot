import { env } from 'cloudflare:workers';
import { applyD1Migrations, type D1Migration } from 'cloudflare:test';
import { beforeAll, beforeEach, vi } from 'vitest';
import type { Env } from '../src/session';
import { sessionKey, INACTIVITY_MS } from '../src/session';
import worker from '../src/index';
export const bindings = env as unknown as Env & { AUTH_MIGRATIONS: D1Migration[] };
export const credential = 'a'.repeat(43);
export const personId = '44444444-4444-4444-8444-444444444444';
export const workspaceId = '55555555-5555-4555-8555-555555555555';
export const connectionId = '33333333-3333-4333-8333-333333333333';
export const generation = '66666666-6666-4666-8666-666666666666';
export function databaseHooks() {
  beforeAll(async () => { await applyD1Migrations(bindings.AUTH_DB, bindings.AUTH_MIGRATIONS); });
  beforeEach(async () => {
    vi.restoreAllMocks();
    const objects=await bindings.MEDIA.list();
    if(objects.objects.length)await bindings.MEDIA.delete(objects.objects.map(object=>object.key));
    await bindings.AUTH_DB.batch(['chirp_sends','screenshot_assets','notion_queue','sessions','connections','handoffs','oauth_attempts','login_limits'].map(table => bindings.AUTH_DB.prepare(`DELETE FROM ${table}`)));
  });
}
export async function seedSession(expiresAt = Date.now() + INACTIVITY_MS) {
  await bindings.AUTH_DB.prepare(`INSERT INTO connections(id,workspace_id,notion_user_id,workspace_name,person_name,generation,status)
    VALUES(?,?,?,'Test workspace','Test person',?,'active')`).bind(connectionId, workspaceId, personId, generation).run();
  await bindings.AUTH_DB.prepare(`INSERT INTO sessions(credential_hash,connection_id,generation,last_used_at,expires_at) VALUES(?,?,?,?,?)`)
    .bind(await sessionKey(credential), connectionId, generation, Date.now(), expiresAt).run();
}
export const request = (path: string, method = 'POST', body?: unknown, auth?: string, extra: Record<string,string> = {}) =>
  new Request(`https://local.test${path}`, { method, headers: { Origin: bindings.EXTENSION_ORIGIN, 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}), ...extra }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
export const call = (path: string, method = 'POST', body?: unknown, auth?: string) => worker.fetch(request(path, method, body, auth), bindings);
