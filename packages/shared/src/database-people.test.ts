import {it,expect,vi} from 'vitest';
import {databasePeople,workspacePerson} from './database-people';
import {NotionFailure} from './notion';
const source='11111111-1111-4111-8111-111111111111',page='22222222-2222-4222-8222-222222222222',guest='33333333-3333-4333-8333-333333333333',bot='44444444-4444-4444-8444-444444444444';
const schema={id:source,properties:{Assignee:{id:'a%3Ab',type:'people'}}},parent={type:'data_source_id',data_source_id:source};
it('discovers a non-listed guest from the selected Assignee property without workspace or content scanning',async()=>{
 const notion=vi.fn(async(path:string,method?:string,body?:any)=>{
  if(path==='/data_sources/'+source)return schema;
  if(path.endsWith('/query?filter_properties=Assignee')){expect(method).toBe('POST');expect(body).toEqual({page_size:1,filter:{property:'Assignee',people:{is_not_empty:true}}});return {results:[{id:page,parent}],has_more:false,next_cursor:null};}
  if(path.includes('/properties/'))return {results:[{type:'people',people:{id:guest}},{type:'people',people:{id:bot,type:'bot'}}],has_more:false,next_cursor:null};
  if(path==='/users/'+guest)return {id:guest,type:'person',name:'Existing guest',person:{email:'must-not-return@example.test'}};
  throw Error('Unexpected read');
 });const result=await databasePeople(notion,source);expect(result).toEqual({dataSourceId:source,people:[{id:guest,name:'Existing guest'}],nextCursor:null});expect(JSON.stringify(result)).not.toContain('email');expect(notion.mock.calls.some(([p])=>p.startsWith('/users?'))).toBe(false);
});
it('paginates property values then rows; pins cursor to source and checks page parent on continuation',async()=>{
 let properties=0,rows=0;
 const notion=vi.fn(async(path:string)=>{
  if(path==='/data_sources/'+source)return schema;
  if(path.includes('/query?')){rows++;return {results:[{id:page,parent}],has_more:rows===1,next_cursor:rows===1?'row-after':null};}
  if(path==='/pages/'+page+'?filter_properties=Assignee')return {id:page,parent};
  if(path.includes('/properties/')){properties++;return {results:[{type:'people',people:{id:guest,type:'person',name:'Guest'}}],has_more:properties===1,next_cursor:properties===1?'property-after':null};}
  throw Error('Unexpected read');
 });const first=await databasePeople(notion,source);expect(first.nextCursor).toBeTruthy();const second=await databasePeople(notion,source,first.nextCursor!);expect(second.nextCursor).toBeTruthy();expect(rows).toBe(1);const third=await databasePeople(notion,source,second.nextCursor!);expect(rows).toBe(2);expect(third.nextCursor).toBeNull();
 await expect(databasePeople(notion,crypto.randomUUID(),first.nextCursor!)).rejects.toThrow('Reload people');
});
it('does not accept a moved page, repeated provider cursor, missing schema or malformed cursor',async()=>{
 const raw={source,pageId:page,propertyCursor:'repeat'};const cursor=btoa(JSON.stringify(raw)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
 const notion=vi.fn(async(path:string)=>path.startsWith('/data_sources/')?schema:{id:page,parent:{...parent,data_source_id:crypto.randomUUID()}});
 await expect(databasePeople(notion,source,cursor)).rejects.toBeInstanceOf(NotionFailure);expect(notion.mock.calls.some(([p])=>p.includes('/properties/'))).toBe(false);
 await expect(databasePeople(notion,source,'not-json')).rejects.toThrow('Reload people');
 await expect(databasePeople(async()=>({...schema,properties:{}}),source)).rejects.toThrow('Assignee');
 const repeated=async(path:string)=>path.startsWith('/data_sources/')?schema:path.includes('/properties/')?{results:[],has_more:true,next_cursor:'repeat'}:{id:page,parent};await expect(databasePeople(repeated,source,cursor)).rejects.toBeInstanceOf(NotionFailure);
});
it('validates known guest membership directly, rejects bots/mismatched identities and preserves access failures',async()=>{
 expect(await workspacePerson(async()=>({id:guest,type:'person',name:'Guest'}),guest)).toEqual({id:guest,name:'Guest'});
 await expect(workspacePerson(async()=>({id:guest,type:'bot'}),guest)).rejects.toThrow('verify');await expect(workspacePerson(async()=>({id:bot,type:'person'}),guest)).rejects.toThrow('verify');
 await expect(workspacePerson(async()=>{throw new NotionFailure(404)},guest)).rejects.toBeInstanceOf(NotionFailure);
});
