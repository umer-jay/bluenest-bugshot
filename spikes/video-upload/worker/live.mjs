// Disposable local research Worker. No deployment config, generic proxy or production auth changes.
import {PART_BYTES} from '../live-limits.mjs';
const MAX_BYTES = 200 * 1024 * 1024;
const API = 'https://api.notion.com/v1';
const VERSION = '2026-03-11';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const encode = value => new TextEncoder().encode(value);
const json = (value, status = 200) => Response.json(value, {status});

async function readJSON(body, limit = 16384) {
  if (!body) throw Error('Missing body');
  const reader = body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > limit) { await reader.cancel(); throw Error('JSON limit'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(result));
}

async function signature(secret, payload) {
  const key = await crypto.subtle.importKey('raw', encode(secret), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encode(payload)));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function capability(secret, job) {
  const payload = btoa(JSON.stringify(job));
  return payload + '.' + await signature(secret, payload);
}

async function verify(secret, value) {
  const [payload, supplied, extra] = (value || '').split('.');
  if (!payload || !supplied || extra) throw Error('Invalid capability');
  const expected = await signature(secret, payload);
  let difference = expected.length ^ supplied.length;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ (supplied.charCodeAt(i) || 0);
  if (difference) throw Error('Invalid capability');
  const job = JSON.parse(atob(payload));
  if (!uuid.test(job.id) || !Number.isSafeInteger(job.bytes) || job.bytes <= 20*1024*1024 || job.bytes > MAX_BYTES || job.expires < Date.now()) throw Error('Expired/invalid job');
  return job;
}

// Construct only fixed API endpoints and headers. Never return tokens, signed URLs or raw API errors.
async function notion(env, path, init = {}) {
  const response = await fetch(API + path, {
    ...init, redirect:'manual', signal:AbortSignal.timeout(120000),
    headers:{Authorization:'Bearer ' + env.NOTION_TOKEN, 'Notion-Version':VERSION, ...init.headers}
  });
  if (!(response.headers.get('Content-Type') || '').includes('application/json')) {
    await response.body?.cancel();
    const error = Error('Non-JSON upstream response'); error.status = 502; error.code = 'upstream_non_json_' + response.status; throw error;
  }
  const data = await readJSON(response.body, 65536);
  if (!response.ok) {
    const error = Error('Notion request rejected');
    error.status = response.status;
    error.code = /^[a-z_]+$/.test(data.code) ? data.code : 'upstream_error';
    throw error;
  }
  return data;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) || env.ALLOW_LIVE_NOTION !== 'research-only' || !env.NOTION_TOKEN || !env.LOCAL_KEY || env.LOCAL_KEY.length < 32 || !uuid.test(env.NOTION_PAGE_ID || '')) return json({error:'Live research configuration required'}, 403);
    // Node runner only. Browser origins are deliberately denied, even when they can reach loopback.
    if (request.headers.has('Origin') || request.headers.get('Authorization') !== 'Bearer ' + env.LOCAL_KEY) return json({error:'Local authentication required'}, 403);
    if (request.method !== 'POST') return json({error:'POST required'}, 405);
    try {
      if (url.pathname === '/uploads') {
        const input = await readJSON(request.body, 4096);
        if (!Number.isSafeInteger(input.bytes) || input.bytes <= 20*1024*1024 || input.bytes > MAX_BYTES) return json({error:'Expected WebM above20 MiB and at most200 MiB'}, 400);
        const filename = 'chirp-synthetic-multipart.webm';
        const parts = Math.ceil(input.bytes / PART_BYTES);
        const upload = await notion(env, '/file_uploads', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({mode:'multi_part', filename, content_type:'video/webm', number_of_parts:parts})});
        if (!uuid.test(upload.id)) throw Error('Invalid upload response');
        const job = {id:upload.id, bytes:input.bytes, expires:Date.now() + 50*60*1000, page:env.NOTION_PAGE_ID};
        return json({id:job.id, bytes:job.bytes, parts, partBytes:PART_BYTES, capability:await capability(env.LOCAL_KEY, job)});
      }
      const match = url.pathname.match(/^\/uploads\/([a-f0-9-]+)\/(status|parts\/(\d+)|complete|attach)$/i);
      if (!match) return json({error:'Route not found'}, 404);
      let job;
      try { job = await verify(env.LOCAL_KEY, request.headers.get('X-Chirp-Job')); }
      catch { return json({error:'Invalid or expired job capability'}, 403); }
      if (job.id !== match[1] || job.page !== env.NOTION_PAGE_ID) return json({error:'Job mismatch'}, 403);
      const path = '/file_uploads/' + job.id;
      const state = value => ({id:value.id, status:value.status, bytes:value.content_length ?? null, parts:value.number_of_parts ?? null});
      if (match[2] === 'status') return json(state(await notion(env, path)));
      if (match[2] === 'attach') {
        const upload = await notion(env, path);
        if (upload.status !== 'uploaded' || upload.content_length !== job.bytes) return json({error:'Verified upload required'}, 409);
        const data = await notion(env, '/blocks/' + job.page + '/children', {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({children:[{object:'block', type:'video', video:{type:'file_upload', file_upload:{id:job.id}, caption:[{type:'text', text:{content:'Chirp synthetic multipart research recording'}}]}}]})});
        const block = data.results?.[0];
        if (!uuid.test(block?.id || '')) throw Error('Invalid attachment response');
        return json({blockId:block.id, pageId:job.page});
      }
      if (match[2] === 'complete') return json(state(await notion(env, path + '/complete', {method:'POST'})));
      const part = Number(match[3]);
      const parts = Math.ceil(job.bytes / PART_BYTES);
      const expected = part === parts ? job.bytes - (parts-1)*PART_BYTES : PART_BYTES;
      if (!Number.isSafeInteger(part) || part < 1 || part > parts || request.headers.get('X-Part-Bytes') !== String(expected) || !request.body) return json({error:'Invalid part number or exact length'}, 400);
      if (request.headers.get('X-Chirp-Test-Failure') === 'before-forward') {
        // Explicit local research fault: drain without buffering, then fail before any Notion send.
        const reader = request.body.getReader(); let drained = 0;
        try { while (true) { const {done,value}=await reader.read(); if(done)break; drained+=value.length; if(drained>expected){await reader.cancel();break;} } }
        finally { reader.releaseLock(); }
        return json({error:'Injected local research failure', code:'injected_before_forward'}, drained===expected ? 503 : 400);
      }
      const boundary = 'chirp-' + crypto.randomUUID();
      const prefix = encode(`--${boundary}\r\nContent-Disposition: form-data; name="part_number"\r\n\r\n${part}\r\n--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="chirp-synthetic-multipart.webm"\r\nContent-Type: video/webm\r\n\r\n`);
      const suffix = encode(`\r\n--${boundary}--\r\n`);
      const reader = request.body.getReader();
      let started = false, bytes = 0, peakChunkBytes = 0;
      const body = new ReadableStream({
        async pull(controller) {
          try {
            if (!started) { started = true; controller.enqueue(prefix); return; }
            const {done, value} = await reader.read();
            if (done) {
              if (bytes !== expected) throw Error('Part length mismatch');
              controller.enqueue(suffix); controller.close(); reader.releaseLock(); return;
            }
            bytes += value.length;
            peakChunkBytes = Math.max(peakChunkBytes, value.length);
            if (bytes > expected) throw Error('Part exceeds declared length');
            controller.enqueue(value);
          } catch (error) { await reader.cancel().catch(()=>{}); controller.error(error); }
        },
        async cancel(reason) { await reader.cancel(reason); }
      });
      const upload = await notion(env, path + '/send', {method:'POST', headers:{'Content-Type':'multipart/form-data; boundary=' + boundary}, body});
      if (bytes !== expected) throw Error('Upstream did not consume complete part');
      return json({...state(upload), part, relay:{bytes, peakChunkBytes, wholeFileBuffered:false}});
    } catch (error) {
      return json({error:'Research relay request failed', code:error.code || (['TypeError','SyntaxError','TimeoutError'].includes(error.name) ? error.name : 'relay_error')}, error.status || 502);
    }
  }
};
