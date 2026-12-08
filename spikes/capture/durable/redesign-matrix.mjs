import{readFile,writeFile}from'node:fs/promises';
import{createHash}from'node:crypto';
import{browser}from'./redesign-browser.mjs';
import{contract,assess,stats}from'./measurement-decision.mjs';
const source=await readFile(new URL('../capture.js',import.meta.url),'utf8');
const output='spikes/capture/results/redesign-matrix.json';
const b=await browser();
const result={schemaVersion:1,sourceSHA256:createHash('sha256').update(source).digest('hex'),browser:b.c.info.Browser,contract,controls:[],matrix:[],reporting:[],pilot:[],complete:false,limitations:['Synthetic stub; elapsed costs are not CPU or total request p95.','Reader peak probe wraps stream getReader/cancel and adds harness overhead.','No collector/worker/bridge code changes or extension-worker verification.']};
const save=()=>writeFile(output,JSON.stringify(result,null,2)+'\n');
const setup=`(()=>{
 window.__kind='failure-string';window.__payload=JSON.stringify({email:'synthetic@example.invalid',token:'SYNTHETIC_TOKEN',items:Array.from({length:20},(_,id)=>({id,label:'safe fixture item'}))});window.__large=JSON.stringify({token:'SYNTHETIC_TOKEN',data:'x'.repeat(8192)});window.__expectedError=new TypeError('Synthetic rejection');
 window.__native=function(input){if(window.__kind==='rejected-string')return Promise.reject(window.__expectedError);const make=()=>new Response(window.__kind==='over-cap'?window.__large:window.__payload,{status:window.__kind==='success-get'?200:422,headers:{'Content-Type':'application/json'}});return input instanceof Request?input.text().then(make):Promise.resolve(make());};window.fetch=window.__native;
 window.__args=()=>{const url=location.origin+'/synthetic?'+Array.from({length:20},(_,i)=>'field'+i+'=ordinary').join('&');const data=window.__kind==='over-cap'?window.__large:window.__payload;return ['failure-request','concurrent-eight','reader-saturation'].includes(window.__kind)?[new Request(url,{method:'POST',body:data})]:[url,window.__kind==='success-get'?undefined:{method:'POST',body:data}];};
 const getReader=ReadableStream.prototype.getReader;window.__readerCount=0;window.__peakReaders=0;ReadableStream.prototype.getReader=function(...args){const r=getReader.apply(this,args),cancel=r.cancel;let released=false;window.__readerCount++;window.__peakReaders=Math.max(window.__peakReaders,window.__readerCount);r.cancel=function(...args){if(!released){released=true;window.__readerCount--;}return cancel.apply(this,args);};return r;};
 window.__clock=()=>{let prev=performance.now(),step=Infinity;for(let i=0;i<10000;i++){const n=performance.now();if(n>prev)step=Math.min(step,n-prev);prev=n;}return Number.isFinite(step)?Math.round(step*1000):null;};
 window.__block=async(mode)=>{window.__chirpSpike.clear();window.__peakReaders=window.__readerCount;const fn=mode==='native'?window.__native:window.fetch,synchronousUs=[];let errors=0,bodyMatches=true,errorIdentity=true;const group=window.__kind==='concurrent-eight'?8:window.__kind==='reader-saturation'?32:1;const t0=performance.now();for(let i=0;i<100;i+=group){const calls=[];for(let j=i;j<Math.min(100,i+group);j++){const args=window.__args(),start=performance.now();let promise;try{promise=fn(...args);}catch(e){errors++;errorIdentity&&=e===window.__expectedError;synchronousUs.push((performance.now()-start)*1000);continue;}synchronousUs.push((performance.now()-start)*1000);calls.push(promise.then(r=>r.text()).then(text=>{bodyMatches&&=text===(window.__kind==='over-cap'?window.__large:window.__payload);},e=>{errors++;errorIdentity&&=e===window.__expectedError;}));}await Promise.all(calls);}const flushStart=performance.now();await window.__chirpSpike.flush();const end=performance.now();return{complete:true,calls:100,synchronousUs,completedUs:(end-t0)*1000,deferredFlushUs:(end-flushStart)*1000,errors,bodyMatches,errorIdentity,peakReaders:window.__peakReaders,visibility:document.visibilityState,clockStepUs:window.__clock()};};
})()`;
async function page(){const p=await b.page('http://127.0.0.1:18743/?isolate=1');await p.ready();await p.show();if(!await p.evaluate('crossOriginIsolated'))throw Error('Isolation required');await p.evaluate(setup);await p.evaluate(source);return p;}
async function diagnostics(p){return p.evaluate(`(()=>{const r=window.__chirpSpike.report(),page=r.pages.at(-1),serialized=JSON.stringify(page.events);return{captureFailures:page.captureFailures,pending:r.summary.pendingTimingSamples,readers:r.summary.activeReaders,readerLimitOmissions:page.readerLimitOmissions,masking:!serialized.includes('synthetic@example.invalid')&&!serialized.includes('SYNTHETIC_TOKEN'),bodyLimitOmission:serialized.includes('[omitted: body limit]'),readerLimitOmission:serialized.includes('[omitted: reader limit]'),unreadableOmission:serialized.includes('[omitted: unreadable body]')};})()`);}
try{
 // Fault injection is confined to disposable fixture contexts; collector source is untouched.
 for(const name of ['delayed-observer','delayed-report','rejection-identity','failed-read']){
  const p=await page();let detail;
  if(name==='delayed-observer'||name==='failed-read'){
   await p.evaluate(`Response.prototype.clone=function(){return new Response(new ReadableStream({start(controller){${name==='failed-read'?"controller.error(new Error('Synthetic clone read failure'));":"setTimeout(()=>{controller.enqueue(new TextEncoder().encode(window.__payload));controller.close();},25);"}}}),{status:422});};`);
   detail=await p.evaluate(`(async()=>{const t=performance.now(),promise=fetch(...window.__args()),syncUs=(performance.now()-t)*1000;const text=await(await promise).text();const flushStart=performance.now();await window.__chirpSpike.flush();return{syncUs,flushUs:(performance.now()-flushStart)*1000,callerBodyUnchanged:text===window.__payload};})()`);Object.assign(detail,await diagnostics(p));
  }else if(name==='delayed-report')detail=await p.evaluate(`(()=>{const report=window.__chirpSpike.report;window.__chirpSpike.report=function(){const end=performance.now()+20;while(performance.now()<end){}return report();};const start=performance.now();window.__chirpSpike.report();return{elapsedUs:(performance.now()-start)*1000};})()`);
  else{await p.evaluate(`window.__kind='rejected-string'`);detail=await p.evaluate(`(async()=>{let same=false;try{await fetch(...window.__args());}catch(e){same=e===window.__expectedError;}await window.__chirpSpike.flush();return{same};})()`);}
  const passed=name==='delayed-observer'?detail.callerBodyUnchanged&&detail.flushUs>=20000&&detail.flushUs>detail.syncUs:name==='failed-read'?detail.callerBodyUnchanged&&detail.unreadableOmission&&detail.pending===0&&detail.readers===0:name==='delayed-report'?detail.elapsedUs>=19000:detail.same;
  result.controls.push({name,passed,detail});await save();await p.close();
 }
 const empty={schemaVersion:1,sourceSHA256:result.sourceSHA256,controls:[],matrix:[],reporting:[],pilot:[]};
 result.controls.push({name:'missing-block',passed:assess(empty).gaps.includes('matrix:success-get')});
 const timed={...empty,matrix:[{name:'success-get',blocks:Array.from({length:24},(_,i)=>({pair:Math.floor(i/2),mode:i%2?'captured':'native',complete:false,error:'TimeoutError'}))}]};
 result.controls.push({name:'timeout-block',passed:assess(timed).gaps.includes('block:success-get:0:native')});await save();
 if(result.controls.some(c=>!c.passed))throw Error('Runner control failed; matrix not run');
 for(const name of contract.matrix.cases){
  const p=await page();await p.evaluate(`window.__kind=${JSON.stringify(name)}`);const cell={name,blocks:[]};result.matrix.push(cell);
  for(let pair=0;pair<12;pair++)for(const mode of pair%2?['captured','native']:['native','captured']){
   try{const data=await p.evaluate(`window.__block('${mode}')`);Object.assign(data,await diagnostics(p));cell.blocks.push({pair,mode,...data});}catch(e){cell.blocks.push({pair,mode,complete:false,error:e.message.slice(0,150)});}
   await save();
  }
  cell.pairedCompletedMeanDeltaUs=stats(Array.from({length:12},(_,pair)=>{const n=cell.blocks.find(x=>x.pair===pair&&x.mode==='native'),c=cell.blocks.find(x=>x.pair===pair&&x.mode==='captured');return(n.complete&&c.complete)?(c.completedUs-n.completedUs)/100:NaN;}));
  console.log(JSON.stringify({name,blocks:cell.blocks.length,pairedMeanDeltaUs:cell.pairedCompletedMeanDeltaUs.mean,peak:Math.max(...cell.blocks.map(x=>x.peakReaders||0))}));await save();await p.close();
 }
 for(const buffer of ['empty','full']){
  const p=await page();await p.evaluate(`window.__chirpSpike.clear();${buffer==='full'?"for(let i=0;i<300;i++)document.getElementById('fixture-action').click();":''}`);
  for(const operation of ['report','persistence']){
   const cell={buffer,operation,samples:[]};result.reporting.push(cell);
   for(let i=0;i<24;i++)cell.samples.push(await p.evaluate(`new Promise(resolve=>{requestAnimationFrame(()=>{const started=performance.now();${operation==='report'?"const output=JSON.stringify(window.__chirpSpike.report());":"window.dispatchEvent(new PageTransitionEvent('pagehide'));const output=sessionStorage.getItem('__chirpSpikePagesV2')||'';"}const ended=performance.now();requestAnimationFrame(()=>resolve({elapsedUs:(ended-started)*1000,nextFrameMs:performance.now()-started,outputBytes:new TextEncoder().encode(output).length,visibility:document.visibilityState,clockStepUs:window.__clock()}));});})`));
   await save();
  }await p.close();
 }
 result.complete=true;result.assessment=assess(result);await save();
}catch(e){result.error={name:e.name,message:e.message.slice(0,250)};result.assessment=assess(result);await save();process.exitCode=1;console.log(JSON.stringify(result.error));}
finally{await b.close();}
