import {readFile,writeFile} from 'node:fs/promises';
import {connect,until} from './cdp.mjs';
const source=await readFile(new URL('../capture.js',import.meta.url),'utf8');
const c=await connect(18744),targets=[];
const result={complete:false,browser:c.info.Browser,calibration:[],wholeWork:[],limitations:['Synthetic native-fetch stub, no network/theme/extension-worker claim.','Fine elapsed reference is not CPU time; diagnostic adds bookkeeping.','Floor quantization models sensitivity, not actual browser coarsening/jitter.','Batch means and synchronous return p95 are not total per-request overhead p95.']};
const save=()=>writeFile('spikes/capture/results/measurement-review.json',JSON.stringify(result,null,2)+'\n');
const setup=`(()=>{
 const payload=JSON.stringify({email:'synthetic@example.invalid',token:'SYNTHETIC_TOKEN',items:Array.from({length:20},(_,id)=>({id,label:'safe fixture item'}))});
 window.__auditPayload=payload;
 window.__auditNative=function(input,init){
  if(window.__auditKind==='rejected-string')return Promise.reject(new TypeError('Synthetic fetch failed'));
  const response=()=>new Response(payload,{status:window.__auditKind==='success-get'?200:422,headers:{'Content-Type':'application/json'}});
  return input instanceof Request?input.text().then(response):Promise.resolve(response());
 };
 window.fetch=window.__auditNative;
 window.__auditArgs=()=>{const path=location.origin+'/synthetic?'+Array.from({length:20},(_,i)=>'field'+i+'=ordinary').join('&');return window.__auditKind==='failure-request'?[new Request(path,{method:'POST',body:payload})]:[path,window.__auditKind==='success-get'?undefined:{method:'POST',body:payload}];};
 window.__auditClock=()=>{let prev=performance.now(),step=Infinity;for(let i=0;i<10000;i++){const n=performance.now();if(n>prev)step=Math.min(step,n-prev);prev=n;}return Number.isFinite(step)?Math.round(step*1000):null;};
})()`;
async function page(){
 const{targetId}=await c.send('Target.createTarget',{url:'http://127.0.0.1:18743/?isolate=1'});targets.push(targetId);
 const{sessionId}=await c.send('Target.attachToTarget',{targetId,flatten:true});
 const evaluate=async expression=>{const r=await c.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 await until(()=>evaluate(`document.readyState==='complete'&&crossOriginIsolated`),'isolated fixture ready');
 await c.send('Page.bringToFront',{},sessionId);await evaluate(setup);return{evaluate};
}
const stats=v=>{const s=[...v].sort((a,b)=>a-b);return{n:s.length,meanUs:+(s.reduce((a,b)=>a+b,0)/s.length).toFixed(2),p95Us:+s[Math.ceil(s.length*.95)-1].toFixed(2),minUs:+s[0].toFixed(2),maxUs:+s.at(-1).toFixed(2)};};
try{
 const original='if (outermost) state.cpuUs += (now() - start) * 1000;';
 if(!source.includes(original))throw Error('Measurement source anchor changed');
 const helpers=`const auditSamples=[];function recordAudit(s){if(s.kind==='fetch')auditSamples.push({fineUs:s.cpuUs,coarseUs:s.auditCoarse||[0,0,0,0],segments:s.auditSegments||0});}window.__chirpTimerAudit={reset(){auditSamples.length=0;},read(){return auditSamples;}};\n`;
 const diagnostic=source.replace('  const native =',helpers+'  const native =').replace(original,`if(outermost){const end=now();state.cpuUs+=(end-start)*1000;state.auditSegments=(state.auditSegments||0)+1;state.auditCoarse ||= [0,0,0,0];for(let i=0;i<4;i++){const offset=i*.025;state.auditCoarse[i]+=(Math.floor((end+offset)/.1)-Math.floor((start+offset)/.1))*100;}}`).replace('if (active) sample(state.kind, state.cpuUs);','if(active){sample(state.kind,state.cpuUs);recordAudit(state);}');
 for(let round=0;round<2;round++)for(const kind of ['success-get','failure-string']){
  const p=await page();await p.evaluate(`window.__auditKind=${JSON.stringify(kind)}`);await p.evaluate(diagnostic);
  const data=await p.evaluate(`(async()=>{window.__chirpTimerAudit.reset();let errors=0;for(let i=0;i<200;i++){try{const r=await fetch(...window.__auditArgs());await r.text();}catch{errors++;}await window.__chirpSpike.flush();}const r=window.__chirpSpike.report();return{samples:window.__chirpTimerAudit.read(),clockStepUs:window.__auditClock(),visible:document.visibilityState,errors,captureFailures:r.pages.at(-1).captureFailures,pending:r.summary.pendingTimingSamples,readers:r.summary.activeReaders};})()`);
  const entry={round,kind,calls:data.samples.length,clockStepUs:data.clockStepUs,visible:data.visible,errors:data.errors,captureFailures:data.captureFailures,pending:data.pending,readers:data.readers,fine:stats(data.samples.map(s=>s.fineUs)),segments:{n:data.samples.length,min:Math.min(...data.samples.map(s=>s.segments)),max:Math.max(...data.samples.map(s=>s.segments)),mean:data.samples.reduce((n,s)=>n+s.segments,0)/data.samples.length},coarse:[0,1,2,3].map(i=>({offsetUs:i*25,...stats(data.samples.map(s=>s.coarseUs[i])),fineBelow200CoarseAtLeast200:data.samples.filter(s=>s.fineUs<200&&s.coarseUs[i]>=200).length,fineAtLeast200CoarseBelow200:data.samples.filter(s=>s.fineUs>=200&&s.coarseUs[i]<200).length}))};
  result.calibration.push(entry);await p.evaluate('window.__chirpSpike.stop()');await save();console.log(JSON.stringify({calibration:entry}));
 }
 for(const kind of ['success-get','failure-string','failure-request','rejected-string']){
  const p=await page();await p.evaluate(`window.__auditKind=${JSON.stringify(kind)}`);await p.evaluate(source);
  const blocks=[];
  for(let pair=0;pair<12;pair++)for(const mode of pair%2?['captured','native']:['native','captured']){
   const b=await p.evaluate(`(async()=>{const mode=${JSON.stringify(mode)};window.__chirpSpike.resume();const fn=mode==='native'?window.__auditNative:window.fetch;const sync=[];let errors=0;const started=performance.now();for(let i=0;i<100;i++){const args=window.__auditArgs(),t=performance.now();let promise;try{promise=fn(...args);}catch(e){errors++;sync.push((performance.now()-t)*1000);continue;}sync.push((performance.now()-t)*1000);try{const r=await promise;await r.text();}catch{errors++;}}if(mode==='captured')await window.__chirpSpike.flush();const elapsedUs=(performance.now()-started)*1000;const r=window.__chirpSpike.report();return{elapsedUs,meanElapsedUs:elapsedUs/100,sync,errors,visibility:document.visibilityState,clockStepUs:window.__auditClock(),captureFailures:r.pages.at(-1).captureFailures,pending:r.summary.pendingTimingSamples,readers:r.summary.activeReaders};})()`);
   blocks.push({pair,mode,...b});
  }
  const pairedMeanDeltas=Array.from({length:12},(_,i)=>blocks.find(b=>b.pair===i&&b.mode==='captured').meanElapsedUs-blocks.find(b=>b.pair===i&&b.mode==='native').meanElapsedUs);
  const entry={kind,blocks,pairedMeanDelta:stats(pairedMeanDeltas),synchronous:Object.fromEntries(['native','captured'].map(mode=>[mode,stats(blocks.filter(b=>b.mode===mode).flatMap(b=>b.sync))]))};
  result.wholeWork.push(entry);await p.evaluate('window.__chirpSpike.stop()');await save();console.log(JSON.stringify({kind,pairedMeanDelta:entry.pairedMeanDelta,synchronous:entry.synchronous}));
 }
 result.complete=true;await save();
}catch(e){result.error={name:e.name,message:e.message.slice(0,200)};await save();process.exitCode=1;console.log(JSON.stringify(result.error));}
finally{for(const targetId of targets)await c.send('Target.closeTarget',{targetId}).catch(()=>{});c.close();}
