import { z } from 'zod';
import { cursorSchema, proofFieldOptionsSchema } from '@chirp/shared/fields';
import { AuthFailure } from './auth';
import { NotionFailure, type NotionClient } from './notion';
const person = z.object({ id:z.uuid(), type:z.string(), name:z.string().max(200).nullable().optional() });
const pageSchema = z.object({ results:z.array(person).max(100), has_more:z.boolean(), next_cursor:cursorSchema.nullable() });
export async function peoplePage(notion:NotionClient,cursor?:string) {
  const path='/users?page_size=100'+(cursor ? '&start_cursor='+encodeURIComponent(cursor) : '');
  const page=pageSchema.parse(await notion(path));
  if (page.has_more&&(!page.next_cursor||page.next_cursor===cursor)) throw new NotionFailure(502);
  return {people:page.results.filter(user=>user.type==='person').map(user=>({id:user.id,name:user.name?.trim()||'Unnamed person'})),nextCursor:page.has_more?page.next_cursor:null};
}
export async function composerFields(notion:NotionClient,destination:{dataSourceId:string;project:string},cursor?:string) {
  const source=z.object({id:z.uuid(),properties:z.record(z.string(),z.object({type:z.string()}))}).parse(await notion(`/data_sources/${destination.dataSourceId}`));
  if(source.id!==destination.dataSourceId)throw new NotionFailure(502);
  if(source.properties.Deadline?.type!=='date'||source.properties.Assignee?.type!=='people')
    throw new AuthFailure(422,'INVALID_REQUEST','The staging report fields need repair. Your saved choices are kept.');
  return proofFieldOptionsSchema.parse({...destination,fieldVersion:1,editable:['deadline','assignee'],...await peoplePage(notion,cursor)});
}
export async function assertWorkspaceAssignee(notion:NotionClient,id:string) {
  let cursor:string|undefined;const seen=new Set<string>();
  for(let i=0;i<20;i++) {
    const page=await peoplePage(notion,cursor);
    if(page.people.some(person=>person.id===id))return;
    if(!page.nextCursor)throw new AuthFailure(422,'INVALID_REQUEST','Could not verify that assignee in this workspace. Your report is saved.');
    if(seen.has(page.nextCursor))throw new NotionFailure(502);seen.add(page.nextCursor);cursor=page.nextCursor;
  }
  throw new AuthFailure(503,'UNAVAILABLE','Could not finish checking workspace people. Your report is saved. Retry.');
}
