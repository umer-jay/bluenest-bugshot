import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker/live.mjs';
import {PART_BYTES} from './live-limits.mjs';

const id = '11111111-1111-4111-8111-111111111111';
const page = '22222222-2222-4222-8222-222222222222';
const env = {ALLOW_LIVE_NOTION:'research-only', NOTION_TOKEN:'synthetic-test-token-only', LOCAL_KEY:'a'.repeat(64), NOTION_PAGE_ID:page};
const req = (path, body, headers = {}) => new Request('http://127.0.0.1:18749'+path, {method:'POST', headers:{Authorization:'Bearer '+env.LOCAL_KEY, ...headers}, ...(body === undefined ? {} : {body, duplex:'half'})});
async function mock(run, handler) {
  const native = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    assert.ok(url.startsWith('https://api.notion.com/v1/'));
    assert.equal(init.headers.Authorization, 'Bearer '+env.NOTION_TOKEN);
    assert.equal(init.headers['Notion-Version'], '2026-03-11');
    assert.equal(init.redirect, 'manual');
    return handler(url, init);
  };
  try { await run(); } finally { globalThis.fetch = native; }
}
async function create() {
  const res = await worker.fetch(req('/uploads', JSON.stringify({bytes:21*1024*1024})), env);
  assert.equal(res.status, 200);
  return res.json();
}
const created = () => Response.json({id, status:'pending', upload_url:'https://do-not-leak.invalid/secret'});

test('live relay fails closed for missing config, browser origins, wrong auth and remote host', async () => {
  assert.equal((await worker.fetch(req('/uploads', '{}'), {})).status, 403);
  assert.equal((await worker.fetch(req('/uploads', '{}', {Origin:'http://127.0.0.1'}), env)).status, 403);
  assert.equal((await worker.fetch(req('/uploads', '{}', {Authorization:'wrong'}), env)).status, 403);
  assert.equal((await worker.fetch(new Request('https://deployed.invalid/uploads', {method:'POST'}), env)).status, 403);
});

test('create sends documented multipart metadata only and strips upstream secrets', async () => {
  await mock(async () => {
    const job = await create();
    assert.equal(job.parts, 3);
    assert.equal(job.partBytes, PART_BYTES);
    assert.ok(job.capability);
    assert.equal(job.upload_url, undefined);
    assert.equal((await worker.fetch(req('/uploads', JSON.stringify({bytes:200*1024*1024+1})), env)).status, 400);
  }, async (url, init) => {
    assert.equal(url, 'https://api.notion.com/v1/file_uploads');
    assert.deepEqual(JSON.parse(init.body), {mode:'multi_part', filename:'chirp-synthetic-multipart.webm', content_type:'video/webm', number_of_parts:3});
    return created();
  });
});

test('capability binds size, upload, destination, signing key and expiration', async () => {
  await mock(async () => {
    const job = await create();
    for (const [path, value, nextEnv] of [
      ['/uploads/'+id+'/status', job.capability+'x', env],
      ['/uploads/'+page+'/status', job.capability, env],
      ['/uploads/'+id+'/status', job.capability, {...env, NOTION_PAGE_ID:id}],
      ['/uploads/'+id+'/status', job.capability, {...env, LOCAL_KEY:'b'.repeat(64)}]
    ]) assert.equal((await worker.fetch(req(path, undefined, {'X-Chirp-Job':value, Authorization:'Bearer '+nextEnv.LOCAL_KEY}), nextEnv)).status, 403);
    const now = Date.now;
    try {
      Date.now = () => now()+51*60*1000;
      assert.equal((await worker.fetch(req('/uploads/'+id+'/status', undefined, {'X-Chirp-Job':job.capability}), env)).status, 403);
    } finally { Date.now = now; }
  }, created);
});

test('streamed final part has exact bytes and framing; nonfinal short parts are refused', async () => {
  let job;
  await mock(async () => {
    job = await create();
    const headers = {'X-Chirp-Job':job.capability, 'X-Part-Bytes':String(1024*1024)};
    assert.equal((await worker.fetch(req('/uploads/'+id+'/parts/1', 'x', headers), env)).status, 400);
    const data = new Uint8Array(1024*1024).fill(19);
    const res = await worker.fetch(req('/uploads/'+id+'/parts/3', data, headers), env);
    assert.equal(res.status, 200);
    const result = await res.json();
    assert.equal(result.relay.bytes, data.length);
    assert.equal(result.relay.wholeFileBuffered, false);
  }, async (url, init) => {
    if (!url.endsWith('/send')) return created();
    const form = await new Request(url, {...init, duplex:'half'}).formData();
    assert.equal(form.get('part_number'), '3');
    assert.equal(form.get('file').type, 'video/webm');
    const bytes = new Uint8Array(await form.get('file').arrayBuffer());
    assert.equal(bytes.length, 1024*1024);
    assert.ok(bytes.every(value => value === 19));
    return created();
  });
});

test('short bodies cannot acknowledge success, and upstream errors never expose messages/URLs', async () => {
  await mock(async () => {
    const job = await create();
    const res = await worker.fetch(req('/uploads/'+id+'/parts/3', 'short', {'X-Chirp-Job':job.capability, 'X-Part-Bytes':String(1024*1024)}), env);
    assert.equal(res.status, 502);
  }, async (url, init) => {
    if (!url.endsWith('/send')) return created();
    await new Response(init.body).arrayBuffer();
    return created();
  });
  await mock(async () => {
    const res = await worker.fetch(req('/uploads', JSON.stringify({bytes:21*1024*1024})), env);
    assert.equal(res.status, 401);
    const output = await res.text();
    assert.ok(!output.includes('secret'));
    assert.ok(!output.includes('https://'));
    assert.ok(output.includes('unauthorized'));
  }, () => Response.json({code:'unauthorized', message:'secret https://private.invalid'}, {status:401}));
});

test('attachment requires uploaded exact size and uses only the configured page', async () => {
  let status = 'pending', bytes = 21*1024*1024, attached = 0;
  await mock(async () => {
    const job = await create();
    const attach = () => worker.fetch(req('/uploads/'+id+'/attach', undefined, {'X-Chirp-Job':job.capability}), env);
    assert.equal((await attach()).status, 409);
    status = 'uploaded'; bytes--;
    assert.equal((await attach()).status, 409);
    bytes++;
    const result = await (await attach()).json();
    assert.equal(result.blockId, page);
    assert.equal(attached, 1);
  }, async (url, init) => {
    if (url.endsWith('/file_uploads')) return created();
    if (url.includes('/blocks/')) {
      assert.equal(url, 'https://api.notion.com/v1/blocks/'+page+'/children');
      const children = JSON.parse(init.body).children;
      assert.equal(children[0].video.file_upload.id, id);
      attached++;
      return Response.json({results:[{id:page}]});
    }
    return Response.json({id, status, content_length:bytes});
  });
});

test('explicit local503 drains one bounded part and never forwards it', async () => {
  let calls = 0;
  await mock(async () => {
    const job = await create();
    const result = await worker.fetch(req('/uploads/'+id+'/parts/3', new Uint8Array(1024*1024), {'X-Chirp-Job':job.capability, 'X-Part-Bytes':String(1024*1024), 'X-Chirp-Test-Failure':'before-forward'}), env);
    assert.equal(result.status, 503);
    assert.equal((await result.json()).code, 'injected_before_forward');
    assert.equal(calls, 1);
  }, () => { calls++; return created(); });
});
