import { z } from 'zod';
import { proofConfigSchema } from './auth';
export const assigneeSchema = z.uuid();
export const deadlineSchema = z.iso.date();
export const cursorSchema = z.string().min(1).max(256).regex(/^[\x21-\x7e]+$/);
export const proofFieldOptionsSchema = proofConfigSchema.extend({
  fieldVersion: z.literal(1),
  editable: z.array(z.enum(['deadline', 'assignee'])).max(2),
  people: z.array(z.strictObject({ id: z.uuid(), name: z.string().min(1).max(200) })).max(100),
  nextCursor: cursorSchema.nullable(),
});
export type ProofFieldOptions = z.infer<typeof proofFieldOptionsSchema>;
