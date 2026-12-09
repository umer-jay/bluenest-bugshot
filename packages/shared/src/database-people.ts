import { z } from 'zod';
import { cursorSchema } from './fields';
import { AuthFailure,NotionFailure,type NotionClient } from './notion';
const person=z.object({id:z.uuid(),type:z.string().optional(),name:z.string().max(200).nullable().optional()});
export const databasePeopleCursorSchema=z.string().regex(/^[A-Za-z0-9_-]+$/).max(2048);
export const databasePeoplePageSchema=z.strictObject({dataSourceId:z.uuid(),people:z.array(z.strictObject({id:z.uuid(),name:z.string().min(1).max(200)})).max(20),nextCursor:databasePeopleCursorSchema.nullable()});
const stateSchema=z.strictObject({source:z.uuid(),after:cursorSchema.optional(),pageId:z.uuid().optional(),propertyCursor:cursorSchema.optional()}).refine(s=>Boolean(s.pageId)===Boolean(s.propertyCursor));
function decode(value:string|undefined,source:string){if(!value)return {source};try{databasePeopleCursorSchema.parse(value);const s=stateSchema.parse(JSON.parse(atob(value.replace(/-/g,'+').replace(/_/g,'/'))));if(s.source!==source)throw Error();return s;}catch{throw new AuthFailure(400,'INVALID_REQUEST','Reload people for the selected database. Your report is saved.');}}
const encode=(s:z.infer<typeof stateSchema>)=>databasePeopleCursorSchema.parse(btoa(JSON.stringify(s)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''));
export async function workspacePerson(notion:NotionClient,id:string){
 const user=person.parse(await notion('/users/'+z.uuid().parse(id)));
 if(user.id!==id||user.type!=='person')throw new AuthFailure(422,'INVALID_REQUEST','Could not verify this person in the connected workspace. Your report is saved.');
 return {id:user.id,name:user.name?.trim()||'Unnamed person'};
}
// Explicit discovery from the selected database only. Do not scan workspace pages or invite users.
export async function databasePeople(notion:NotionClient,source:string,cursor?:string){
 z.uuid().parse(source);const state=decode(cursor,source);
 const schema=z.object({id:z.uuid(),properties:z.record(z.string(),z.object({id:z.string().min(1).max(200).optional(),type:z.string()}))}).parse(await notion('/data_sources/'+source));
 const property=schema.properties.Assignee;
 if(schema.id!==source||property?.type!=='people'||!property.id||!/^[A-Za-z0-9%_.!~*'()-]+$/.test(property.id))throw new AuthFailure(422,'INVALID_REQUEST','The database Assignee field needs attention. Your report is saved.');
 let pageId=state.pageId,after=state.after;
 if(!pageId){
  const rows=z.object({results:z.array(z.object({id:z.uuid(),parent:z.object({type:z.literal('data_source_id'),data_source_id:z.uuid()})})).max(1),has_more:z.boolean(),next_cursor:cursorSchema.nullable()}).parse(await notion('/data_sources/'+source+'/query?filter_properties=Assignee','POST',{page_size:1,filter:{property:'Assignee',people:{is_not_empty:true}},...(after?{start_cursor:after}:{})}));
  if(rows.has_more&&(!rows.next_cursor||rows.next_cursor===after))throw new NotionFailure(502);
  const row=rows.results[0];if(!row)return databasePeoplePageSchema.parse({dataSourceId:source,people:[],nextCursor:rows.has_more?encode({source,after:rows.next_cursor!}):null});
  if(row.parent.data_source_id!==source)throw new NotionFailure(502);pageId=row.id;after=rows.has_more?rows.next_cursor!:undefined;
 }else{
  // Cursor contents are not an access grant. Confirm that its page is still in this source.
  const row=z.object({id:z.uuid(),parent:z.object({type:z.literal('data_source_id'),data_source_id:z.uuid()})}).parse(await notion('/pages/'+pageId+'?filter_properties=Assignee'));
  if(row.id!==pageId||row.parent.data_source_id!==source)throw new NotionFailure(502);
 }
 const page=z.object({results:z.array(z.object({type:z.literal('people'),people:person})).max(20),has_more:z.boolean(),next_cursor:cursorSchema.nullable()}).parse(await notion('/pages/'+pageId+'/properties/'+property.id+'?page_size=20'+(state.propertyCursor?'&start_cursor='+encodeURIComponent(state.propertyCursor):'')));
 if(page.has_more&&(!page.next_cursor||page.next_cursor===state.propertyCursor))throw new NotionFailure(502);
 const people=new Map<string,{id:string;name:string}>();
 for(const {people:user} of page.results){if(user.type&&user.type!=='person')continue;const p=user.type==='person'&&user.name?.trim()?{id:user.id,name:user.name.trim()}:await workspacePerson(notion,user.id);people.set(p.id,p);}
 return databasePeoplePageSchema.parse({dataSourceId:source,people:[...people.values()],nextCursor:page.has_more?encode({source,...(after?{after}:{}),pageId,propertyCursor:page.next_cursor!}):after?encode({source,after}):null});
}
