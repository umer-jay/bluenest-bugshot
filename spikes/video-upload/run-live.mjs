import {readFile, writeFile, stat, rename, open} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {PART_BYTES} from './live-limits.mjs';

const [file, clientFile, stateFile, reportFile, stopAfterText] = process.argv.slice(2);
if (!file || !clientFile || !stateFile || !reportFile) throw Error('Usage: node run-live.mjs recording.webm private-client.json private-state.json public-report.json [stopAfterPart]');
// State contains an upload capability. Keep both it and its atomic temporary sibling outside git.
const cwd = resolve('.');
if (resolve(stateFile).startsWith(cwd + '/') || resolve(clientFile).startsWith(cwd + '/')) throw Error('Private client/state must be outside the checkout');
const clientInfo = await stat(clientFile);
if ((clientInfo.mode & 0o077) || !clientInfo.isFile()) throw Error('Client file must have mode0600 or stricter');
const {localKey} = JSON.parse(await readFile(clientFile, 'utf8'));
if (!/^[a-f0-9]{64}$/.test(localKey || '')) throw Error('Invalid local key');
const info = await stat(file);
if (info.size <= 20*1024*1024 || info.size > 200*1024*1024) throw Error('Recording must exceed20 MiB and be at most200 MiB');
const handle = await open(file, 'r');
const magic = Buffer.alloc(4);
try { await handle.read(magic, 0, 4, 0); } finally { await handle.close(); }
if (!magic.equals(Buffer.from([0x1a,0x45,0xdf,0xa3]))) throw Error('Expected WebM/EBML input; header check does not validate media');
const digest = createHash('sha256');
for await (const chunk of createReadStream(file, {highWaterMark:65536})) digest.update(chunk);
const sha256 = digest.digest('hex');
let job;
try {
  const stateInfo = await stat(stateFile);
  if (stateInfo.mode & 0o077) throw Error('State must have mode0600 or stricter');
  job = JSON.parse(await readFile(stateFile, 'utf8'));
} catch (error) { if (error.code !== 'ENOENT') throw error; }
if (job && (job.sha256 !== sha256 || job.bytes !== info.size)) throw Error('Resume source changed');
const report = {recordedUTC:new Date().toISOString(), live:true, inputBytes:info.size, sha256, partBytes:PART_BYTES, complete:false, playbackVerified:false, memoryMeasured:false, events:[]};
const save = async () => {
  await writeFile(stateFile + '.tmp', JSON.stringify(job), {mode:0o600, flag:'wx'});
  await rename(stateFile + '.tmp', stateFile);
};
const call = async (path, body, extra = {}) => {
  const response = await fetch('http://127.0.0.1:18749' + path, {method:'POST', redirect:'error', signal:AbortSignal.timeout(125000), headers:{Authorization:'Bearer '+localKey, ...(job?.capability ? {'X-Chirp-Job':job.capability} : {}), ...extra}, body, ...(body?.pipe ? {duplex:'half'} : {})});
  const value = await response.json();
  if (!response.ok) { const error = Error('Relay rejected request'); error.status = response.status; error.code = value.code || value.error; throw error; }
  return value;
};
try {
  if (!job) {
    // Create/attach are never automatically replayed after an uncertain network outcome.
    job = {sha256, bytes:info.size, createAttempted:true}; await save();
    const created = await call('/uploads', JSON.stringify({bytes:info.size}), {'Content-Type':'application/json'});
    job = {...created, sha256, nextPart:1, acks:[]}; await save();
  }
  if (!job.id || !job.capability) throw Error('Create outcome uncertain; inspect Notion before retrying');
  report.uploadId = job.id;
  report.resumedFrom = job.nextPart;
  const status = await call('/uploads/'+job.id+'/status');
  report.initialStatus = status;
  const stopAfter = stopAfterText === undefined ? Infinity : Number(stopAfterText);
  if (!(stopAfter >= 1)) throw Error('stopAfterPart must be positive');
  if (status.status !== 'uploaded') {
    for (let part = job.nextPart; part <= job.parts; part++) {
      const start = (part-1)*PART_BYTES, bytes = Math.min(PART_BYTES, info.size-start);
      const stream = createReadStream(file, {start, end:start+bytes-1, highWaterMark:65536});
      let ack;
      try { ack = await call('/uploads/'+job.id+'/parts/'+part, stream, {'X-Part-Bytes':String(bytes), ...(Number(process.env.CHIRP_INJECT_BEFORE_FORWARD_PART)===part ? {'X-Chirp-Test-Failure':'before-forward'} : {})}); }
      finally { stream.destroy(); }
      if (ack.part !== part || ack.relay?.bytes !== bytes) throw Error('Invalid part acknowledgment');
      job.acks.push({part, bytes, peakChunkBytes:ack.relay.peakChunkBytes});
      job.nextPart = part+1; await save(); report.events.push({part, acknowledged:true});
      if (part >= stopAfter && part < job.parts) { report.paused = true; break; }
    }
    if (!report.paused) {
      const completed = await call('/uploads/'+job.id+'/complete');
      if (completed.status !== 'uploaded' || completed.bytes !== info.size) throw Error('Completion size/status mismatch');
      job.uploaded = true; await save();
    }
  } else {
    if (status.bytes !== info.size) throw Error('Uploaded size mismatch');
    job.uploaded = true; await save();
  }
  if (job.uploaded) {
    if (!job.blockId) {
      if (job.attachAttempted) throw Error('Attachment outcome uncertain; inspect Notion before retrying');
      job.attachAttempted = true; await save();
      const attached = await call('/uploads/'+job.id+'/attach');
      job.blockId = attached.blockId; job.pageId = attached.pageId; await save();
    }
    report.blockId = job.blockId; report.pageId = job.pageId; report.complete = true;
  }
} catch (error) {
  // Never log arbitrary fetch/Notion messages that may carry credentials or URLs.
  report.error = {kind:error.name, status:error.status || null, code:error.status ? error.code : 'local_or_transport_failure'};
  process.exitCode = 1;
} finally {
  report.acknowledgedParts = job?.acks || [];
  await writeFile(reportFile, JSON.stringify(report, null, 2)+'\n');
  console.log(JSON.stringify({complete:report.complete, paused:!!report.paused, parts:report.acknowledgedParts.length, error:report.error}));
}
