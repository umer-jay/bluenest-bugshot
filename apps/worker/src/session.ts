import type { D1Database } from '@cloudflare/workers-types';
import type { KeyConfig } from './auth-crypto';
import { digest } from './auth-crypto';
export interface Env extends KeyConfig {
  AUTH_DB: D1Database;
  SCREENSHOT_SEND_ENABLED?: string;
  DIRECT_NOTION_PROOF_ENABLED?: string;
  DIRECT_SEND_ENABLED?: string;
  // Preparation only. All four values must be explicitly configured after scope approval.
  SLACK_DIRECTORY_ENABLED?: string;
  SLACK_NOTION_WORKSPACE_ID?: string;
  SLACK_TEAM_ID?: string;
  SLACK_BOT_TOKEN?: string;
  PROOF_DATA_SOURCE_ID?: string;
  PROOF_WORKSPACE_ID?: string;
  PROOF_PROJECT?: string;
  EXTENSION_ORIGIN: string;
  NOTION_CLIENT_ID: string;
  NOTION_CLIENT_SECRET: string;
  NOTION_OAUTH_CALLBACK: string;
}
export interface Session {
  connectionId: string;
  generation: string;
  workspaceId: string;
  notionUserId: string;
  workspaceName: string;
  personName: string;
  credentialHash: string;
}
export const INACTIVITY_MS = 30 * 24 * 60 * 60 * 1000;
export const bearer = (request: Request) => request.headers.get('Authorization')?.match(/^Bearer ([a-zA-Z0-9_-]{43})$/)?.[1];
export const sessionKey = digest;
// Primary D1 queries only: no cached KV or read replicas on the authorization path.
export async function authenticate(request: Request, env: Env): Promise<Session | null> {
  const credential = bearer(request);
  if (!credential) return null;
  const hash = await sessionKey(credential); const now = Date.now();
  const updated = await env.AUTH_DB.prepare(`UPDATE sessions SET last_used_at=?, expires_at=?
    WHERE credential_hash=? AND revoked_at IS NULL AND expires_at>?
    AND EXISTS (SELECT 1 FROM connections c WHERE c.id=sessions.connection_id
      AND c.generation=sessions.generation AND c.status='active') RETURNING connection_id`)
    .bind(now, now + INACTIVITY_MS, hash, now).first();
  if (!updated) return null;
  return env.AUTH_DB.prepare(`SELECT c.id AS connectionId, c.generation,
    c.workspace_id AS workspaceId, c.notion_user_id AS notionUserId,
    c.workspace_name AS workspaceName, c.person_name AS personName, s.credential_hash AS credentialHash
    FROM sessions s JOIN connections c ON c.id=s.connection_id AND c.generation=s.generation
    WHERE s.credential_hash=? AND s.revoked_at IS NULL AND c.status='active'`).bind(hash).first<Session>();
}
