import { z } from 'zod';
import { sha256 } from './auth';
import { cursorSchema } from './fields';
import { describeDestination } from './notion-destinations';
import type { NotionClient } from './notion';
export const projectNameSchema=z.string().trim().min(1).max(100).regex(/^[^,\x00-\x1f\x7f]+$/);
export const createDatabaseSchema=z.strictObject({operationId:z.uuid(),parentPageId:z.uuid(),title:z.string().trim().min(1).max(180),project:projectNameSchema});
export type CreateDatabaseInput=z.infer<typeof createDatabaseSchema>;
export const bugsTypes={Name:'title',Project:'select',Priority:'select',Deadline:'date',Assignee:'people',Status:'select','Reported by':'people','Page URL':'url',Environment:'rich_text','Console errors':'number','Failed requests':'number','Chirp ID':'rich_text'} as const;
export function bugsProperties(project:string){
 projectNameSchema.parse(project);
 return Object.fromEntries(Object.entries(bugsTypes).map(([name,type])=>[name,{[type]:type==='select'?{options:(name==='Project'?[{name:project,color:'blue'}]:name==='Priority'?[{name:'Low',color:'gray'},{name:'Medium',color:'yellow'},{name:'High',color:'orange'},{name:'Critical',color:'red'}]:[{name:'Triage',color:'gray'},{name:'To do',color:'default'},{name:'In progress',color:'blue'},{name:'In review',color:'purple'},{name:'Done',color:'green'}])}:type==='number'?{format:'number'}:{}}]));
}
const option=z.object({name:z.string().max(100)});
const property=z.object({id:z.string().optional(),type:z.string(),select:z.object({options:z.array(option)}).optional(),status:z.object({options:z.array(option)}).optional()});
export const setupSourceSchema=z.object({id:z.uuid(),properties:z.record(z.string(),property),title:z.array(z.object({plain_text:z.string().optional(),text:z.object({content:z.string()}).optional()})).optional(),archived:z.boolean().optional(),in_trash:z.boolean().optional(),is_locked:z.boolean().optional()});
export async function reviewSetupSource(input:unknown){
 const source=setupSourceSchema.parse(input),info=describeDestination(source),missing:string[]=[],manual:string[]=[];
 for(const [name,type] of Object.entries(bugsTypes)){
  const current=source.properties[name];
  if(!current){
   const collision=Object.keys(source.properties).find(n=>n.toLowerCase()===name.toLowerCase());
   const otherTitle=type==='title'?Object.keys(source.properties).find(n=>source.properties[n]?.type==='title'):undefined;
   if(collision)manual.push(`Rename ${collision} to ${name} in Notion.`);
   else if(otherTitle)manual.push(`Rename the title column ${otherTitle} to Name in Notion.`);
   else missing.push(name);
  }else if(current.type!==type&&!(name==='Status'&&current.type==='status'))manual.push(`${name} uses ${current.type}; it needs ${type}. Fix it in Notion.`);
 }
 const names=(name:string)=>{const p=source.properties[name];return(p?.select?.options??p?.status?.options??[]).map(v=>v.name);};
 if(source.properties.Status&&['select','status'].includes(source.properties.Status.type))for(const name of ['Triage','In review'])if(!names('Status').includes(name))manual.push(`Add the ${name} option to Status in Notion.`);
 if(source.properties.Priority?.type==='select')for(const name of ['Low','Medium','High','Critical'])if(!names('Priority').includes(name))manual.push(`Add the ${name} option to Priority in Notion.`);
 if(source.properties.Project?.type==='select'&&!names('Project').length)manual.push('Add at least one Project option in Notion.');
 if(source.archived||source.in_trash||source.is_locked)manual.push('This database is archived, in trash or locked.');
 const fingerprint=await sha256(JSON.stringify({id:source.id,properties:Object.entries(source.properties).sort(([a],[b])=>a.localeCompare(b)),archived:source.archived??false,in_trash:source.in_trash??false,is_locked:source.is_locked??false}));
 return {...info,missing,manual,fingerprint,compatible:info.issues.length===0};
}
export type SetupReview=Awaited<ReturnType<typeof reviewSetupSource>>;
export async function inspectSetupSource(notion:NotionClient,id:string){z.uuid().parse(id);const raw=await notion('/data_sources/'+id);const review=await reviewSetupSource(raw);if(review.id!==id)throw Error('Could not verify the selected database.');return review;}
export async function repairMissingColumns(notion:NotionClient,id:string,fingerprint:string,project:string){
 const review=await inspectSetupSource(notion,id);if(review.fingerprint!==fingerprint)throw Error('The database changed. Check it again before adding columns.');
 if(review.manual.some(m=>m.includes('archived')))throw Error('This database cannot be changed.');
 const all=bugsProperties(project),properties=Object.fromEntries(review.missing.map(name=>[name,all[name]]));
 if(Object.keys(properties).length)await notion('/data_sources/'+id,'PATCH',{properties});
 return inspectSetupSource(notion,id); // Re-read after uncertain retries; never rewrite existing columns/options.
}
export async function accessibleParentPages(notion:NotionClient,cursor?:string){
 if(cursor)cursorSchema.parse(cursor);
 const result=z.object({results:z.array(z.object({id:z.uuid(),parent:z.object({type:z.string()}),archived:z.boolean().optional(),in_trash:z.boolean().optional(),is_locked:z.boolean().optional(),properties:z.record(z.string(),z.object({type:z.string(),title:z.array(z.object({plain_text:z.string().optional(),text:z.object({content:z.string()}).optional()})).optional()}))})).max(100),has_more:z.boolean(),next_cursor:cursorSchema.nullable()}).parse(await notion('/search','POST',{filter:{property:'object',value:'page'},sort:{direction:'descending',timestamp:'last_edited_time'},page_size:100,...(cursor?{start_cursor:cursor}:{})}));
 if(result.has_more&&(!result.next_cursor||result.next_cursor===cursor))throw Error('Could not finish loading pages.');
 return {pages:result.results.filter(p=>!['database_id','data_source_id'].includes(p.parent.type)&&!p.archived&&!p.in_trash&&!p.is_locked).map(p=>({id:p.id,name:Object.values(p.properties).find(v=>v.type==='title')?.title?.map(v=>v.plain_text??v.text?.content??'').join('')||'Untitled page'})),nextCursor:result.has_more?result.next_cursor:null};
}
