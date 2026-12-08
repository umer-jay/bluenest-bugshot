import { readFile, writeFile } from 'node:fs/promises';
import { researchSession } from './session.mjs';
import { until } from './cdp.mjs';
const s = await researchSession(process.argv[2] || '/tmp/chirp-coverage-extension-20261208');
const only = process.argv[3];
const cartEvery=12;
const output=process.env.CHIRP_MEASUREMENT_OUTPUT||'spikes/capture/results/current-client-cost.json';
const previous = only ? JSON.parse(await readFile(output, 'utf8').catch(()=>'{"results":[]}')) : { results: [] };
const results = previous.results.filter(r => r.name !== only);
try {
  for (const [name, url, selectors] of [
    ['pastael', 'https://pastael.co.uk/products/compressible-packing-cubes?variant=51117423788363', ['input[name^="Color-"][value="Citron"]', 'input[name^="Color-"][value="Espresso"]']],
    ['allbirds', 'https://www.allbirds.com/products/mens-tree-runner-nz-medium-grey', ['button[aria-label="Select size 9"]', 'button[aria-label="Select size 10"]']],
  ].filter(([name]) => !only || name === only)) {
    const p = await s.page(url); await p.show();
    await until(() => p.evaluate(`!!window.Shopify && ${JSON.stringify(selectors)}.every(x=>!!document.querySelector(x))`), 'storefront controls', 30000);
    if (name === 'allbirds') {
      const country = await p.evaluate(`(()=>{const select=document.querySelector('[data-testid="geofencing-modal-country-selector"]');if(!select||!select.getBoundingClientRect().width)return null;if(select.value!=='US')throw Error('Reference store country is not the expected US default');const b=select.parentElement.parentElement.querySelector('button');if(!b)return null;const r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
      if (country) {
        const oldTimeOrigin = await p.evaluate('performance.timeOrigin');
        for (const type of ['mousePressed', 'mouseReleased']) await s.client.send('Input.dispatchMouseEvent', { type, ...country, button: 'left', clickCount: 1 }, p.sessionId);
        await until(() => p.evaluate(`!document.querySelector('[data-testid="geofencing-modal-country-selector"]')?.getBoundingClientRect().width`), 'country dialog dismissed');
        await until(async () => { try { return await p.evaluate(`performance.timeOrigin!==${oldTimeOrigin}&&document.readyState==='complete'&&!!window.Shopify`); } catch { return false; } }, 'country navigation settled', 15000);
        await p.navigate(url);
        await until(() => p.evaluate(`!!document.querySelector(${JSON.stringify(selectors[0])})`), 'product after country choice', 30000);
      }
    }
    await p.evaluate(`window.__costCartSignature=cart=>JSON.stringify({items:cart.items.map(i=>[i.key,i.quantity]).sort(),attributes:cart.attributes,note:cart.note});window.__costBefore=undefined`);
    await p.evaluate(`fetch(Shopify.routes.root+'cart.js',{signal:AbortSignal.timeout(15000)}).then(r=>r.json()).then(c=>{window.__costBefore=window.__costCartSignature(c)})`);
    const phases = [];
    const result={name,page:url.split('?')[0],cartUnchanged:null,phases};results.push(result);
    const save=()=>writeFile(output,JSON.stringify({complete:false,browser:s.client.info.Browser,results},null,2)+'\n');
    for (const mode of ['baseline', 'captured', 'captured', 'baseline']) {
      let overlayDismissals = 0;
      if (mode === 'captured') await s.start(p); else await s.stop(p);
      await p.show();
      await p.evaluate(`window.__costErrors={errors:0,rejections:0};window.__costOnError=()=>window.__costErrors.errors++;window.__costOnRejection=()=>window.__costErrors.rejections++;addEventListener('error',window.__costOnError);addEventListener('unhandledrejection',window.__costOnRejection);window.__costClicks=[];window.__costCart=[];`);
      for (let i = 0; i < 12; i++) {
        const selector = selectors[i % 2];
        const coordinates = await p.evaluate(`(()=>{const c=document.querySelector(${JSON.stringify(selector)});if(!c||c.disabled)throw Error('Control unavailable');const e=c.type==='radio'?[...c.labels].find(l=>l.getBoundingClientRect().width):c;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const hit=document.elementFromPoint(x,y);if(!e.contains(hit)&&!hit?.contains(e)){const close=[...document.querySelectorAll('button[aria-label=\"Close\"],button[aria-label=\"Close dialog\"]')].find(b=>{const q=b.getBoundingClientRect();return q.width&&b.contains(document.elementFromPoint(q.left+q.width/2,q.top+q.height/2));});if(close){const q=close.getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2,closeOverlay:true};}throw Error('Native control is occluded with no safe Close control');}window.__costNextPaint=new Promise(resolve=>{document.addEventListener('click',event=>{const start=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({trusted:event.isTrusted,twoFramesMs:performance.now()-start})));},{once:true,capture:true});});return {x,y};})()`);
        for (const type of ['mousePressed', 'mouseReleased']) await s.client.send('Input.dispatchMouseEvent', { type, x:coordinates.x,y:coordinates.y, button: 'left', clickCount: 1 }, p.sessionId);
        if(coordinates.closeOverlay){if(++overlayDismissals>2)throw Error('Repeated popup blocks the phase');i--;continue;}
        await p.evaluate(`window.__costNextPaint.then(r=>{r.selected=document.querySelector(${JSON.stringify(selector)})?.type!=='radio'||document.querySelector(${JSON.stringify(selector)})?.checked;window.__costClicks.push(r)})`);
        if (i % cartEvery === 0) await p.evaluate(`(async()=>{const t=performance.now();const r=await fetch(Shopify.routes.root+'cart.js',{signal:AbortSignal.timeout(15000)});const c=await r.json();window.__costCart.push({ok:r.ok,cartMatches:window.__costCartSignature(c)===window.__costBefore,wallMs:performance.now()-t});})()`);
      }
      const phase = await p.evaluate(`(async()=>{await window.__chirpSpike?.flush();const r=window.__chirpSpike?.report().pages.at(-1);removeEventListener('error',window.__costOnError);removeEventListener('unhandledrejection',window.__costOnRejection);const stats=v=>{const a=[...v].sort((a,b)=>a-b);return {samples:a.length,medianMs:+a[Math.floor(a.length/2)].toFixed(1),maxMs:+a.at(-1).toFixed(1)};};let prev=performance.now(),step=Infinity;for(let i=0;i<10000;i++){const now=performance.now();if(now>prev)step=Math.min(step,now-prev);prev=now;}return {clockStepUs:Number.isFinite(step)?Math.round(step*1000):null,visibility:document.visibilityState,trustedClicks:window.__costClicks.filter(x=>x.trusted).length,selections:window.__costClicks.filter(x=>x.selected).length,twoFrames:stats(window.__costClicks.map(x=>x.twoFramesMs)),cartWall:stats(window.__costCart.map(x=>x.wallMs)),cartReadsOK:window.__costCart.every(x=>x.ok),cartMatchesDuringPhase:window.__costCart.every(x=>x.cartMatches),siteErrors:window.__costErrors,capture:r?{counts:r.counts,overhead:r.overhead,captureFailures:r.captureFailures,...(window.__chirpProfile?{diagnosticStages:window.__chirpProfile.snapshot()}:{})}:null};})()`);
      phases.push({ mode, ...phase });await save();console.log(JSON.stringify({ name, phase: phases.at(-1) }));
    }
    let cartUnchanged=null;try{cartUnchanged=await p.evaluate(`fetch(Shopify.routes.root+'cart.js',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).then(c=>window.__costCartSignature(c)===window.__costBefore)`);}catch(error){result.cartCheckError=error.name;}result.complete=phases.length===4&&cartUnchanged!==null;
    result.cartUnchanged=cartUnchanged;result.theme=await p.evaluate(`Shopify.theme.name`);
    await writeFile(output, JSON.stringify({ complete: results.every(r=>r.complete),cartEvery, browser: s.client.info.Browser, results, limitations: ['Twelve trusted variant clicks per phase; read-only cart frequency is recorded in cartEvery; not field INP or a general p95 estimate.', 'Separate baseline/capture/capture/baseline phases include cache, network and scheduling effects.', 'Current research extension and existing temporary grants; no new host permissions or cart mutations.'] }, null, 2) + '\n');
  }
} catch(error) { await writeFile(output,JSON.stringify({complete:false,browser:s.client.info.Browser,results,error:{name:error.name,message:error.message.slice(0,250)}},null,2)+'\n'); process.exitCode=1; } finally { await s.close(); }
