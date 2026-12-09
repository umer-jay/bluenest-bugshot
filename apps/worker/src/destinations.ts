import { z } from 'zod';
import { destinationInfoSchema, destinationPageSchema, type DestinationInfo } from '@chirp/shared/destinations';
import { cursorSchema } from '@chirp/shared/fields';
import { AuthFailure } from './auth';
import { NotionFailure,type NotionClient } from './notion';
const option=z.object({name:z.string().min(1).max(100)});
const property=z.object({type:z.string(),select:z.object({options:z.array(option).max(100)}).optional(),status:z.object({options:z.array(option).max(100)}).optional()});
const sourceSchema=z.object({id:z.uuid(),title:z.array(z.object({plain_text:z.string().optional(),text:z.object({content:z.string()}).optional()})).optional(),archived:z.boolean().optional(),in_trash:z.boolean().optional(),is_locked:z.boolean().optional(),properties:z.record(z.string(),property)});
const required:Record<string,string>={Name:'title',Project:'select',Status:'select','Reported by':'people','Page URL':'url',Environment:'rich_text','Console errors':'number','Failed requests':'number','Chirp ID':'rich_text'};
export function describeDestination(input:unknown):DestinationInfo {
  const source=sourceSchema.parse(input),issues:string[]=[];
  for(const [name,type] of Object.entries(required)){
    const actual=source.properties[name]?.type;
    if(actual!==type&&!(name==='Status'&&actual==='status'))issues.push(`${name}: needs ${type}; found ${actual??'missing'}.`);
  }
  const names=(name:string)=>{const p=source.properties[name];return(p?.select?.options??p?.status?.options??[]).map(x=>x.name);};
  for(const name of ['Triage','In review'])if(!names('Status').includes(name))issues.push(`Status: add the ${name} option in Notion.`);
  const projects=[...new Set(names('Project'))];if(!projects.length)issues.push('Project: add at least one select option in Notion.');
  const editable:DestinationInfo['editable']=[];
  for(const [key,name,type] of [['priority','Priority','select'],['deadline','Deadline','date'],['assignee','Assignee','people']] as const){
    const p=source.properties[name];if(!p)continue;
    if(p.type!==type){issues.push(`${name}: needs ${type}; found ${p.type}.`);continue;}
    editable.push(key);
  }
  if(editable.includes('priority'))for(const name of ['Low','Medium','High','Critical'])if(!names('Priority').includes(name))issues.push(`Priority: add the ${name} option in Notion.`);
  if(source.archived||source.in_trash||source.is_locked)issues.push('This database is archived, in trash or locked.');
  return destinationInfoSchema.parse({destinationVersion:1,id:source.id,name:(source.title?.map(x=>x.plain_text??x.text?.content??'').join('')||'Untitled database').slice(0,200),projects,editable,issues,statusType:['select','status'].includes(source.properties.Status?.type??'')?source.properties.Status!.type:null});
}
export async function readDestination(notion:NotionClient,id:string){
  const source=await notion(`/data_sources/${id}`),info=describeDestination(source);
  if(info.id!==id)throw new NotionFailure(502);return info;
}
export function assertDestination(info:DestinationInfo,project:string,report?:{deadline?:string|undefined;assigneeId?:string|undefined}){
  if(info.issues.length)throw new AuthFailure(422,'INVALID_REQUEST',info.issues.join(' '));
  if(!info.projects.includes(project))throw new AuthFailure(422,'INVALID_REQUEST','Choose a project available in this database. Your report is saved.');
  if(report?.deadline&&!info.editable.includes('deadline')||report?.assigneeId&&!info.editable.includes('assignee'))throw new AuthFailure(422,'INVALID_REQUEST','This database cannot keep the saved Deadline or Assignee. Clear those choices before changing database.');
}
export async function listDestinations(notion:NotionClient,cursor?:string){
  const page=z.object({results:z.array(z.unknown()).max(100),has_more:z.boolean(),next_cursor:cursorSchema.nullable()}).parse(await notion('/search','POST',{filter:{property:'object',value:'data_source'},page_size:100,...(cursor?{start_cursor:cursor}:{})}));
  if(page.has_more&&(!page.next_cursor||page.next_cursor===cursor))throw new NotionFailure(502);
  return destinationPageSchema.parse({destinationVersion:1,destinations:page.results.map(describeDestination),nextCursor:page.has_more?page.next_cursor:null});
}
