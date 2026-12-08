import { writeFile } from 'node:fs/promises';
import { researchSession } from './session.mjs';
import { until } from './cdp.mjs';
const s = await researchSession(process.argv[2] || '/tmp/chirp-coverage-extension-20261208');
const runs = [], registrations = [], versions = new Map();
s.client.on(e => { if (e.method === 'ServiceWorker.workerVersionUpdated') for (const v of e.params.versions) versions.set(v.versionId, v); });
const p = await s.page('http://127.0.0.1:18743/');
await s.client.send('ServiceWorker.enable', {}, p.sessionId);
const sample = () => p.evaluate(`(async()=>{
  await window.__chirpSpike?.flush();
  const current=window.__chirpSpike?.report().pages.at(-1);
  const requests=(current?.events||[]).filter(e=>e.kind==='request'&&e.url.includes('case=early-'));
  const resource=performance.getEntriesByType('resource').filter(e=>e.name.includes('case=early-'));
  return {firstScript:window.__early,intercepted:requests.length,failedBodies:requests.filter(e=>typeof e.responseBody==='string').length,bodiesSanitized:requests.length===2&&requests.every(e=>e.responseBody?.includes('████')&&!['synthetic@example.invalid','SYNTHETIC_PASSWORD','SYNTHETIC_TOKEN','4111111111111111'].some(v=>e.responseBody.includes(v))),earlyConsole:(current?.events||[]).some(e=>e.message?.includes('SYNTHETIC_EARLY_CONSOLE')),fallbackEntries:resource.length,fallbackStatuses:resource.filter(e=>e.responseStatus===422).length,beforeAttachEntries:current?.resourceTiming.beforeFetchXhr,pending:window.__chirpSpike?.report().summary.pendingTimingSamples};
})()`);
try {
  await s.start(p);
  await s.control.evaluate(`chrome.scripting.registerContentScripts([{id:'chirp-preflight-marker',matches:['http://127.0.0.1/*'],js:['early-marker.js'],world:'MAIN',runAt:'document_start',persistAcrossSessions:false}])`);
  for (const mode of ['warm', 'terminated']) for (let i = 0; i < 5; i++) {
    if (mode === 'terminated') {
      await s.report();
      const v = await until(() => [...versions.values()].find(v => v.scriptURL === `chrome-extension://${s.extension.id}/worker.js` && v.runningStatus === 'running'), 'running worker version');
      await s.client.send('ServiceWorker.stopWorker', { versionId: v.versionId }, p.sessionId);
      await until(() => versions.get(v.versionId)?.runningStatus === 'stopped', 'worker stopped');
    }
    await p.navigate(`http://127.0.0.1:18743/early/${mode}-${i}`);
    await until(() => p.evaluate('window.__early?.complete && !!window.__chirpSpike'), 'early fixture and collector');
    runs.push({ mode, index: i, ...await sample(), registeredCount: await s.control.evaluate('chrome.scripting.getRegisteredContentScripts().then(x=>x.length)') });
  }
  // Test capability, not just registration's return value. No permission is added.
  const registration = await s.control.evaluate(`(async()=>{try{await chrome.scripting.registerContentScripts([{id:'chirp-early-marker',matches:['http://127.0.0.1/*'],js:['early-marker.js'],world:'MAIN',runAt:'document_start',persistAcrossSessions:false}]);return {accepted:true};}catch(e){return {accepted:false,error:String(e)};}})()`);
  registrations.push(registration);
  if (registration.accepted) {
    for (let i = 0; i < 3; i++) {
      await p.navigate(`http://127.0.0.1:18743/early/registered-${i}`);
      await until(() => p.evaluate('window.__early?.complete && !!window.__chirpSpike'), 'registered fixture');
      registrations.push({ index: i, ...await sample() });
    }
    const other = await s.page('http://127.0.0.1:18743/early/unconsented');
    await until(() => other.evaluate('window.__early?.complete'), 'unconsented fixture');
    registrations.push({ unconsentedTab: true, ...await other.evaluate('window.__early') });
    await s.control.evaluate(`chrome.scripting.unregisterContentScripts({ids:['chirp-early-marker']})`);
  }
  await s.stop(p);
  const remaining = await s.control.evaluate("chrome.scripting.getRegisteredContentScripts().then(x=>x.filter(r=>/^chirp-(main|bridge)-/.test(r.id)).length)");
  await p.navigate('http://127.0.0.1:18743/early/after-stop');
  await until(()=>p.evaluate('window.__early?.complete'),'stopped fixture');
  const stopped = await p.evaluate('window.__early');
  const assertions = {allTwentyRequestsIntercepted:runs.every(r=>r.intercepted===2),allFailedBodiesSanitized:runs.every(r=>r.bodiesSanitized),allFirstConsoleMessagesCaptured:runs.every(r=>r.earlyConsole),noCaptureInUnconsentedTab:registrations.find(r=>r.unconsentedTab)?.hookAtFirstScript===false,registrationsRemovedOnStop:remaining===0,noFirstScriptCaptureAfterStop:!stopped.hookAtFirstScript};
  if(Object.values(assertions).some(v=>!v))process.exitCode=1;
  const result = { complete: true, assertions, stopped, browser: s.client.info.Browser, runs, registrations, limitations: ['Ten controlled first-script navigation samples; not a universal timing guarantee.', 'Resource Timing recovers metadata only, not missed console text or bodies.', 'Marker registration does not install the collector or change permissions.'] };
  await writeFile(process.env.CHIRP_MEASUREMENT_OUTPUT || 'spikes/capture/results/earliest-coverage.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally { await s.close(); }
