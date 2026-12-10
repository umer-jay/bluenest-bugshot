import 'fake-indexeddb/auto';
import {beforeEach,it,expect,vi} from 'vitest';
import {fakeBrowser} from 'wxt/testing/fake-browser';
import {sendSavedProof} from './proof';
import {writeProof,readProof,type ProofDraft} from './proof-store';
import {stageAttachment} from './local-attachments';
import {sendRequestSchema} from '@chirp/shared/send';
import {report as base} from '../../../packages/shared/src/test-fixture';
const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',workspaceName:'Test',personName:'Test person'};
const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f3sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
const sourceId=base.destination.dataSourceId,pageId='99999999-9999-4999-8999-999999999999';
let draft:ProofDraft;
beforeEach(async()=>{vi.restoreAllMocks();fakeBrowser.reset();vi.spyOn(fakeBrowser.storage.local,'setAccessLevel').mockResolvedValue(undefined);vi.spyOn(fakeBrowser.storage.session,'setAccessLevel').mockResolvedValue(undefined);await new Promise<void>((ok,bad)=>{const r=indexedDB.deleteDatabase('chirp-proof');r.onsuccess=()=>ok();r.onerror=()=>bad(r.error);});await fakeBrowser.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:identity}});
 const request=sendRequestSchema.parse({...base,transportVersion:2,destinationVersion:1,page:{url:'http://127.0.0.1:4173/fixture.html',title:'Chirp proof fixture'},screenshot:{...base.screenshot,bytes:bytes.length},originalScreenshot:{assetId:'88888888-8888-4888-8888-888888888888',bytes:bytes.length,contentType:'image/png',privacyRedacted:false},deadline:'2026-12-31',assigneeId:identity.notionUserId,capture:{capturedAt:'2026-12-09T10:00:00Z',timezone:'UTC',browser:'Chrome 159',os:'Test OS',width:1,height:1,pixelRatio:1,locale:'en-GB'}});
 draft={tabId:9,delivery:'direct',request,screenshot:new Blob([bytes],{type:'image/png'}),originalOutput:new Blob([bytes],{type:'image/png'}),identity,state:'draft'};await writeProof(draft);
});
function provider(){
 let state='prepared',created=false,loseCreate=false,emptyQuery=false,failReceipt=false,expireToken=false,failPart=false,loseComplete=false,rateLimit=false,refreshed=0;
 let body:any;const files=new Map<string,{parts:Map<number,Blob>;status:string;name:string}>();
 const page=()=>({id:pageId,url:'https://www.notion.so/'+pageId.replaceAll('-',''),parent:{type:'data_source_id',data_source_id:sourceId},properties:{'Reported by':{people:[{id:identity.notionUserId}]},'Chirp ID':{rich_text:[{plain_text:draft.request.chirpId}]}}});
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
  const u=new URL(String(url)),path=u.pathname,headers=new Headers(init?.headers);
  if(u.hostname==='chirp-v2-staging.axel-ece.workers.dev'){
   expect(init?.body instanceof Blob).toBe(false);expect(path.startsWith('/v1/direct/')).toBe(true);
   if(path.endsWith('/access'))return Response.json({directVersion:1,accessToken:refreshed?'synthetic-next':'synthetic-access',session:identity,dataSourceId:sourceId,project:'Test'});
   if(path.endsWith('/refresh')){refreshed++;return Response.json({ok:true});}
   if(path.endsWith('/reserve'))return Response.json({state,pageUrl:null});
   if(path.endsWith('/claim')){if(state!=='prepared')return new Response('',{status:503});state='creating';return Response.json({ok:true});}
   if(path.endsWith('/release')){state='prepared';return Response.json({ok:true});}
   if(path.endsWith('/receipt')){if(failReceipt){failReceipt=false;return new Response('',{status:503});}state='done';return Response.json(page());}
   return Response.json({ok:true});
  }
  expect(u.origin).toBe('https://api.notion.com');expect(init?.redirect).toBe('error');expect(init?.credentials).toBe('omit');expect(headers.get('Authorization')).toBe('Bearer '+(refreshed?'synthetic-next':'synthetic-access'));
  if(expireToken){expireToken=false;return new Response('',{status:401});}
  if(rateLimit){rateLimit=false;return new Response('',{status:429,headers:{'Retry-After':'1'}});}
  if(path==='/v1/data_sources/'+sourceId)return Response.json({id:sourceId,properties:Object.fromEntries(Object.entries({Name:'title',Project:'select',Priority:'select',Status:'select','Reported by':'people','Page URL':'url',Environment:'rich_text','Console errors':'number','Failed requests':'number','Chirp ID':'rich_text',Deadline:'date',Assignee:'people'}).map(([name,type])=>[name,{type,...(type==='select'?{select:{options:(name==='Project'?['Test']:name==='Priority'?['Low','Medium','High','Critical']:['Triage','In review']).map(name=>({name}))}}:{})}]))});
  if(path.startsWith('/v1/users'))return Response.json(path==='/v1/users'?{results:[{id:identity.notionUserId,type:'person',name:'Test person'}],has_more:false,next_cursor:null}:{id:identity.notionUserId,type:'person'});
  if(path.endsWith('/query')){const projected=u.searchParams.getAll('filter_properties');const result=projected.includes('Reported by')&&projected.includes('Chirp ID')?page():{...page(),properties:{Name:{type:'title',title:[]}}};return Response.json({results:created&&!emptyQuery?[result]:[],has_more:false});}
  if(path==='/v1/pages'){body=JSON.parse(String(init?.body));created=true;if(loseCreate){loseCreate=false;throw Error('synthetic lost create');}return Response.json(page());}
  if(path==='/v1/file_uploads'){const id=crypto.randomUUID();const v=JSON.parse(String(init?.body));files.set(id,{parts:new Map(),status:'pending',name:v.filename});return Response.json({id,expiry_time:new Date(Date.now()+3600000).toISOString()});}
  const id=path.split('/')[3]!,f=files.get(id)!;
  if(path.endsWith('/send')){const form=init?.body as FormData;f.parts.set(Number(form.get('part_number')??1),form.get('file') as Blob);if(!form.has('part_number'))f.status='uploaded';if(failPart){failPart=false;throw Error('synthetic lost upload');}return Response.json({id,status:f.status});}
  if(path.endsWith('/complete')){f.status='uploaded';if(loseComplete){loseComplete=false;throw Error('synthetic lost complete');}}return Response.json({id,status:f.status});
 });
 return {files,fetcher,get state(){return state;},get body(){return body;},get refreshed(){return refreshed;},loseCreate(empty=false){loseCreate=true;emptyQuery=empty;},failReceipt(){failReceipt=true;},expire(){expireToken=true;},losePart(){failPart=true;},loseComplete(){loseComplete=true;},limit(){rateLimit=true;}};
}
it('sends both screenshot roles/context/fields directly; completion and re-send retain one card with no provider traffic',async()=>{
 const p=provider();await sendSavedProof(9);expect(p.state).toBe('done');expect((await readProof(9))?.state).toBe('sent');expect(p.files.size).toBe(3);expect(p.fetcher.mock.calls.filter(([url])=>String(url)==='https://api.notion.com/v1/users/'+identity.notionUserId)).toHaveLength(1);expect(p.body.properties.Deadline).toEqual({date:{start:'2026-12-31'}});expect(p.body.properties.Assignee.people[0].id).toBe(identity.notionUserId);expect(p.body.properties['Reported by'].people[0].id).toBe(identity.notionUserId);expect(p.body.properties.Priority.select.name).toBe('Medium');expect(p.body.children.some((b:any)=>b.file?.name==='screenshot.png')).toBe(true);
 const context=[...p.files.values()].find(f=>f.name==='chirp-context.json')!;expect(JSON.parse(await context.parts.get(1)!.text()).chirp.reporter.notionUserId).toBe(identity.notionUserId);
 const calls=p.fetcher.mock.calls.length;await sendSavedProof(9);expect(p.fetcher).toHaveBeenCalledTimes(calls);expect(JSON.stringify(await readProof(9))).not.toMatch(/synthetic-access|synthetic-next|refresh_token/);
});
it('reconciles a lost create reply, but holds an absent result and never releases a claim after receipt failure',async()=>{
 const p=provider();p.loseCreate(true);await expect(sendSavedProof(9)).rejects.toThrow();expect(p.state).toBe('creating');await expect(sendSavedProof(9)).rejects.toThrow('uncertain');expect(p.fetcher.mock.calls.filter(([url])=>String(url)==='https://api.notion.com/v1/pages')).toHaveLength(1);
});
it('a failed receipt save cannot reopen a successful create claim; retry finds the same page',async()=>{
 const p=provider();p.failReceipt();await expect(sendSavedProof(9)).rejects.toThrow();expect(p.state).toBe('creating');await sendSavedProof(9);expect(p.state).toBe('done');expect(p.fetcher.mock.calls.filter(([url])=>String(url)==='https://api.notion.com/v1/pages')).toHaveLength(1);
});
it('refreshes a definitive401 once server-side and never stores provider credentials',async()=>{
 const p=provider();p.expire();await sendSavedProof(9);expect(p.refreshed).toBe(1);expect(JSON.stringify(await fakeBrowser.storage.local.get(null))).not.toMatch(/synthetic-access|synthetic-next/);
});
it('restarts an unknown upload generation and reconciles a lost multipart completion with exact saved parts',async()=>{
 const p=provider();const descriptor=await stageAttachment(9,draft.request.chirpId,crypto.randomUUID(),new File([new Uint8Array(21*1024*1024+1).fill(7)],'owned.pdf',{type:'application/pdf'}));const {parts,chirpId,...reference}=descriptor;draft={...draft,attachments:[reference],request:{...draft.request,attachments:[reference]}};await writeProof(draft);p.losePart();await expect(sendSavedProof(9)).rejects.toThrow();p.loseComplete();await expect(sendSavedProof(9)).rejects.toThrow();await sendSavedProof(9);const pdf=[...p.files.values()].find(f=>f.name==='owned.pdf')!;expect([...pdf.parts.values()].map(b=>b.size)).toEqual([10*1024*1024,10*1024*1024,1024*1024+1]);expect(p.state).toBe('done');
});
it('persists429 and refuses a changed person before any provider request',async()=>{
 const p=provider();p.limit();await expect(sendSavedProof(9)).rejects.toThrow();const db=await new Promise<IDBDatabase>((ok,bad)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);});const row=await new Promise<any>(ok=>{const r=db.transaction('direct').objectStore('direct').get(draft.request.chirpId);r.onsuccess=()=>ok(r.result);});db.close();expect(row.retryAt).toBeGreaterThan(Date.now());await fakeBrowser.storage.local.set({'chirp:connection':{credential:'a'.repeat(43),session:{...identity,notionUserId:crypto.randomUUID()}}});const calls=p.fetcher.mock.calls.length;await expect(sendSavedProof(9)).rejects.toThrow('person');expect(p.fetcher).toHaveBeenCalledTimes(calls);
});
it('keeps a known guest selectable after reopening and sends that guest without listing all workspace members',async()=>{
 const guest='77777777-7777-4777-8777-777777777777';draft={...draft,request:{...draft.request,assigneeId:guest}};await writeProof(draft);const p=provider(),base=p.fetcher.getMockImplementation()!;
 p.fetcher.mockImplementation(async(url,init)=>new URL(String(url)).pathname==='/v1/users/'+guest?Response.json({id:guest,type:'person',name:'Synthetic guest',person:{email:'private@example.test'}}):base(url,init));
 const {editorApi}=await import('./direct-metadata');const options=await (await editorApi(draft,'/v1/destinations/'+sourceId+'/fields','a'.repeat(43))).json();expect(options.people).toContainEqual({id:guest,name:'Synthetic guest'});expect(JSON.stringify(options)).not.toContain('private@example.test');
 const before=p.fetcher.mock.calls.length;await sendSavedProof(9);expect(p.body.properties.Assignee.people).toEqual([{id:guest}]);expect(p.body.properties['Reported by'].people).toEqual([{id:identity.notionUserId}]);expect(p.fetcher.mock.calls.slice(before).some(([url])=>String(url).includes('/users?'))).toBe(false);
});
it('rejects an inaccessible guest or bot before uploading anything, preserving the saved report',async()=>{
 const guest='77777777-7777-4777-8777-777777777777';draft={...draft,request:{...draft.request,assigneeId:guest}};await writeProof(draft);const p=provider(),base=p.fetcher.getMockImplementation()!;
 p.fetcher.mockImplementation(async(url,init)=>new URL(String(url)).pathname==='/v1/users/'+guest?Response.json({id:guest,type:'bot'}):base(url,init));
 const {editorApi}=await import('./direct-metadata');const options=await(await editorApi(draft,'/v1/destinations/'+sourceId+'/fields','a'.repeat(43))).json();expect(options.editable).toContain('assignee');expect(options.people.some((v:any)=>v.id===guest)).toBe(false);
 await expect(sendSavedProof(9)).rejects.toThrow('verify');expect(p.files.size).toBe(0);expect((await readProof(9))?.request.assigneeId).toBe(guest);expect((await readProof(9))?.state).not.toBe('sent');
});

it('rechecks a self-assigned reporter on retry instead of retaining a prior person result',async()=>{
 const p=provider();p.losePart();await expect(sendSavedProof(9)).rejects.toThrow();
 const lookups=()=>p.fetcher.mock.calls.filter(([url])=>String(url)==='https://api.notion.com/v1/users/'+identity.notionUserId);
 expect(lookups()).toHaveLength(1);await sendSavedProof(9);expect(lookups()).toHaveLength(2);expect(p.state).toBe('done');
});
it.each(['bot','wrong-id','revoked'])('rejects a %s reporter before reserving or uploading a self-assigned report',async kind=>{
 const p=provider(),base=p.fetcher.getMockImplementation()!;
 p.fetcher.mockImplementation(async(url,init)=>String(url)==='https://api.notion.com/v1/users/'+identity.notionUserId
  ?kind==='revoked'?Response.json({error:'not_found'},{status:404}):Response.json({id:kind==='wrong-id'?crypto.randomUUID():identity.notionUserId,type:kind==='bot'?'bot':'person'})
  :base(url,init));
 await expect(sendSavedProof(9)).rejects.toThrow();expect(p.files.size).toBe(0);
 expect(p.fetcher.mock.calls.some(([url])=>String(url).endsWith('/v1/direct/reserve'))).toBe(false);
 expect((await readProof(9))?.state).not.toBe('sent');expect((await readProof(9))?.screenshot.size).toBe(bytes.length);
});

it.each(['project-removed','assignee-removed'])('revalidates a %s destination after editor options were loaded',async change=>{
 const p=provider(),base=p.fetcher.getMockImplementation()!;
 const {editorApi}=await import('./direct-metadata');
 const fields=await(await editorApi(draft,'/v1/destinations/'+sourceId+'/fields','a'.repeat(43))).json();
 expect(fields.projects).toContain('Test');expect(fields.editable).toContain('assignee');
 const before=p.fetcher.mock.calls.length;
 p.fetcher.mockImplementation(async(url,init)=>{
  const response=await base(url,init);
  if(String(url)==='https://api.notion.com/v1/data_sources/'+sourceId){
   const schema=await response.json();
   if(change==='project-removed')schema.properties.Project.select.options=[{name:'Different project'}];
   else delete schema.properties.Assignee;
   return Response.json(schema);
  }
  return response;
 });
 await expect(sendSavedProof(9)).rejects.toThrow();expect(p.files.size).toBe(0);
 const calls=p.fetcher.mock.calls.slice(before);
 expect(calls.some(([url])=>String(url)==='https://api.notion.com/v1/data_sources/'+sourceId)).toBe(true);
 expect(calls.some(([url])=>String(url).endsWith('/v1/direct/reserve'))).toBe(false);
 const saved=await readProof(9);expect(saved?.request.destination).toEqual(draft.request.destination);
 expect(saved?.request.assigneeId).toBe(identity.notionUserId);expect(saved?.screenshot.size).toBe(bytes.length);expect(saved?.state).not.toBe('sent');
});
it('does not reuse editor metadata across a workspace switch, even for the same person',async()=>{
 const p=provider();const {editorApi}=await import('./direct-metadata');
 await editorApi(draft,'/v1/destinations/'+sourceId+'/fields','a'.repeat(43));
 const before=p.fetcher.mock.calls.length;
 await fakeBrowser.storage.local.set({'chirp:connection':{credential:'b'.repeat(43),session:{...identity,workspaceId:crypto.randomUUID()}}});
 await expect(editorApi(draft,'/v1/destinations/'+sourceId+'/fields','b'.repeat(43))).rejects.toThrow('person');
 await expect(sendSavedProof(9)).rejects.toThrow('person');
 expect(p.fetcher).toHaveBeenCalledTimes(before);expect(p.files.size).toBe(0);
 const saved=await readProof(9);expect(saved?.identity).toEqual(identity);expect(saved?.screenshot.size).toBe(bytes.length);expect(saved?.state).not.toBe('sent');
});

it.each(['valid','schema-fails','reporter-fails'])('overlaps schema and reporter validation with a complete pre-reservation barrier: %s',async kind=>{
 const p=provider(),base=p.fetcher.getMockImplementation()!;
 let releaseSchema!:()=>void,releaseReporter!:()=>void,schemaReturned=false,settled=false;
 const schemaGate=new Promise<void>(resolve=>{releaseSchema=resolve;}),reporterGate=new Promise<void>(resolve=>{releaseReporter=resolve;});
 const started=new Set<string>();
 p.fetcher.mockImplementation(async(url,init)=>{
  const path=new URL(String(url)).pathname;
  if(path==='/v1/data_sources/'+sourceId){started.add('schema');await schemaGate;const response=await base(url,init);schemaReturned=true;if(kind==='schema-fails'){const data=await response.json();data.properties.Project.select.options=[{name:'Removed project'}];return Response.json(data);}return response;}
  if(path==='/v1/users/'+identity.notionUserId){started.add('reporter');await reporterGate;if(kind==='reporter-fails')return Response.json({id:identity.notionUserId,type:'bot'});}
  return base(url,init);
 });
 const sending=sendSavedProof(9),outcome=sending.then(()=>{settled=true;},()=>{settled=true;});
 try{
  await vi.waitFor(()=>expect([...started].sort()).toEqual(['reporter','schema']));
  expect(p.fetcher.mock.calls.some(([url])=>String(url).endsWith('/reserve'))).toBe(false);
  releaseSchema();await vi.waitFor(()=>expect(schemaReturned).toBe(true));await new Promise<void>(resolve=>setImmediate(resolve));
  expect(settled).toBe(false);expect(p.files.size).toBe(0);
  expect(p.fetcher.mock.calls.some(([url])=>String(url).endsWith('/reserve'))).toBe(false);
  releaseReporter();
  if(kind==='valid'){await sending;expect(p.state).toBe('done');}
  else{await expect(sending).rejects.toThrow();expect(p.files.size).toBe(0);expect(p.fetcher.mock.calls.some(([url])=>String(url).endsWith('/reserve'))).toBe(false);expect((await readProof(9))?.request.chirpId).toBe(draft.request.chirpId);}
 }finally{releaseSchema();releaseReporter();await outcome;}
});

it('keeps the longest persisted backoff when overlapping validation requests both return429',async()=>{
 const p=provider(),base=p.fetcher.getMockImplementation()!;let releaseShort!:()=>void,reporterStarted=false;
 const shortGate=new Promise<void>(resolve=>{releaseShort=resolve;});
 p.fetcher.mockImplementation(async(url,init)=>{
  const u=new URL(String(url));
  if(u.hostname==='api.notion.com'&&u.pathname==='/v1/data_sources/'+sourceId)return new Response('',{status:429,headers:{'Retry-After':'5'}});
  if(u.hostname==='api.notion.com'&&u.pathname==='/v1/users/'+identity.notionUserId){reporterStarted=true;await shortGate;return new Response('',{status:429,headers:{'Retry-After':'1'}});}
  return base(url,init);
 });
 async function progress(){const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('chirp-proof');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{return await new Promise<any>(resolve=>{const r=db.transaction('direct').objectStore('direct').get(draft.request.chirpId);r.onsuccess=()=>resolve(r.result);});}finally{db.close();}}
 const sending=sendSavedProof(9),outcome=sending.catch(()=>undefined);
 try{
  await vi.waitFor(()=>expect(reporterStarted).toBe(true));
  await vi.waitFor(()=>expect(p.fetcher.mock.calls.some(([url,init])=>String(url).endsWith('/backoff')&&JSON.parse(String(init?.body)).delayMs===5000)).toBe(true));
  const long=(await progress()).retryAt;releaseShort();await expect(sending).rejects.toThrow();
  expect((await progress()).retryAt).toBeGreaterThanOrEqual(long);expect(p.files.size).toBe(0);
  expect(p.fetcher.mock.calls.some(([url])=>String(url).endsWith('/reserve'))).toBe(false);
 }finally{releaseShort();await outcome;}
});

it('overlaps only the two screenshot roles while a held upload prevents context and card creation',async()=>{
 const p=provider(),base=p.fetcher.getMockImplementation()!;let release!:()=>void,held=false;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 p.fetcher.mockImplementation(async(url,init)=>{
  const u=new URL(String(url)),file=p.files.get(u.pathname.split('/')[3]!);
  if(u.hostname==='api.notion.com'&&u.pathname.endsWith('/send')&&file?.name==='annotated.png'){held=true;await gate;}
  return base(url,init);
 });
 const sending=sendSavedProof(9),outcome=sending.catch(()=>undefined);
 try{
  await vi.waitFor(()=>expect(held).toBe(true));
  await vi.waitFor(()=>expect([...p.files.values()].find(f=>f.name==='screenshot.png')?.status).toBe('uploaded'));
  expect([...p.files.values()].some(f=>f.name==='chirp-context.json')).toBe(false);expect(p.state).toBe('prepared');
  expect(p.fetcher.mock.calls.some(([url])=>String(url)==='https://api.notion.com/v1/pages')).toBe(false);
  release();await sending;expect(p.state).toBe('done');expect(p.files.size).toBe(3);
  const annotated=[...p.files].find(([,f])=>f.name==='annotated.png')!,original=[...p.files].find(([,f])=>f.name==='screenshot.png')!;
  expect(p.body.children.find((b:any)=>b.type==='image').image.file_upload.id).toBe(annotated[0]);
  expect(p.body.children.find((b:any)=>b.file?.name==='screenshot.png').file.file_upload.id).toBe(original[0]);
  const accesses=p.fetcher.mock.calls.filter(([url])=>String(url).endsWith('/v1/direct/access')).length;
  const providerRequests=p.fetcher.mock.calls.filter(([url])=>new URL(String(url)).hostname==='api.notion.com').length;
  expect(accesses).toBe(providerRequests);
 }finally{release();await outcome;}
});

it('settles both screenshot uploads after one fails and reuses the successful role on retry',async()=>{
 const p=provider(),base=p.fetcher.getMockImplementation()!;let release!:()=>void,secondStarted=false,fail=true,settled=false;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 p.fetcher.mockImplementation(async(url,init)=>{
  const u=new URL(String(url)),file=p.files.get(u.pathname.split('/')[3]!);
  if(u.hostname==='api.notion.com'&&u.pathname.endsWith('/send')){
   if(file?.name==='annotated.png'&&fail){fail=false;return new Response('',{status:503});}
   if(file?.name==='screenshot.png'){secondStarted=true;await gate;}
  }
  return base(url,init);
 });
 const sending=sendSavedProof(9),outcome=sending.catch(()=>undefined).finally(()=>{settled=true;});
 try{
  await vi.waitFor(()=>expect(secondStarted).toBe(true));
  expect(settled).toBe(false);expect((await readProof(9))?.state).toBe('sending');
  expect(p.files.size).toBe(2);expect(p.state).toBe('prepared');
  release();await expect(sending).rejects.toThrow();await outcome;
  expect((await readProof(9))?.state).toBe('failed');expect(p.state).toBe('prepared');
  expect(p.fetcher.mock.calls.some(([url])=>String(url).endsWith('/claim'))).toBe(false);
  const original=[...p.files].find(([,f])=>f.name==='screenshot.png')!;expect(original[1].status).toBe('uploaded');
  const originalSends=()=>p.fetcher.mock.calls.filter(([url])=>String(url).endsWith('/file_uploads/'+original[0]+'/send')).length;
  expect(originalSends()).toBe(1);await sendSavedProof(9);expect(p.state).toBe('done');expect(originalSends()).toBe(1);
  expect(p.fetcher.mock.calls.filter(([url])=>String(url)==='https://api.notion.com/v1/pages')).toHaveLength(1);
 }finally{release();await outcome;}
});

it('validates both local PNG roles before starting either provider upload',async()=>{
 const p=provider();draft.originalOutput=new Blob([new Uint8Array(bytes.length)],{type:'image/png'});await writeProof(draft);
 await expect(sendSavedProof(9)).rejects.toThrow('screenshot format');
 expect(p.files.size).toBe(0);expect(p.fetcher.mock.calls.some(([url])=>String(url)==='https://api.notion.com/v1/file_uploads')).toBe(false);
 expect(p.state).toBe('prepared');expect((await readProof(9))?.state).toBe('failed');
});

it('disconnect during both screenshot uploads blocks later uploads and card creation, then reconnect reuses completed roles',async()=>{
 const p=provider(),base=p.fetcher.getMockImplementation()!;let release!:()=>void,started=0;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 p.fetcher.mockImplementation(async(url,init)=>{
  const u=new URL(String(url)),file=p.files.get(u.pathname.split('/')[3]!);
  if(u.hostname==='api.notion.com'&&u.pathname.endsWith('/send')&&['annotated.png','screenshot.png'].includes(file?.name??'')){started++;await gate;}
  return base(url,init);
 });
 const before=await readProof(9),sending=sendSavedProof(9),outcome=sending.catch(()=>undefined);
 try{
  await vi.waitFor(()=>expect(started).toBe(2));
  await fakeBrowser.storage.local.remove('chirp:connection');release();
  await expect(sending).rejects.toThrow(/Reconnect/);await outcome;
  const failed=await readProof(9);expect(failed?.state).toBe('failed');expect(failed?.request).toEqual(before?.request);
  expect(new Uint8Array(await failed!.screenshot.arrayBuffer())).toEqual(bytes);
  expect(new Uint8Array(await failed!.originalOutput!.arrayBuffer())).toEqual(bytes);
  expect(p.files.size).toBe(2);expect([...p.files.values()].every(f=>f.status==='uploaded')).toBe(true);
  expect(p.state).toBe('prepared');expect(p.fetcher.mock.calls.some(([url])=>String(url).endsWith('/claim')||String(url)==='https://api.notion.com/v1/pages')).toBe(false);
  const ids=[...p.files.keys()],sends=()=>ids.map(id=>p.fetcher.mock.calls.filter(([url])=>String(url).endsWith('/file_uploads/'+id+'/send')).length);
  expect(sends()).toEqual([1,1]);
  await fakeBrowser.storage.local.set({'chirp:connection':{credential:'b'.repeat(43),session:identity}});
  await sendSavedProof(9);expect((await readProof(9))?.state).toBe('sent');expect(p.state).toBe('done');
  expect(sends()).toEqual([1,1]);expect(p.files.size).toBe(3);
  expect(p.fetcher.mock.calls.filter(([url])=>String(url)==='https://api.notion.com/v1/pages')).toHaveLength(1);
 }finally{release();await outcome;}
});
