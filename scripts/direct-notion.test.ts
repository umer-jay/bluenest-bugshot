import { expect,it,vi } from 'vitest';
import { DirectProofSender,type Record,type Permit,hash } from '../spikes/direct-notion/sender';
const identity={workspaceId:'55555555-5555-4555-8555-555555555555',notionUserId:'44444444-4444-4444-8444-444444444444',dataSourceId:'11111111-1111-4111-8111-111111111111',project:'Chirp proof'};
const id='d'.repeat(32),pageId='99999999-9999-4999-8999-999999999999';
function setup(){
 let now=Date.now(),rows=new Map<string,Record>(),deny=false,other=false,loss=false,queryEmpty=false,partLoss=false,limited=false,completeLoss=false,pageLimited=false;
 const files=new Map<string,{parts:Blob[];status:string}>();let creates=0,uploads=0;const sleeps:number[]=[];
 const permit=vi.fn(async():Promise<Permit>=>{if(deny)throw Error('Revoked');return {version:1,accessToken:'synthetic-private',...identity,...(other?{notionUserId:crypto.randomUUID()}:{})};});
 const network=vi.fn(async(url:any,init?:RequestInit)=>{
  expect(String(url)).toMatch(/^https:\/\/api.notion.com\/v1\//);expect(init?.redirect).toBe('error');expect(init?.credentials).toBe('omit');expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer synthetic-private');
  const path=new URL(url).pathname;
  if(limited){limited=false;return new Response('',{status:429,headers:{'Retry-After':'2'}});}
  if(path.endsWith('/query'))return Response.json({results:creates&&!queryEmpty?[{id:pageId,url:'https://app.notion.com/p/'+pageId.replaceAll('-','')}]:[],has_more:false});
  if(path==='/v1/file_uploads'){const uid=crypto.randomUUID();uploads++;files.set(uid,{parts:[],status:'pending'});return Response.json({id:uid,expiry_time:new Date(now+3600000).toISOString()});}
  if(path==='/v1/pages'){if(pageLimited){pageLimited=false;return new Response('',{status:429,headers:{'Retry-After':'2'}});}creates++;if(loss){loss=false;throw Error('synthetic lost reply');}return Response.json({id:pageId,url:'https://app.notion.com/p/'+pageId.replaceAll('-','')});}
  const uid=path.split('/')[3]!,file=files.get(uid)!;
  if(path.endsWith('/send')){const form=init?.body as FormData;file.parts[Number(form.get('part_number')??1)-1]=form.get('file') as Blob;if(!form.has('part_number'))file.status='uploaded';if(partLoss){partLoss=false;throw Error('synthetic lost part');}return Response.json({id:uid,status:file.status});}
  if(path.endsWith('/complete')){file.status='uploaded';if(completeLoss){completeLoss=false;throw Error('synthetic lost completion');}}return Response.json({id:uid,status:file.status});
 });
 const store={async get(key:string){return structuredClone(rows.get(key));},async put(row:Record){rows.set(row.id,structuredClone(row));}};
 const make=()=>new DirectProofSender({store,permit,fetch:network as typeof fetch,sleep:async(ms)=>{sleeps.push(ms);now+=ms;},now:()=>now});
 return {make,rows,store,files,network,permit,sleeps,get creates(){return creates;},get uploads(){return uploads;},deny(){deny=true;},other(){other=true;},losePage(empty=false){loss=true;queryEmpty=empty;},losePart(){partLoss=true;},limit(){limited=true;},loseComplete(){completeLoss=true;},limitPage(){pageLimited=true;}};
}
const small=()=>[{name:'note.txt',contentType:'text/plain',blob:new Blob(['Owned direct upload fixture'])}];
it('directly uploads three exact large parts, stores no credentials and resumes sent report without another create',async()=>{
 const s=setup(),blob=new Blob([new Uint8Array(21*1024*1024+13).fill(7)]);await s.make().prepare(id,[{name:'owned.pdf',contentType:'application/pdf',blob}]);const result=await s.make().send(id);expect(result.pageId).toBe(pageId);expect(s.creates).toBe(1);
 const file=[...s.files.values()][0]!;expect(file.parts.map(p=>p.size)).toEqual([10*1024*1024,10*1024*1024,1024*1024+13]);expect(await hash(new Blob(file.parts))).toBe(await hash(blob));
 const calls=s.network.mock.calls.length;expect(await s.make().send(id)).toEqual(result);expect(s.network).toHaveBeenCalledTimes(calls);expect(JSON.stringify([...s.rows.values()])).not.toMatch(/synthetic-private|accessToken|refresh_token/);
});
it('reconciles a lost create reply on restart and never repeats an uncertain create when query is empty',async()=>{
 const s=setup();await s.make().prepare(id,small());s.losePage();await expect(s.make().send(id)).rejects.toThrow();expect((await s.make().send(id)).pageId).toBe(pageId);expect(s.creates).toBe(1);
 const absent=setup();await absent.make().prepare(id,small());absent.losePage(true);await expect(absent.make().send(id)).rejects.toThrow();await expect(absent.make().send(id)).rejects.toThrow();expect(absent.creates).toBe(1);expect(absent.rows.get(id)?.pageState).toBe('uncertain');
});
it('starts a fresh upload generation after unknown part instead of replaying into the unknown upload',async()=>{
 const s=setup();await s.make().prepare(id,small());s.losePart();await expect(s.make().send(id)).rejects.toThrow();const first=[...s.files.keys()][0];expect(s.rows.get(id)?.files[0]?.inflight).toBe(1);await s.make().send(id);expect(s.uploads).toBe(2);expect(s.rows.get(id)?.files[0]?.uploadId).not.toBe(first);expect(s.creates).toBe(1);
});
it('persists Retry-After through sender restart, checks revocation/person before every request and retains the draft',async()=>{
 const s=setup();await s.make().prepare(id,small());s.limit();await expect(s.make().send(id)).rejects.toMatchObject({status:429});await s.make().send(id);expect(s.sleeps).toEqual([2000]);
 for(const mismatch of ['deny','other'] as const){const v=setup();await v.make().prepare(id,small());v[mismatch]();await expect(v.make().send(id)).rejects.toThrow();expect(v.network).not.toHaveBeenCalled();expect(v.rows.get(id)?.files[0]?.blob.size).toBeGreaterThan(0);}
});
it('refuses overwriting a saved ID and rejects changed file bytes before forwarding',async()=>{
 const s=setup();await s.make().prepare(id,small());await expect(s.make().prepare(id,small())).rejects.toThrow();const row=s.rows.get(id)!;row.files[0]!.blob=new Blob(['changed']);await s.make().send(id).catch(()=>{});expect(s.uploads).toBe(0);expect(s.creates).toBe(0);
});

it('reconciles a lost multipart completion on restart and safely retries a definitive page429',async()=>{
 const s=setup();await s.make().prepare(id,[{name:'owned.pdf',contentType:'application/pdf',blob:new Blob([new Uint8Array(21*1024*1024+1)])}]);s.loseComplete();await expect(s.make().send(id)).rejects.toThrow();expect(s.rows.get(id)?.files[0]?.parts).toEqual([1,2,3]);await s.make().send(id);expect(s.uploads).toBe(1);expect(s.creates).toBe(1);
 const limited=setup();await limited.make().prepare(id,small());limited.limitPage();await expect(limited.make().send(id)).rejects.toMatchObject({status:429});expect(limited.rows.get(id)?.pageState).toBe('new');await limited.make().send(id);expect(limited.sleeps).toEqual([2000]);expect(limited.creates).toBe(1);expect(limited.uploads).toBe(1);
});
