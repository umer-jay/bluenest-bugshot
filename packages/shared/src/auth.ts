import { z } from 'zod';
export const credentialSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const identitySchema = z.strictObject({
  workspaceId: z.uuid(),
  notionUserId: z.uuid(),
  workspaceName: z.string().max(200),
  personName: z.string().max(200),
});
export type Identity = z.infer<typeof identitySchema>;
export const connectionSchema = z.strictObject({
  credential: credentialSchema,
  session: identitySchema,
});
export const pendingLoginSchema = z.strictObject({
  verifier: credentialSchema,
  state: credentialSchema,
  expiresAt: z.number(),
  handoff: credentialSchema.optional(),
  expected: identitySchema.optional(),
});
export const startReplySchema = z.strictObject({
  ok: z.literal(true),
  authorizationUrl: z.url(),
});
export const completeReplySchema = connectionSchema.extend({
  ok: z.literal(true),
});
export const sessionReplySchema = z.strictObject({
  ok: z.literal(true),
  session: identitySchema,
});
export const proofConfigSchema = z.strictObject({
  dataSourceId: z.uuid(),
  project: z.string().min(1).max(100),
});
export const proofOutputConfigSchema = proofConfigSchema.extend({ outputVersion: z.literal(2), directSendVersion:z.literal(1).optional() });
export const captureSchema = z.strictObject({
  capturedAt: z.iso.datetime({ offset: true }),
  timezone: z.string().min(1).max(100),
  browser: z.string().min(1).max(200),
  os: z.string().min(1).max(100),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  pixelRatio: z.number().positive().max(10),
  locale: z.string().max(100),
});
export type Capture = z.infer<typeof captureSchema>;
export const assetReplySchema = z.strictObject({
  ok: z.literal(true),
  assetId: z.uuid(),
  bytes: z.number().int().positive(),
  digest: credentialSchema,
});
export function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
export const randomOpaque = () =>
  base64url(crypto.getRandomValues(new Uint8Array(32)));
export async function sha256(
  value: string | Uint8Array<ArrayBuffer>,
): Promise<string> {
  const bytes =
    typeof value === 'string' ? new TextEncoder().encode(value) : value;
  return base64url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  );
}
export const samePerson = (a: Identity, b: Identity) =>
  a.workspaceId === b.workspaceId && a.notionUserId === b.notionUserId;
