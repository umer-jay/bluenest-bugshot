// Credential-free fixture diagnostics only: no headers, bodies, query values or blob IDs.
import type {BrowserContext,TestInfo} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
export function nativeDiagnostics(context:BrowserContext,info:TestInfo){
 const entries:unknown[]=[];const started=performance.now();
 const safe=(raw:string)=>{try{const u=new URL(raw);if(u.protocol==='chrome-extension:')return u.protocol+'//'+u.host+u.pathname;if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return u.origin+u.pathname;return u.protocol==='blob:'?'blob:[local-resource]':u.protocol+'[other-origin]';}catch{return '[unclassified]';}};
 const mark=(stage:string)=>entries.push({elapsedMs:Math.round(performance.now()-started),stage});
 context.on('console',m=>{if(m.type()==='error'){const loc=m.location();entries.push({kind:'console-error',code:m.text().match(/net::ERR_[A-Z0-9_]+/)?.[0]??'console-error',url:safe(loc.url),line:loc.lineNumber,column:loc.columnNumber});}});
 context.on('requestfailed',r=>entries.push({kind:'request-failed',url:safe(r.url()),method:r.method(),resource:r.resourceType(),code:r.failure()?.errorText.match(/net::ERR_[A-Z0-9_]+/)?.[0]??'unclassified'}));
 context.on('weberror',e=>entries.push({kind:'page-error',name:e.error().name,url:e.page()?safe(e.page()!.url()):'[no-page]'}));
 mark('context-ready');
 const save=()=>writeFile(info.outputPath('native-diagnostics.json'),JSON.stringify({test:info.title,scope:'credential-free native fixture',entries},null,2)+'\n');
 return {mark,save,async finish(){
  mark('cleanup-start');
  // Snapshot before closing even on a passing run; CI uploads only when the job fails.
  const pages=context.pages().filter(p=>/^chrome-extension:|^http:\/\/(?:127\.0\.0\.1|localhost)(?=[:/])/.test(p.url())).slice(-3);
  for(const [i,page] of pages.entries())try{await page.screenshot({path:info.outputPath('diagnostic-page-'+i+'.png'),timeout:3000});}catch{entries.push({kind:'screenshot-unavailable',url:safe(page.url())});}
  await save();
 }};
}
