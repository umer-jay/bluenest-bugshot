import { z } from 'zod';
import { selectedDestinationSchema } from './destinations';
import { domainSchema,pathPrefixSchema,siteMappingSchema } from './site-mappings';
export const slackTeamIdSchema=z.string().regex(/^T[A-Z0-9]{1,63}$/);
export const slackCursorSchema=z.string().max(1024).refine(v=>!/[\x00-\x20\x7f]/.test(v));
export const slackChannelSchema=z.strictObject({id:z.string().regex(/^C[A-Z0-9]{1,63}$/),name:z.string().min(1).max(80)});
export const slackDirectoryPageSchema=z.strictObject({teamId:slackTeamIdSchema,channels:z.array(slackChannelSchema).max(100),nextCursor:slackCursorSchema});
export const slackMappingSchema=z.strictObject({teamId:slackTeamIdSchema,channel:slackChannelSchema,enabled:z.boolean().default(true)});
export type SlackMapping=z.infer<typeof slackMappingSchema>;
export const slackMappingWriteSchema=z.strictObject({domain:domainSchema,pathPrefix:pathPrefixSchema,expectedRevision:z.number().int().positive().max(Number.MAX_SAFE_INTEGER),slack:slackMappingSchema.nullable()});
// Separate contract: never add Slack properties to the strict legacy v1 catalog.
export const slackMappingCatalogSchema=z.strictObject({version:z.literal(2),workspaceId:z.uuid(),mappings:z.array(siteMappingSchema.extend({slack:slackMappingSchema.nullable()})).max(200)});

// Local draft metadata only; never added to the Phase1 Notion send envelope.
export const slackReportPreferenceSchema=slackMappingSchema.extend({enabled:z.boolean(),destination:selectedDestinationSchema});
export type SlackReportPreference=z.infer<typeof slackReportPreferenceSchema>;
