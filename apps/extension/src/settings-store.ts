import { browser } from 'wxt/browser';
import { z } from 'zod';
import type { Identity } from '@chirp/shared/auth';
import { selectedDestinationSchema } from '@chirp/shared/destinations';
import { createDatabaseSchema } from '@chirp/shared/setup';
const key=(kind:string,i:Identity)=>`chirp:setup:${kind}:${i.workspaceId}:${i.notionUserId}`;
export const creationSchema=createDatabaseSchema.extend({state:z.enum(['prepared','creating','uncertain','created','ready','resolved']),databaseId:z.uuid().optional(),dataSourceId:z.uuid().optional()});
export async function preferredDestination(identity:Identity){const value=(await browser.storage.local.get(key('destination',identity)))[key('destination',identity)];return value===undefined?null:selectedDestinationSchema.parse(value);}
export async function savePreferredDestination(identity:Identity,destination:z.infer<typeof selectedDestinationSchema>){await browser.storage.local.set({[key('destination',identity)]:selectedDestinationSchema.parse(destination)});}
export async function readCreation(identity:Identity){const value=(await browser.storage.local.get(key('creation',identity)))[key('creation',identity)];return value===undefined?null:creationSchema.parse(value);}
export async function writeCreation(identity:Identity,value:z.infer<typeof creationSchema>){await browser.storage.local.set({[key('creation',identity)]:creationSchema.parse(value)});}
