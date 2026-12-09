import { z } from 'zod';
import { captureSchema } from './auth';
import { attachmentListSchema } from './attachments';
import { deadlineSchema } from './fields';

const id = z.string().regex(/^[a-zA-Z0-9_-]{16,32}$/);
const nonempty = z.string().trim().min(1);
const httpUrl = z.string().max(2000).url().refine(value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
});

// Transport envelope only; this is not SPEC §5's full chirp-context.json schema.
export const pngReferenceSchema = z.strictObject({ assetId: z.uuid(), contentType: z.literal('image/png'), bytes: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) });
const screenshotFields = {
  chirpId: id,
  destinationVersion: z.literal(1).optional(),
  destination: z.strictObject({ dataSourceId: z.uuid(), project: nonempty }),
  title: nonempty,
  description: z.string(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  deadline: deadlineSchema.optional(),
  assigneeId: z.uuid().optional(),
  page: z.strictObject({ url: httpUrl, title: z.string() }),
  capture: captureSchema.optional(),
  screenshot: pngReferenceSchema,
  attachments:attachmentListSchema.optional(),
};
export const sendRequestSchema = z.discriminatedUnion('transportVersion', [
  z.strictObject({ transportVersion: z.literal(1), ...screenshotFields }),
  z.strictObject({ transportVersion: z.literal(2), ...screenshotFields,
    originalScreenshot: pngReferenceSchema.extend({ privacyRedacted: z.boolean() }),
  }).refine(v => v.screenshot.assetId !== v.originalScreenshot.assetId, { message:'The two image roles must use distinct asset IDs.' }),
]).superRefine((value,ctx)=>{const media=new Set([value.screenshot.assetId,...(value.transportVersion===2?[value.originalScreenshot.assetId]:[])]);if(value.attachments?.some(file=>media.has(file.assetId)))ctx.addIssue({code:'custom',message:'Attachments must use IDs distinct from screenshot roles.'});});
export type SendRequest = z.infer<typeof sendRequestSchema>;

export const sendErrorSchema = z.strictObject({
  code: z.enum(['RECONNECT_REQUIRED', 'INVALID_REQUEST', 'PAYLOAD_TOO_LARGE', 'ORIGIN_DENIED', 'UNAVAILABLE']),
  message: nonempty,
  retryable: z.boolean(),
});
export type SendError = z.infer<typeof sendErrorSchema>;
export const sendResultSchema = z.discriminatedUnion('ok', [
  z.strictObject({ ok: z.literal(true), chirpId: id, pageUrl: z.url().refine(value => {
    try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && (url.hostname === 'www.notion.so' || url.hostname === 'notion.so' || url.hostname === 'app.notion.com'); } catch { return false; }
  }) }),
  z.strictObject({ ok: z.literal(false), error: sendErrorSchema }),
]);
export type SendResult = z.infer<typeof sendResultSchema>;

export const draftSchema = z.strictObject({
  request: sendRequestSchema,
  localMediaKey: z.uuid(),
  annotations: z.array(z.json()),
  capturedContext: z.json(),
  state: z.enum(['draft', 'sending', 'failed', 'sent']),
  error: sendErrorSchema.optional(),
  pageUrl: z.string().optional(),
});
export type ScreenshotDraft = z.infer<typeof draftSchema>;
