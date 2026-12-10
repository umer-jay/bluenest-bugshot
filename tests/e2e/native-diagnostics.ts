// Credential-free fixture diagnostics only: no headers, bodies, query values or blob IDs.
import type {BrowserContext,TestInfo,Page} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
export function nativeDiagnostics(context:BrowserContext,info:TestInfo){
 const entries:unknown[]=[];const started=performance.now();
 const pageBlobs=new Map<Page,unknown>();const blobEvents:unknown[]=[];
 const ready=(async()=>{
 await context.exposeBinding('__nativeBlobEvent',(source,value)=>{
  if(!source.frame.url().startsWith('chrome-extension:')||!value||typeof value!=='object')return;
  const r=value as Record<string,unknown>;
  if(!['create','revoke','image-assign','image-error'].includes(String(r.event)))return;
  blobEvents.push({elapsedMs:Math.round(performance.now()-started),page:safe(source.frame.url()),event:r.event,
   document:typeof r.document==='number'&&Number.isFinite(r.document)?r.document:null,
   label:Number.isSafeInteger(r.label)?r.label:null,kind:['Blob','File','MediaSource'].includes(String(r.kind))?r.kind:undefined,
   bytes:Number.isSafeInteger(r.bytes)?r.bytes:undefined,type:typeof r.type==='string'&&/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(r.type)?r.type:undefined,
   revoked:typeof r.revoked==='boolean'?r.revoked:undefined,sites:Array.isArray(r.sites)?r.sites.filter(v=>typeof v==='string'&&/^[a-zA-Z0-9_./-]+:\d+:\d+$/.test(v)).slice(0,3):[]});
 });
 await context.addInitScript(()=>{
  if(location.protocol!=='chrome-extension:')return;
  const records:unknown[]=[],known=new Map<string,{label:number;kind:string;bytes:number|null;type:string|null;revoked:boolean}>(),seen=new WeakSet<HTMLImageElement>();let sequence=0;
  const emit=(record:unknown)=>{records.push(record);void (globalThis as any).__nativeBlobEvent({...record as object,document:performance.timeOrigin}).catch(()=>{records.push({event:'bridge-unavailable'});});};
  const sites=()=>String(new Error().stack).split('\n').map(line=>line.match(/chrome-extension:\/\/[^/]+\/([^\s)?]+:\d+:\d+)/)?.[1]).filter(Boolean).slice(0,3);
  const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);
  URL.createObjectURL=object=>{const value=create(object),meta={label:++sequence,kind:object instanceof File?'File':object instanceof Blob?'Blob':'MediaSource',bytes:object instanceof Blob?object.size:null,type:object instanceof Blob?object.type:null,revoked:false};known.set(value,meta);emit({event:'create',...meta,sites:sites()});return value;};
  URL.revokeObjectURL=value=>{const meta=known.get(value);if(meta){meta.revoked=true;emit({event:'revoke',label:meta.label,sites:sites()});}revoke(value);};
  const descriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')!;
  Object.defineProperty(HTMLImageElement.prototype,'src',{...descriptor,set(this:HTMLImageElement,value:string){
   const meta=known.get(String(value));if(meta)emit({event:'image-assign',label:meta.label,revoked:meta.revoked,sites:sites()});
   if(!seen.has(this)){seen.add(this);this.addEventListener('error',()=>{const failed=known.get(this.currentSrc||this.src);emit({event:'image-error',label:failed?.label??null,revoked:failed?.revoked??null});});}
   descriptor.set!.call(this,value);
  }});
  (globalThis as any).__nativeBlobDiagnostics={records};
 });
 })();
 const safe=(raw:string)=>{try{const u=new URL(raw);if(u.protocol==='chrome-extension:')return u.protocol+'//'+u.host+u.pathname;if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return u.origin+u.pathname;return u.protocol==='blob:'?'blob:[local-resource]':u.protocol+'[other-origin]';}catch{return '[unclassified]';}};
 const mark=(stage:string)=>entries.push({elapsedMs:Math.round(performance.now()-started),stage});
 context.on('console',m=>{if(m.type()==='error'){const loc=m.location();entries.push({elapsedMs:Math.round(performance.now()-started),kind:'console-error',code:m.text().match(/net::ERR_[A-Z0-9_]+/)?.[0]??'console-error',url:safe(loc.url),line:loc.lineNumber,column:loc.columnNumber});}});
 context.on('requestfailed',r=>entries.push({elapsedMs:Math.round(performance.now()-started),kind:'request-failed',url:safe(r.url()),method:r.method(),resource:r.resourceType(),code:r.failure()?.errorText.match(/net::ERR_[A-Z0-9_]+/)?.[0]??'unclassified'}));
 context.on('weberror',e=>entries.push({elapsedMs:Math.round(performance.now()-started),kind:'page-error',name:e.error().name,url:e.page()?safe(e.page()!.url()):'[no-page]'}));
 mark('context-ready');
 const save=async()=>{
  for(const page of context.pages())if(page.url().startsWith('chrome-extension:'))try{const events=await page.evaluate(()=>(globalThis as any).__nativeBlobDiagnostics?.records??[]);pageBlobs.set(page,{url:safe(page.url()),events});}catch{/* A closed page keeps its last safe snapshot. */}
  await writeFile(info.outputPath('native-diagnostics.json'),JSON.stringify({test:info.title,scope:'credential-free native fixture',entries,blobEvents,blobLifetimes:[...pageBlobs.values()]},null,2)+'\n');
 };
 return {ready,mark,save,async finish(){
  mark('cleanup-start');
  // Snapshot before closing even on a passing run; CI uploads only when the job fails.
  const pages=context.pages().filter(p=>/^chrome-extension:|^http:\/\/(?:127\.0\.0\.1|localhost)(?=[:/])/.test(p.url())).slice(-3);
  for(const [i,page] of pages.entries())try{await page.screenshot({path:info.outputPath('diagnostic-page-'+i+'.png'),timeout:3000});}catch{entries.push({elapsedMs:Math.round(performance.now()-started),kind:'screenshot-unavailable',url:safe(page.url())});}
  await save();
 }};
}
