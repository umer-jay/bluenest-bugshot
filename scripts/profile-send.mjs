// Local workerd sampling only. Synthetic credentials/provider; never contacts live Notion.
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { encryptTokens } from '../apps/worker/src/auth-crypto.ts';
import { report as fixture } from '../packages/shared/src/test-fixture.ts';
const [outputPath, countText = '40', bundlePath = 'apps/worker/dist/index.js'] = process.argv.slice(2);
const count = Number(countText);
if (!outputPath || !Number.isInteger(count) || count < 1 || count > 200) throw Error('Expected a new output directory and 1–200 sends.');
await mkdir(outputPath);
const bundle = await readFile(bundlePath);
await writeFile(join(outputPath,'bundle.js'),bundle);
const bundleSha256 = createHash('sha256').update(bundle).digest('hex');
// Use the exact Miniflare shipped with the pinned Wrangler, without a second runtime dependency.
const require = createRequire(resolve('apps/worker/package.json'));
const wranglerRequire = createRequire(require.resolve('wrangler'));
const { Miniflare, convertV4MiniflareOptions } = await import(pathToFileURL(wranglerRequire.resolve('miniflare')).href);
const origin = 'chrome-extension://gmknjfdedebmobcefndohefichghmdfj';
const connection = '33333333-3333-4333-8333-333333333333', generation = '66666666-6666-4666-8666-666666666666';
const person = '44444444-4444-4444-8444-444444444444', workspace = '55555555-5555-4555-8555-555555555555';
const credential = 'a'.repeat(43);
const config = { TOKEN_ENCRYPTION_KEY: 'A'.repeat(43), TOKEN_ENCRYPTION_KEY_ID: 'profile-only' };
const properties = Object.fromEntries(Object.entries({ Name:'title',Project:'select',Priority:'select',Deadline:'date',Assignee:'people',Status:'select','Reported by':'people','Page URL':'url',Environment:'rich_text','Console errors':'number','Failed requests':'number','Chirp ID':'rich_text' }).map(([name,type])=>[name,{type,...(type==='select'?{select:{options:(name==='Project'?['Test']:name==='Priority'?['Low','Medium','High','Critical']:['Triage','In review']).map(name=>({name}))}}:{})}]));
let db, ws, nextId = 0; const pending = new Map(); let calls = 0;
const mf = new Miniflare(convertV4MiniflareOptions({
  name: 'chirp-profile', modules: true, scriptPath: resolve(outputPath,'bundle.js'),
  compatibilityDate: '2026-12-03', compatibilityFlags: ['fetch_redirect_error'], inspectorPort: 0,
  d1Databases: { AUTH_DB: 'profile-auth' },
  bindings: { ...config, EXTENSION_ORIGIN: origin, NOTION_CLIENT_ID:'profile-only',NOTION_CLIENT_SECRET:'synthetic-only',NOTION_OAUTH_CALLBACK:'https://local.test/v1/auth/notion/callback',SCREENSHOT_SEND_ENABLED:'phase0-proof',PROOF_DATA_SOURCE_ID:fixture.destination.dataSourceId,PROOF_WORKSPACE_ID:workspace,PROOF_PROJECT:'Test' },
  outboundService: async request => {
    const url = new URL(request.url);
    if (url.origin !== 'https://api.notion.com') throw Error('Unexpected outbound request');
    if (request.headers.get('Authorization') !== 'Bearer synthetic-access') throw Error('Unexpected synthetic credential');
    calls++;
    // Remove queue wall waits for sampling; the rate limiter and its D1 work still execute.
    await db.prepare('UPDATE notion_queue SET next_at=0').run();
    if (url.pathname.includes('/data_sources/') && !url.pathname.endsWith('/query')) return Response.json({id:fixture.destination.dataSourceId,properties});
    if (url.pathname.startsWith('/v1/users/')) return Response.json({id:person,type:'person'});
    if (url.pathname.endsWith('/query')) return Response.json({results:[],has_more:false});
    if (url.pathname==='/v1/file_uploads') return Response.json({id:randomUUID(),expiry_time:new Date(Date.now()+3600_000).toISOString()});
    if (url.pathname.endsWith('/send')) return Response.json({id:url.pathname.split('/')[3],status:'uploaded'});
    if (url.pathname==='/v1/pages') {
      const body = await request.json();
      return Response.json({id:randomUUID(),url:'https://app.notion.com/profile',parent:body.parent,properties:{'Reported by':body.properties['Reported by'],'Chirp ID':body.properties['Chirp ID']}});
    }
    throw Error('Unexpected synthetic provider path');
  },
}));
function command(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {pending.delete(id);reject(Error('Inspector timeout: '+method));}, 10_000);
    pending.set(id, {resolve:value=>{clearTimeout(timeout);resolve(value)},reject:error=>{clearTimeout(timeout);reject(error)}});
    ws.send(JSON.stringify({id,method,params}));
  });
}
try {
  await mf.ready; db = await mf.getD1Database('AUTH_DB');
  for (const file of ['0001_auth.sql','0002_screenshot.sql','0003_notion_uploads.sql']) {
    const sql = (await readFile(join('apps/worker/migrations',file),'utf8')).replace(/^--.*$/gm,'');
    for (const statement of sql.split(';').map(s=>s.trim()).filter(Boolean)) await db.prepare(statement).run();
  }
  const encrypted = await encryptTokens({access_token:'synthetic-access',refresh_token:'synthetic-refresh'},`${connection}:${generation}`,config);
  await db.prepare("INSERT INTO connections(id,workspace_id,notion_user_id,workspace_name,person_name,generation,token_pair,status) VALUES(?,?,?,'Synthetic','Synthetic',?,?,'active')").bind(connection,workspace,person,generation,encrypted).run();
  await db.prepare('INSERT INTO sessions(credential_hash,connection_id,generation,last_used_at,expires_at) VALUES(?,?,?,?,?)').bind(createHash('sha256').update(credential).digest('base64url'),connection,generation,Date.now(),Date.now()+3600_000).run();
  const inspector = await mf.getInspectorURL(); inspector.protocol = 'http:'; inspector.pathname = '/json';
  const targets = await (await fetch(inspector)).json();
  const target = targets.find(t=>t.id==='core:user:chirp-profile');
  if (!target) throw Error('User Worker inspector missing');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
  ws.addEventListener('message',event=>{const data=JSON.parse(event.data);const p=pending.get(data.id);if(p){pending.delete(data.id);data.error?p.reject(Error(data.error.message)):p.resolve(data.result)}});
  await command('Profiler.enable'); await command('Profiler.setSamplingInterval',{interval:100}); await command('Profiler.start');
  const wall = [];
  for (let i=0;i<count;i++) {
    const chirpId='profile-chirp-'+String(i).padStart(8,'0'), assetId=randomUUID(),originalId=randomUUID();
    for (const id of [assetId,originalId]) await db.prepare('INSERT INTO screenshot_assets(id,connection_id,chirp_id,digest,bytes,notion_upload_id,expires_at) VALUES(?,?,?,?,?,?,?)').bind(id,connection,chirpId,'synthetic',1024,randomUUID(),Date.now()+3600_000).run();
    const report={...fixture,transportVersion:2,chirpId,page:{url:'http://127.0.0.1:4173/fixture.html',title:'Fixture'},screenshot:{...fixture.screenshot,assetId},originalScreenshot:{...fixture.screenshot,assetId:originalId,privacyRedacted:true},capture:{capturedAt:'2026-12-09T10:00:00Z',timezone:'UTC',browser:'Synthetic Chrome',os:'Synthetic',width:100,height:100,pixelRatio:1,locale:'en-GB'}};
    const start = performance.now();
    const response = await mf.dispatchFetch('http://local.test/v1/chirps',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+credential,'Content-Type':'application/json'},body:JSON.stringify(report)});
    const result = await response.json(); if(response.status!==200||!result.ok)throw Error('Synthetic send failed: '+JSON.stringify(result));
    wall.push(performance.now()-start);
  }
  const {profile}=await command('Profiler.stop');
  await writeFile(join(outputPath,'send.cpuprofile'),JSON.stringify(profile));
  const samples=new Map();for(const id of profile.samples??[])samples.set(id,(samples.get(id)??0)+1);
  const hot=profile.nodes.map(n=>({name:n.callFrame.functionName||'(anonymous)',url:n.callFrame.url,line:n.callFrame.lineNumber+1,samples:samples.get(n.id)??0})).filter(n=>n.samples).sort((a,b)=>b.samples-a.samples);
  const summary={bundleSha256,note:'Synthetic local workerd V8 samples, not Cloudflare billed CPU. D1 and provider runtimes are outside the sampled user isolate. Queue wall waits removed via synthetic upstream; authorization/rate-limit queries remain.',sends:count,providerCalls:calls,samplingIntervalUs:100,totalSamples:profile.samples?.length,wallMs:wall,hot:hot.slice(0,35)};
  await writeFile(join(outputPath,'summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify({...summary,wallMs:undefined,hot:hot.slice(0,8)},null,2));
} finally { ws?.close(); await mf.dispose(); }
