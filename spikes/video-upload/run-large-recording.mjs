import {connect, until} from '../capture/durable/cdp.mjs';
import {open, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const c = await connect(18744), targets = [], versions = new Map(), errors = [];
const result = {complete:false, syntheticScene:true, realTabCapture:true, padded:false, reencoded:false, browser:c.info.Browser, checks:[]};
let extension;
const check = (name, passed) => { result.checks.push({name, passed:!!passed}); console.log(JSON.stringify({name, passed:!!passed})); };
c.on(e => {
  if (e.method === 'ServiceWorker.workerVersionUpdated') for (const v of e.params.versions) versions.set(v.versionId, v);
  if (e.method === 'ServiceWorker.workerErrorReported') errors.push(e.params.errorMessage);
  if (e.method === 'Runtime.exceptionThrown') errors.push(e.params.exceptionDetails.text);
  if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') errors.push('Runtime console error');
});
async function attach(targetId) {
  const {sessionId} = await c.send('Target.attachToTarget', {targetId, flatten:true});
  const evaluate = async expression => {
    const r = await c.send('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true}, sessionId);
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  return {targetId, sessionId, evaluate};
}
async function page(url) {
  const {targetId} = await c.send('Target.createTarget', {url}); targets.push(targetId);
  const p = await attach(targetId);
  await c.send('Page.enable', {}, p.sessionId);
  await until(async()=>{try{return await p.evaluate("document.readyState==='complete'&&location.href!=='about:blank'");}catch{return false;}}, 'page');
  return p;
}
try {
  await mkdir('/tmp/chirp-video-upload-data', {recursive:true});
  extension = await c.send('Extensions.loadUnpacked', {path:'/tmp/chirp-approved-video-extension'});
  const control = await page(`chrome-extension://${extension.id}/control.html`);
  await c.send('ServiceWorker.enable', {}, control.sessionId);
  const source = await page('http://127.0.0.1:18746/scene1?large=1');
  await c.send('Emulation.setDeviceMetricsOverride', {width:1280, height:720, deviceScaleFactor:1, mobile:false}, source.sessionId);
  const {targetInfos} = await c.send('Target.getTargets', {filter:[{type:'tab', exclude:false}]});
  const tab = targetInfos.find(t=>t.url==='http://127.0.0.1:18746/scene1?large=1');
  await c.send('Target.activateTarget', {targetId:tab.targetId});
  await c.send('Extensions.triggerAction', {id:extension.id, targetId:tab.targetId});
  const target = await until(async()=>(await c.send('Target.getTargets')).targetInfos.find(t=>t.url===`chrome-extension://${extension.id}/offscreen.html#large`), 'offscreen');
  const owner = await attach(target.targetId);
  await c.send('Runtime.enable', {}, owner.sessionId);
  const snapshot = () => owner.evaluate("summary?({...summary,recorderState:recorder?.state,tracks:stream?.getTracks().map(t=>t.readyState)}):null");
  await until(async()=>{const s=await snapshot();return s?.bytes>1024*1024;}, 'initial recording', 30000);
  const before = await control.evaluate("chrome.runtime.sendMessage({target:'worker',type:'report'})");
  const version = await until(()=>[...versions.values()].find(v=>v.scriptURL===`chrome-extension://${extension.id}/worker.js`&&v.runningStatus==='running'), 'worker');
  const beforeBytes = (await snapshot()).bytes;
  await c.send('ServiceWorker.stopWorker', {versionId:version.versionId}, control.sessionId);
  await until(()=>versions.get(version.versionId)?.runningStatus==='stopped', 'worker stopped');
  await until(async()=> (await snapshot()).bytes > beforeBytes + 2*1024*1024, 'worker-independent recording', 30000);
  check('large_recording_grows_with_worker_stopped', versions.get(version.versionId)?.runningStatus==='stopped');
  await c.send('Page.navigate', {url:'http://127.0.0.1:18746/scene2?large=1'}, source.sessionId);
  await until(()=>source.evaluate("location.pathname==='/scene2'&&document.readyState==='complete'"), 'navigation');
  let checkpoint = 0;
  const deadline = Date.now()+240000;
  while (true) {
    const s = await snapshot();
    if (s.error) throw Error(s.error);
    if (s.bytes > checkpoint + 10*1024*1024) { checkpoint=s.bytes; console.log(JSON.stringify({recordedBytes:s.bytes, status:s.status})); }
    if (s.status === 'stopped' && s.repair?.complete) { result.recording=s; break; }
    if (s.status === 'stopped' && s.repair?.complete===false) throw Error(s.repair.error);
    if (Date.now()>deadline) throw Error('Large recording deadline');
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  const s = result.recording;
  check('real_recording_at_least_200_decimal_MB_within_200_MiB', s.bytes>=200000000&&s.repair.outputBytes<=200*1024*1024);
  check('tracks_ended_and_spool_drained', s.tracks.every(t=>t==='ended')&&s.queuedBytes===0);
  check('browser_metadata_repair_complete', s.repair.complete&&s.repair.cues>0&&s.repair.peakReadBytes<=65536);
  const persisted = await owner.evaluate("dbPromise.then(db=>new Promise(resolve=>{const q=db.transaction('summary').objectStore('summary').get('last');q.onsuccess=()=>resolve(q.result);}));");
  check('large_summary_persisted', persisted?.bytes===s.bytes);
  const after = await control.evaluate("chrome.runtime.sendMessage({target:'worker',type:'report'})");
  check('replacement_worker_reads_stopped_offscreen_result', after.workerBootId!==before.workerBootId&&after.bytes===s.bytes);
  for (const [store, count, name] of [['chunks',s.chunks,'raw'],['repaired',s.repair.chunks,'fixed']]) {
    const file = await open('/tmp/chirp-video-upload-data/'+name+'.webm','w'), hash=createHash('sha256'); let bytes=0;
    try {
      for (let index=0; index<count; index++) {
        const value=await owner.evaluate(`dbPromise.then(db=>new Promise((resolve,reject)=>{const q=db.transaction('${store}').objectStore('${store}').get(${index});q.onerror=()=>reject(q.error);q.onsuccess=()=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(r.error);r.readAsDataURL(q.result);};}))`);
        const chunk=Buffer.from(value,'base64'); if(chunk.length>(store==='chunks'?1024*1024:65536))throw Error('Export bound');
        await file.writeFile(chunk);hash.update(chunk);bytes+=chunk.length;
      }
    } finally { await file.close(); }
    result[name]={bytes,sha256:hash.digest('hex')}; console.log(JSON.stringify({exported:name,bytes}));
  }
  check('large_export_sizes_match',result.raw.bytes===s.bytes&&result.fixed.bytes===s.repair.outputBytes);
  const wt=(await c.send('Target.getTargets')).targetInfos.find(t=>t.type==='service_worker'&&t.url===`chrome-extension://${extension.id}/worker.js`);
  const w=await attach(wt.targetId);await c.send('Runtime.enable',{},w.sessionId);await c.send('Log.enable',{},w.sessionId);
  check('observed_worker_and_owner_errors_clean',errors.length===0);result.errors=errors;
  result.complete=result.checks.every(x=>x.passed);
} catch(error) { result.error={name:error.name,message:error.message.slice(0,400)};process.exitCode=1; }
finally {
  if(extension)await c.send('Extensions.uninstall',{id:extension.id}).catch(()=>{});
  for(const targetId of targets)await c.send('Target.closeTarget',{targetId}).catch(()=>{});
  await writeFile('spikes/video-upload/results/live-large-recording.json',JSON.stringify(result,null,2)+'\n');c.close();console.log(JSON.stringify({complete:result.complete,error:result.error}));
}
