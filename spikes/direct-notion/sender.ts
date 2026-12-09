/** Isolated feasibility experiment. Not imported by the product extension. */
export interface Permit {
  version: 1; accessToken: string; workspaceId: string; notionUserId: string;
  dataSourceId: string; project: string;
}
export interface InputFile { name: string; contentType: string; blob: Blob }
interface SavedFile extends InputFile {
  digest: string; uploadId?: string | undefined; expiresAt?: number | undefined; parts: number[];
  inflight?: number | undefined; complete: boolean;
}
export interface Record {
  id: string; workspaceId: string; notionUserId: string; dataSourceId: string; project: string;
  files: SavedFile[]; pageState: 'new'|'uncertain'|'sent'; pageId?: string; pageUrl?: string;
  retryAt: number;
}
export interface Store { get(id:string):Promise<Record|undefined>; put(value:Record):Promise<void> }
interface Deps {store:Store; permit():Promise<Permit>; fetch:typeof fetch; sleep(ms:number):Promise<void>; now():number}
const SINGLE=20*1024*1024, PART=10*1024*1024;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail=()=>new Error('Direct proof paused. Saved files and report ID are kept.');
export class DirectFailure extends Error {
  constructor(readonly status:number,readonly uncertain=false){super('Direct proof paused. Saved files and report ID are kept.');}
}
export async function hash(blob:Blob){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');}
function validPermit(v:Permit):boolean{
  return v.version===1&&typeof v.accessToken==='string'&&v.accessToken.length>0&&v.accessToken.length<=8192&&
    [v.workspaceId,v.notionUserId,v.dataSourceId].every(s=>UUID.test(s))&&typeof v.project==='string'&&v.project.length>0&&v.project.length<=100;
}
export class DirectProofSender {
  constructor(private d:Deps){}
  async prepare(id:string,files:InputFile[]):Promise<void>{
    if(!/^[a-f0-9]{32}$/.test(id)||files.length<1||files.length>3)throw fail();
    if(await this.d.store.get(id))throw fail(); // Never overwrite a frozen proof.
    const permit=await this.d.permit();if(!validPermit(permit))throw fail();
    const saved:SavedFile[]=[];
    for(const file of files){
      if(!/^[^\x00-\x1f/\\]{1,100}$/.test(file.name)||!['image/png','application/pdf','text/plain'].includes(file.contentType)||file.blob.size<1||file.blob.size>32*1024*1024)throw fail();
      saved.push({...file,digest:await hash(file.blob),parts:[],complete:false});
    }
    await this.d.store.put({id,workspaceId:permit.workspaceId,notionUserId:permit.notionUserId,dataSourceId:permit.dataSourceId,project:permit.project,files:saved,pageState:'new',retryAt:0});
  }
  private async request(row:Record,path:string,method='GET',body?:object|FormData):Promise<any>{
    if(!/^\/(?:data_sources\/[a-f0-9-]{36}(?:\/query)?|file_uploads(?:\/[a-f0-9-]{36}(?:\/(?:send|complete))?)?|pages)$/.test(path))throw fail();
    if(row.retryAt>this.d.now())await this.d.sleep(row.retryAt-this.d.now());
    // Fresh server-side queue/revocation check for every provider request. The token never reaches
    // a caller, page, persistent record, console or error, and only this fixed API origin receives it.
    const p=await this.d.permit();if(!validPermit(p)||p.workspaceId!==row.workspaceId||p.notionUserId!==row.notionUserId||p.dataSourceId!==row.dataSourceId||p.project!==row.project)throw fail();
    let response:Response;
    try{
      response=await this.d.fetch('https://api.notion.com/v1'+path,{method,redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(60_000),headers:{Authorization:'Bearer '+p.accessToken,'Notion-Version':'2026-12-01',...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
    }catch{throw new DirectFailure(503,true);}
    if(response.status===429){
      const raw=response.headers.get('Retry-After');const seconds=raw&&/^\d+(\.\d+)?$/.test(raw)?Number(raw):raw?Math.max(0,(Date.parse(raw)-this.d.now())/1000):1;
      row.retryAt=this.d.now()+Math.max(1000,Number.isFinite(seconds)?seconds*1000:1000);await this.d.store.put(row);
    }
    if(!response.ok){await response.body?.cancel();throw new DirectFailure(response.status,response.status>=500);}
    // Bound metadata; signed file downloads happen only in the separate verifier.
    if(!response.body)throw new DirectFailure(502,true);
    const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024*1024){await reader.cancel();throw new DirectFailure(502,true);}chunks.push(value);}}finally{reader.releaseLock();}
    const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
    try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new DirectFailure(502,true);}
  }
  private async lookup(row:Record):Promise<boolean>{
    const result=await this.request(row,`/data_sources/${row.dataSourceId}/query`,'POST',{filter:{property:'Chirp ID',rich_text:{equals:row.id}},page_size:2});
    if(!Array.isArray(result.results)||result.has_more===true||result.results.length>1)throw fail();
    if(result.results.length===1){await this.markSent(row,result.results[0]);return true;}return false;
  }
  private async markSent(row:Record,page:any){
    if(!UUID.test(page?.id??'')||typeof page.url!=='string')throw fail();
    const u=new URL(page.url);if(u.protocol!=='https:'||!['www.notion.so','notion.so','app.notion.com'].includes(u.hostname)||u.username||u.password)throw fail();
    row.pageState='sent';row.pageId=page.id;row.pageUrl=u.href;await this.d.store.put(row);
  }
  async send(id:string):Promise<{pageId:string;pageUrl:string}>{
    const row=await this.d.store.get(id);if(!row)throw fail();
    if(row.pageState==='sent')return {pageId:row.pageId!,pageUrl:row.pageUrl!};
    if(await this.lookup(row))return {pageId:row.pageId!,pageUrl:row.pageUrl!};
    if(row.pageState==='uncertain')throw fail(); // An absent query result NEVER authorizes a second create.
    for(const file of row.files){
      if(await hash(file.blob)!==file.digest)throw fail();
      const count=file.blob.size<=SINGLE?1:Math.ceil(file.blob.size/PART);
      if(file.inflight!==undefined||!file.expiresAt||file.expiresAt<=this.d.now()){
        file.uploadId=undefined;file.parts=[];file.complete=false;file.inflight=undefined;
      }
      if(!file.uploadId){
        const created=await this.request(row,'/file_uploads','POST',{mode:count===1?'single_part':'multi_part',filename:file.name,content_type:file.contentType,...(count>1?{number_of_parts:count}:{})});
        const expiry=Date.parse(created.expiry_time)-60_000;if(!UUID.test(created.id??'')||!Number.isFinite(expiry)||expiry<=this.d.now())throw fail();
        file.uploadId=created.id;file.expiresAt=expiry;await this.d.store.put(row);
      }
      for(let part=1;part<=count;part++){
        if(file.parts.includes(part))continue;
        const body=new FormData(),start=count===1?0:(part-1)*PART;
        body.set('file',file.blob.slice(start,count===1?file.blob.size:Math.min(start+PART,file.blob.size),file.contentType),file.name);
        if(count>1)body.set('part_number',String(part));
        file.inflight=part;await this.d.store.put(row);
        try{
          const result=await this.request(row,`/file_uploads/${file.uploadId}/send`,'POST',body);
          if(result.id!==file.uploadId||!['pending','uploaded'].includes(result.status)||(count===1&&result.status!=='uploaded'))throw fail();
          file.parts.push(part);file.inflight=undefined;file.complete=count===1;await this.d.store.put(row);
        }catch(error){
          // 429/401 are definitive non-acceptance. Anything else stays unknown and starts a new
          // upload generation on the next explicit send, never replays an unknown provider part.
          if(error instanceof DirectFailure&&[401,429].includes(error.status)){file.inflight=undefined;await this.d.store.put(row);}throw error;
        }
      }
      if(!file.complete){
        const current=await this.request(row,`/file_uploads/${file.uploadId}`);
        if(current.id!==file.uploadId)throw fail();
        if(['expired','failed'].includes(current.status)){file.expiresAt=0;await this.d.store.put(row);throw fail();}
        if(current.status!=='uploaded'){
          const result=await this.request(row,`/file_uploads/${file.uploadId}/complete`,'POST');if(result.id!==file.uploadId||result.status!=='uploaded')throw fail();
        }
        file.complete=true;await this.d.store.put(row);
      }
    }
    // A different invocation may have completed between uploads; the browser adapter serializes
    // all proof sends under one Web Lock. Other installations/cross-device sends are not supported.
    if(await this.lookup(row))return {pageId:row.pageId!,pageUrl:row.pageUrl!};
    row.pageState='uncertain';await this.d.store.put(row); // Commit BEFORE provider mutation.
    const text=(content:string)=>[{type:'text',text:{content}}];
    let page:any;
    try { page=await this.request(row,'/pages','POST',{parent:{type:'data_source_id',data_source_id:row.dataSourceId},properties:{Name:{title:text('[TEST] Chirp direct browser upload')},'Chirp ID':{rich_text:text(row.id)},'Reported by':{people:[{id:row.notionUserId}]},Priority:{select:{name:'Medium'}},Project:{select:{name:row.project}}},children:row.files.map(file=>({object:'block',type:file.contentType==='image/png'?'image':'file',[file.contentType==='image/png'?'image':'file']:{type:'file_upload',file_upload:{id:file.uploadId},...(file.contentType==='image/png'?{}:{name:file.name})}}))});
    } catch(error) {
      if(error instanceof DirectFailure&&[401,429].includes(error.status)){row.pageState='new';await this.d.store.put(row);}
      throw error;
    }
    await this.markSent(row,page);return {pageId:row.pageId!,pageUrl:row.pageUrl!};
  }
}
