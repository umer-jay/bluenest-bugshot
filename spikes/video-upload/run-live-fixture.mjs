// Runner protocol check only: generated EBML-header bytes are NOT a real recording.
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {mkdtemp, writeFile, readFile, open, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import worker from './worker/live.mjs';

const directory = await mkdtemp(join(tmpdir(), 'chirp-live-fixture-'));
const env = {ALLOW_LIVE_NOTION:'research-only', NOTION_TOKEN:'synthetic-fixture-only', LOCAL_KEY:'a'.repeat(64), NOTION_PAGE_ID:'22222222-2222-4222-8222-222222222222'};
const id = '11111111-1111-4111-8111-111111111111';
const file = join(directory, 'not-real-video.webm');
const state = join(directory, 'state.json');
const client = join(directory, 'client.json');
const reportPath = join(directory, 'report.json');
const bytes = 21*1024*1024;
const result = {live:false, realRecording:false, method:'Node runner -> local Node adapter of Worker -> in-process Notion protocol fake', bytes, complete:false, phases:[]};
let server, attached = 0, failPartTwo = true, uploaded = false;
const parts = new Map();
const expected = createHash('sha256');
const nativeFetch = globalThis.fetch;
const run = async (stopAfter, expectedExit = 0) => {
  const args = ['spikes/video-upload/run-live.mjs', file, client, state, reportPath];
  if (stopAfter) args.push(String(stopAfter));
  const child = spawn(process.execPath, args, {stdio:['ignore','pipe','pipe']});
  let stderr = '';
  child.stderr.on('data', data => stderr += data);
  child.stdout.resume();
  const code = await new Promise((resolve, reject) => { child.on('error', reject); child.on('exit', resolve); });
  assert.equal(code, expectedExit, stderr);
  return JSON.parse(await readFile(reportPath, 'utf8'));
};
const start = async () => {
  server = createServer(async (req, res) => {
    try {
      const request = new Request('http://127.0.0.1:18749'+req.url, {method:req.method, headers:req.headers, body:Readable.toWeb(req), duplex:'half'});
      const response = await worker.fetch(request, env);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      Readable.fromWeb(response.body).pipe(res);
    } catch { res.writeHead(500).end(); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(18749, '127.0.0.1', resolve); });
};
const stop = async () => { if (server?.listening) { server.closeIdleConnections(); await new Promise(resolve => server.close(resolve)); } };
try {
  const handle = await open(file, 'wx', 0o600);
  try {
    for (let index = 0; index < 21; index++) {
      const chunk = Buffer.alloc(1024*1024, index);
      if (!index) Buffer.from([0x1a,0x45,0xdf,0xa3]).copy(chunk);
      expected.update(chunk); await handle.write(chunk);
    }
  } finally { await handle.close(); }
  await writeFile(client, JSON.stringify({localKey:env.LOCAL_KEY}), {mode:0o600});
  globalThis.fetch = async (url, init) => {
    assert.ok(url.startsWith('https://api.notion.com/v1/'));
    assert.equal(init.headers.Authorization, 'Bearer '+env.NOTION_TOKEN);
    if (url.endsWith('/file_uploads')) {
      assert.equal(JSON.parse(init.body).number_of_parts, 3);
      return Response.json({id, status:'pending'});
    }
    if (url.endsWith('/send')) {
      const form = await new Request(url, {...init, duplex:'half'}).formData();
      const part = Number(form.get('part_number'));
      if (part === 2 && failPartTwo) { failPartTwo = false; return Response.json({code:'service_unavailable', message:'synthetic503'}, {status:503}); }
      parts.set(part, Buffer.from(await form.get('file').arrayBuffer()));
      return Response.json({id, status:'pending'});
    }
    if (url.endsWith('/complete')) { assert.equal(parts.size, 3); uploaded = true; }
    if (url.includes('/blocks/')) { attached++; return Response.json({results:[{id:env.NOTION_PAGE_ID}]}); }
    return Response.json({id, status:uploaded ? 'uploaded' : 'pending', content_length:uploaded ? bytes : null});
  };
  await start();
  const paused = await run(1);
  assert.equal(paused.paused, true); assert.equal(paused.acknowledgedParts.length, 1);
  result.phases.push({name:'pause-after-first-part', passed:true});
  const failure = await run(undefined, 1);
  assert.equal(failure.error.status, 503); assert.equal(failure.acknowledgedParts.length, 1);
  result.phases.push({name:'503-preserves-next-unacknowledged-part', passed:true});
  await stop(); await start();
  const resumed = await run();
  assert.equal(resumed.complete, true); assert.equal(resumed.resumedFrom, 2); assert.equal(attached, 1);
  result.phases.push({name:'relay-and-controller-restart-resume', passed:true});
  const again = await run();
  assert.equal(again.complete, true); assert.equal(attached, 1);
  result.phases.push({name:'completed-resume-does-not-reattach', passed:true});
  const saved = JSON.parse(await readFile(state, 'utf8'));
  delete saved.blockId;
  await writeFile(state, JSON.stringify(saved), {mode:0o600});
  const uncertain = await run(undefined, 1);
  assert.equal(uncertain.complete, false); assert.equal(attached, 1);
  result.phases.push({name:'uncertain-attachment-refuses-replay', passed:true});
  await writeFile(state, JSON.stringify({sha256:saved.sha256, bytes, createAttempted:true}), {mode:0o600});
  const unknownCreate = await run(undefined, 1);
  assert.equal(unknownCreate.complete, false); assert.equal(attached, 1);
  result.phases.push({name:'uncertain-create-refuses-replay', passed:true});
  const received = createHash('sha256');
  for (let part=1; part<=3; part++) received.update(parts.get(part));
  result.expectedSHA256 = expected.digest('hex'); result.receivedSHA256 = received.digest('hex');
  assert.equal(result.expectedSHA256, result.receivedSHA256);
  result.acknowledgedParts = resumed.acknowledgedParts;
  result.nativeAttachmentCount = attached;
  result.complete = true;
} catch (error) { result.error = {name:error.name, message:error.message.slice(0,500)}; process.exitCode = 1; }
finally {
  globalThis.fetch = nativeFetch;
  await stop(); await rm(directory, {recursive:true, force:true});
  await writeFile(resolve('spikes/video-upload/results/live-route-fixture.json'), JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({complete:result.complete, phases:result.phases, error:result.error}));
}
