import {it,expect,vi} from 'vitest';
import { bugsProperties,reviewSetupSource,repairMissingColumns,accessibleParentPages } from './setup';
const id='11111111-1111-4111-8111-111111111111';
const source=(properties:Record<string,unknown>)=>({id,title:[{plain_text:'Owned Bugs'}],properties:Object.fromEntries(Object.entries(properties).map(([name,value])=>[name,{id:name,type:Object.keys(value as object)[0]!,...(value as object)}]))});
it('builds the full12-column Bugs schema with selectable workflow options and a caller-chosen project',async()=>{
 const properties=bugsProperties('Website QA');expect(Object.keys(properties)).toHaveLength(12);const view=await reviewSetupSource(source(properties));expect(view.compatible).toBe(true);expect(view.missing).toEqual([]);expect(view.manual).toEqual([]);expect(view.projects).toEqual(['Website QA']);expect(properties.Status).toHaveProperty('select');
});
it('lists wrong types, missing Status options and title/case collisions without offering destructive repair',async()=>{
 const view=await reviewSetupSource(source({Title:{title:{}},Status:{status:{options:[{name:'Todo'}]}},'reported by':{rich_text:{}},Priority:{number:{}}}));
 expect(view.manual).toContain('Rename the title column Title to Name in Notion.');expect(view.manual).toContain('Rename reported by to Reported by in Notion.');expect(view.manual).toContain('Add the Triage option to Status in Notion.');expect(view.manual).toContain('Priority uses number; it needs select. Fix it in Notion.');expect(view.missing).not.toContain('Name');expect(view.missing).not.toContain('Reported by');expect(view.missing).not.toContain('Priority');
});
it('patches only absent columns and rechecks without touching existing property IDs/options',async()=>{
 const all=bugsProperties('Website QA');let data=source({Name:all.Name!,Status:{select:{options:[{name:'Triage'},{name:'In review'},{name:'Custom state'}]}}});const before=structuredClone(data.properties.Status);
 const notion=vi.fn(async(_path:string,method='GET',body?:any)=>{if(method==='PATCH'){expect(Object.keys(body)).toEqual(['properties']);expect(Object.keys(body.properties)).not.toContain('Name');expect(Object.keys(body.properties)).not.toContain('Status');data={...data,properties:{...data.properties,...source(body.properties).properties}};}return data;});
 const inspected=await reviewSetupSource(data),after=await repairMissingColumns(notion,id,inspected.fingerprint,'Website QA');expect(after.compatible).toBe(true);expect(data.properties.Status).toEqual(before);expect(notion.mock.calls.filter(c=>c[1]==='PATCH')).toHaveLength(1);
});
it('refuses stale repair previews and is safe to recheck after a lost patch response',async()=>{
 let data=source({Name:{title:{}}});const before=await reviewSetupSource(data);const notion=vi.fn(async(_path:string,method='GET',body?:any)=>{if(method==='PATCH'){data=source({...bugsProperties('Website QA')});throw Error('synthetic lost patch response');}return data;});
 await expect(repairMissingColumns(notion,id,before.fingerprint,'Website QA')).rejects.toThrow('synthetic');await expect(repairMissingColumns(notion,id,before.fingerprint,'Website QA')).rejects.toThrow('changed');const current=await reviewSetupSource(data);expect((await repairMissingColumns(notion,id,current.fingerprint,'Website QA')).compatible).toBe(true);expect(notion.mock.calls.filter(c=>c[1]==='PATCH')).toHaveLength(1);
});
it('parent discovery excludes database rows, archived/locked pages and preserves pagination',async()=>{
 const regular={id,properties:{title:{type:'title',title:[{plain_text:'Owned parent'}]}},parent:{type:'workspace'}};
 const notion=vi.fn().mockResolvedValue({results:[regular,{...regular,id:'22222222-2222-4222-8222-222222222222',parent:{type:'data_source_id'}},{...regular,id:'33333333-3333-4333-8333-333333333333',is_locked:true}],has_more:false,next_cursor:null});expect(await accessibleParentPages(notion)).toEqual({pages:[{id,name:'Owned parent'}],nextCursor:null});
});
