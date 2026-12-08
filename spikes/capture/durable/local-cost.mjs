import { writeFile } from 'node:fs/promises';
import { researchSession } from './session.mjs';
const s = await researchSession(process.argv[2] || '/tmp/chirp-coverage-extension-20261208');
const runs = [];
const absolute=process.env.CHIRP_LOCAL_ABSOLUTE==='1';
const queryCount=Number(process.env.CHIRP_LOCAL_QUERY||0);
const plain=process.env.CHIRP_LOCAL_PLAIN==='1';
const output=process.env.CHIRP_MEASUREMENT_OUTPUT||'spikes/capture/results/current-local-cost.json';
try {
  for (let round = 0; round < 2; round++) for (const kind of ['success-string', 'failure-string', 'failure-request', 'failure-get']) {
    const p = await s.page(`http://127.0.0.1:18743/?isolate=1&cost=${round}-${kind}`);
    await p.show(); await p.evaluate(`window.__costNative=window.fetch`); await s.start(p);
    const result = await p.evaluate(`(async()=>{
      const kind=${JSON.stringify(kind)};
      const payload=JSON.stringify({email:'synthetic@example.invalid',token:'SYNTHETIC_TOKEN',message:'Contact synthetic@example.invalid',items:Array.from({length:20},(_,id)=>({id,label:'safe fixture item'}))});
      const stats=values=>{const v=[...values].sort((a,b)=>a-b);return {calls:v.length,medianMs:+v[Math.floor(v.length/2)].toFixed(3),p95Ms:+v[Math.ceil(v.length*.95)-1].toFixed(3)};};
      const native=[],captured=[];
      for(let i=0;i<300;i++)for(const mode of i%2?['captured','native']:['native','captured']){
        const path=${absolute ? 'location.origin' : "''"}+'/'+(kind.startsWith('success')?'ok':'fail')+${plain ? "''" : "'?case=current-'+i"}+${JSON.stringify(Array.from({length:queryCount},(_,i)=>'&field'+i+'=ordinary').join(''))};
        const args=kind==='failure-request'?[new Request(new URL(path,location.href),{method:'POST',body:payload})]:[path,kind==='failure-get'?undefined:{method:'POST',body:payload}];
        const start=performance.now();const r=await (mode==='native'?window.__costNative:window.fetch)(...args);await r.arrayBuffer();
        if(mode==='captured')await window.__chirpSpike.flush();
        (mode==='native'?native:captured).push(performance.now()-start);
      }
      const report=window.__chirpSpike.report();
      let previous=performance.now(),step=Infinity;for(let i=0;i<10000;i++){const n=performance.now();if(n>previous)step=Math.min(step,n-previous);previous=n;}
      return {crossOriginIsolated,visibility:document.visibilityState,payloadBytes:new TextEncoder().encode(payload).length,clockStepUs:Math.round(step*1000),overhead:report.pages.at(-1).overhead.fetch,nativeWall:stats(native),capturedWallIncludingFlush:stats(captured),captureFailures:report.pages.at(-1).captureFailures,pending:report.summary.pendingTimingSamples,readers:report.summary.activeReaders};
    })()`);
    runs.push({ round, kind, ...result });console.log(JSON.stringify(runs.at(-1))); await s.stop(p);
  }
  await writeFile(output, JSON.stringify({ complete: true, plainRootPaths:plain,absoluteURLs:absolute,queryCount, browser: s.client.info.Browser, runs, limitations: ['Fixed two rounds of 300 captured and 300 native calls per class; no selective repetition.', 'Instrumented synchronous elapsed CPU proxy excludes native waits; preemption and timer bookkeeping affect precision.', 'Captured wall time includes flush, including failed-body observation; native wall time does not.', 'Isolated loopback fixture, not a client-theme performance pass.'] }, null, 2) + '\n');
} finally { await s.close(); }
