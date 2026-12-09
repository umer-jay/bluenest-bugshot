import { AuthFailure } from './auth';
import { queue, tokenReader } from './notion';
import { proofDestination } from './screenshot-send';
import type { Env, Session } from './session';

// Deliberate, staging-only credential-boundary experiment. Disabled in checked-in deployments.
// This exports the user's full provider access token, NOT a scoped upload capability. Never use
// in production without the separate credential/revocation/spec review recorded in the proof.
export async function directProofAccess(request: Request, env: Env, session: Session, headers: Headers) {
  if (env.DIRECT_NOTION_PROOF_ENABLED !== '1')
    throw new AuthFailure(404, 'INVALID_REQUEST', 'Direct sending research is disabled.');
  if (request.headers.get('Origin') !== env.EXTENSION_ORIGIN)
    throw new AuthFailure(403, 'ORIGIN_DENIED', 'An extension origin is required.');
  if (new URL(request.url).search)
    throw new AuthFailure(400, 'INVALID_REQUEST', 'This route takes no input.');
  // Network POSTs can expose an empty stream even without a body. Reject bytes, not stream presence.
  if (request.body) {
    const reader = request.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value.byteLength) {
          await reader.cancel();
          throw new AuthFailure(400, 'INVALID_REQUEST', 'This route takes no input.');
        }
      }
    } finally { reader.releaseLock(); }
  }
  const destination = proofDestination(env, session);
  // Preserve the integration-wide rate queue. Check primary revocation/generation AFTER waiting.
  await queue(env);
  const accessToken = await tokenReader(env, session)();
  headers.set('Cache-Control', 'no-store');
  headers.set('Pragma', 'no-cache');
  return Response.json({
    version: 1, accessToken,
    workspaceId: session.workspaceId, notionUserId: session.notionUserId,
    dataSourceId: destination.dataSourceId, project: destination.project,
  }, { headers });
}
