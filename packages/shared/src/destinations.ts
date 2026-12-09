import { z } from 'zod';
import { cursorSchema, proofFieldOptionsSchema } from './fields';
export const selectedDestinationSchema=z.strictObject({dataSourceId:z.uuid(),project:z.string().trim().min(1).max(100)});
export const destinationInfoSchema=z.strictObject({
  destinationVersion:z.literal(1),id:z.uuid(),name:z.string().min(1).max(200),
  projects:z.array(z.string().min(1).max(100)).max(100),
  editable:z.array(z.enum(['priority','deadline','assignee'])).max(3),
  issues:z.array(z.string().max(300)).max(30),statusType:z.enum(['select','status']).nullable(),
});
export type DestinationInfo=z.infer<typeof destinationInfoSchema>;
export const destinationPageSchema=z.strictObject({destinationVersion:z.literal(1),destinations:z.array(destinationInfoSchema).max(100),nextCursor:cursorSchema.nullable()});
export const destinationFieldsSchema=destinationInfoSchema.extend({people:proofFieldOptionsSchema.shape.people,nextCursor:cursorSchema.nullable()});
