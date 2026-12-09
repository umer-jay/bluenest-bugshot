// Owned staging proof only. Uses the existing private login; never requests or logs credentials.
// Temporarily adds api.notion.com ONLY to the ignored built extension, then restores/reloads it.
import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {readFile,writeFile,mkdir,chmod,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const root=resolve('apps/extension/.output/chrome-mv3'),output=resolve('secrets/chirp-staging/direct-notion');
await mkdir(output,{recursive:true,mode:0o700});await chmod(output,0o700);
const profile=resolve('secrets/chirp-staging/browser-profile');
const manifestPath=join(root,'manifest.json'),backgroundPath=join(root,'background.js');
const originalManifest=await readFile(manifestPath),originalBackground=await readFile(backgroundPath);
const manifest=JSON.parse(originalManifest);manifest.host_permissions.push('https://api.notion.com/*');
const expectedId=createHash('sha256').update(Buffer.from(manifest.key,'base64')).digest('hex').slice(0,32).replace(/[0-9a-f]/g,d=>String.fromCharCode(97+parseInt(d,16)));
let context,setup,worker;const metrics=[],errors=[];
const result={date:'2026-12-09',researchOnly:true,productManifestUnchanged:true,sourceSession:'real retained staging OAuth',id:randomUUID().replaceAll('-',''),metrics,errors};
async function reload(){const replacement=context.waitForEvent('serviceworker',{predicate:w=>w.url().startsWith('chrome-extension://'+expectedId+'/')});await setup.evaluate(id=>new Promise((ok,bad)=>chrome.developerPrivate.reload(id,{failQuietly:true},()=>chrome.runtime.lastError?bad(Error('Extension reload failed')):ok())),expectedId);return replacement;}
try{
 await build({entryPoints:['spikes/direct-notion/browser.ts'],outfile:join(root,'direct-proof.js'),bundle:true,format:'iife',platform:'browser',target:'es2022'});
 await writeFile(manifestPath,JSON.stringify(manifest));await writeFile(backgroundPath,Buffer.concat([originalBackground,Buffer.from('\nimportScripts("direct-proof.js");\n')]));
 context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:process.env.CHIRP_HEADED!=='1',viewport:{width:1280,height:900},ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging','--disable-quic','--disable-http2',...(process.env.CHIRP_FORCE_IP?['--host-resolver-rules=MAP chirp-v2-staging.axel-ece.workers.dev '+process.env.CHIRP_FORCE_IP]:[])]});
 context.on('console',m=>{if(m.type()==='error')errors.push('Browser console error (details excluded)');});
 context.on('weberror',()=>errors.push('Browser page error (details excluded)'));
 const started=new WeakMap();context.on('request',r=>started.set(r,Date.now()));context.on('response',r=>{const u=new URL(r.url());if(['api.notion.com','chirp-v2-staging.axel-ece.workers.dev'].includes(u.hostname))metrics.push({host:u.hostname,path:u.pathname,method:r.request().method(),status:r.status(),wallMs:Date.now()-(started.get(r.request())??Date.now())});});
 setup=await context.newPage();await setup.goto('chrome://extensions/');await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');
 const installed=await setup.evaluate(id=>new Promise(ok=>chrome.developerPrivate.getExtensionsInfo({includeDisabled:true},items=>ok(items.some(item=>item.id===id)))),expectedId);
 if(installed)worker=await reload();else{const debug=await context.browser().newBrowserCDPSession();await debug.send('Extensions.loadUnpacked',{path:root});worker=context.serviceWorkers().find(w=>w.url().startsWith('chrome-extension://'+expectedId+'/'))??await context.waitForEvent('serviceworker');}
 if(!await worker.evaluate('Boolean(globalThis.__chirpDirectProof)'))throw Error('Direct proof bundle unavailable');
 result.retainedConnection=await worker.evaluate(async()=>Boolean((await chrome.storage.local.get('chirp:connection'))['chirp:connection']));
 if(!result.retainedConnection)throw Error('Saved staging login unavailable; profile retained, no login reset');
 await worker.evaluate(async(id)=>{
   const canvas=new OffscreenCanvas(640,360),ctx=canvas.getContext('2d');ctx.fillStyle='#f3f5ff';ctx.fillRect(0,0,640,360);ctx.fillStyle='#172033';ctx.font='24px sans-serif';ctx.fillText('Chirp direct browser upload',32,68);ctx.font='16px sans-serif';ctx.fillText('Owned synthetic staging fixture',32,110);
   const png=await canvas.convertToBlob({type:'image/png'});
   const enc=new TextEncoder(),parts=[enc.encode('%PDF-1.4\n')],offsets=[0];let length=parts[0].length;
   const stream='%'+ '0'.repeat(21*1024*1024)+'\n';
   const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
   for(let i=0;i<objects.length;i++){offsets.push(length);const part=enc.encode((i+1)+' 0 obj\n'+objects[i]+'\nendobj\n');parts.push(part);length+=part.length;}
   parts.push(enc.encode('xref\n0 5\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF\n'));
   await globalThis.__chirpDirectProof.prepare(id,[{name:'direct-screenshot.png',contentType:'image/png',blob:png},{name:'direct-large.pdf',contentType:'application/pdf',blob:new Blob(parts,{type:'application/pdf'})}]);
 },result.id);
 result.prepared=await worker.evaluate(id=>globalThis.__chirpDirectProof.status(id),result.id);
 worker=await reload();result.afterRestart=await worker.evaluate(id=>globalThis.__chirpDirectProof.status(id),result.id);
 result.restartedFilesPreserved=JSON.stringify(result.prepared)===JSON.stringify(result.afterRestart);
 if(!result.restartedFilesPreserved)throw Error('Local files changed across extension reload');
 result.receipt=await worker.evaluate(id=>globalThis.__chirpDirectProof.send(id),result.id);
 result.sent=await worker.evaluate(id=>globalThis.__chirpDirectProof.status(id),result.id);
 worker=await reload();const before=metrics.length;result.repeat=await worker.evaluate(id=>globalThis.__chirpDirectProof.send(id),result.id);result.repeatProviderRequests=metrics.slice(before).filter(m=>m.host==='api.notion.com').length;
 // Independently read the actual card using the same identity. Keep signed download URLs in this
 // process only; return only sizes/hashes/properties to the public sanitized evidence.
 const card=await worker.evaluate(async(pageId)=>{
  const connection=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];
  async function call(path,method='GET',body){const r=await fetch('https://chirp-v2-staging.axel-ece.workers.dev/v1/direct-proof/access',{method:'POST',headers:{Authorization:'Bearer '+connection.credential},credentials:'omit',redirect:'error',cache:'no-store'});if(!r.ok)throw Error('Verification authorization failed');const p=await r.json();const response=await fetch('https://api.notion.com/v1'+path,{method,headers:{Authorization:'Bearer '+p.accessToken,'Notion-Version':'2026-12-01',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),credentials:'omit',redirect:'error'});if(!response.ok)throw Error('Card verification failed');return response.json();}
  const page=await call('/pages/'+pageId),blocks=await call('/blocks/'+pageId+'/children');
  const source=page.parent.data_source_id;const chirpId=page.properties['Chirp ID'].rich_text.map(t=>t.plain_text).join('');
  const rows=await call('/data_sources/'+source+'/query','POST',{filter:{property:'Chirp ID',rich_text:{equals:chirpId}},page_size:2});
  return {page,blocks,count:rows.results.length,more:rows.has_more};
 },result.receipt.pageId);
 result.independent={pageId:card.page.id,dataSourceId:card.page.parent.data_source_id,reporter:card.page.properties['Reported by'].people.map(p=>p.id),chirpId:card.page.properties['Chirp ID'].rich_text.map(t=>t.plain_text).join(''),count:card.count,hasMore:card.more,downloads:[]};
 for(const block of card.blocks.results){if(!['image','file'].includes(block.type))continue;const url=block[block.type]?.file?.url;if(!url)throw Error('Native Notion attachment missing');const u=new URL(url);if(u.protocol!=='https:'||!u.hostname.endsWith('.amazonaws.com'))throw Error('Unexpected download host');const response=await fetch(url,{redirect:'error'});if(!response.ok)throw Error('Download verification failed');const bytes=Buffer.from(await response.arrayBuffer());const digest=createHash('sha256').update(bytes).digest('hex');const saved=result.sent.files.find(f=>f.digest===digest&&f.bytes===bytes.length);if(!saved)throw Error('Downloaded file differs from saved blob');result.independent.downloads.push({name:saved.name,bytes:bytes.length,digest,match:true});}
 if(result.independent.downloads.length!==2||result.independent.count!==1||result.independent.hasMore||result.independent.chirpId!==result.id)throw Error('Independent receipt mismatch');
 const page=await context.newPage();await page.goto(result.receipt.pageUrl,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForTimeout(3000);await page.screenshot({path:join(output,'notion-card.png'),fullPage:false});
 result.completed=true;
}catch(error){result.completed=false;result.failure=String(error.message).replace(/(?:Bearer\s+)?(?:ntn_|secret_)[a-zA-Z0-9_-]+/g,'[redacted]');process.exitCode=1;
}finally{
 await writeFile(manifestPath,originalManifest);await writeFile(backgroundPath,originalBackground);
 try{if(context&&setup&&!setup.isClosed()){await reload();result.originalBuildReloaded=true;}}catch{result.originalBuildReloaded=false;}
 await context?.close();await rm(join(root,'direct-proof.js'),{force:true});
 await writeFile(join(output,'evidence.json'),JSON.stringify(result,null,2)+'\n',{mode:0o600});
 console.log(JSON.stringify({completed:result.completed,failure:result.failure,receipt:result.receipt,retainedConnection:result.retainedConnection,restartedFilesPreserved:result.restartedFilesPreserved,downloads:result.independent?.downloads,repeatProviderRequests:result.repeatProviderRequests,originalBuildReloaded:result.originalBuildReloaded,errors:errors.length,output}));
}
