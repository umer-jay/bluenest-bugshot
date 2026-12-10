import { mappingWriteSchema,type SiteMapping } from '@chirp/shared/site-mappings';
import { slackCursorSchema,slackTeamIdSchema,slackDirectoryPageSchema,slackMappingCatalogSchema,slackMappingWriteSchema } from '@chirp/shared/slack';
import type { SlackSetupFailure } from './slack-setup';
import { z } from 'zod';
import { cursorSchema } from '@chirp/shared/fields';
import { createDatabaseSchema,projectNameSchema,type SetupReview } from '@chirp/shared/setup';
import { selectedDestinationSchema,destinationPageSchema } from '@chirp/shared/destinations';
import type { Identity } from '@chirp/shared/auth';
const source=z.uuid();
const expected=z.strictObject({workspaceId:z.uuid(),notionUserId:z.uuid()});
export const settingsMessageSchema=z.discriminatedUnion('type',[
 z.strictObject({type:z.literal('SETTINGS_STATUS')}),
 z.strictObject({type:z.literal('SETTINGS_SLACK_CHANNELS'),expected,cursor:slackCursorSchema.optional(),teamId:slackTeamIdSchema.optional()}),
 z.strictObject({type:z.literal('SETTINGS_SLACK_MAPPINGS'),expected,teamId:slackTeamIdSchema}),
 z.strictObject({type:z.literal('SETTINGS_SLACK_MAPPING_WRITE'),expected,teamId:slackTeamIdSchema,input:slackMappingWriteSchema}),
 z.strictObject({type:z.literal('SETTINGS_MAPPINGS'),expected}),
 z.strictObject({type:z.literal('SETTINGS_MAPPING_WRITE'),expected,input:mappingWriteSchema}),
 z.strictObject({type:z.literal('SETTINGS_CONNECT')}),
 z.strictObject({type:z.literal('SETTINGS_DISCONNECT'),expected}),
 z.strictObject({type:z.literal('SETTINGS_DATABASES'),cursor:cursorSchema.optional()}),
 z.strictObject({type:z.literal('SETTINGS_PAGES'),cursor:cursorSchema.optional()}),
 z.strictObject({type:z.literal('SETTINGS_INSPECT'),dataSourceId:source}),
 z.strictObject({type:z.literal('SETTINGS_REPAIR'),expected,dataSourceId:source,fingerprint:z.string().regex(/^[A-Za-z0-9_-]{43}$/),project:projectNameSchema}),
 z.strictObject({type:z.literal('SETTINGS_SELECT'),expected,destination:selectedDestinationSchema}),
 z.strictObject({type:z.literal('SETTINGS_CREATE'),expected,input:createDatabaseSchema}),
]);
export type SettingsMessage=z.infer<typeof settingsMessageSchema>;
type WithoutExpected<T>=T extends unknown?Omit<T,'expected'>:never;
export type SettingsAction=WithoutExpected<SettingsMessage>;
export interface Creation extends z.infer<typeof createDatabaseSchema>{state:'prepared'|'creating'|'uncertain'|'created'|'ready'|'resolved';databaseId?:string|undefined;dataSourceId?:string|undefined}
export interface SettingsView {session:Identity|null;selected:{dataSourceId:string;project:string}|null;creation:Creation|null}
export interface SettingsResult {slackChannels?:z.infer<typeof slackDirectoryPageSchema>;slackMappings?:z.infer<typeof slackMappingCatalogSchema>;slackErrorCode?:SlackSetupFailure['code'];retryAfterSeconds?:number;mappings?:SiteMapping[];ok:boolean;message?:string;view?:SettingsView;catalog?:z.infer<typeof destinationPageSchema>;parents?:{pages:{id:string;name:string}[];nextCursor:string|null};review?:SetupReview}
