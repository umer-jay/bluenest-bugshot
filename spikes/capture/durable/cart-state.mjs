import { writeFile } from 'node:fs/promises';
import { researchSession } from './session.mjs';
import { until } from './cdp.mjs';
const s = await researchSession(process.argv[2] || '/tmp/chirp-normal-build-20261208');
try {
  const p = await s.page('https://www.allbirds.com/products/mens-tree-runner-nz-medium-grey');
  await p.show();
  await until(() => p.evaluate(`!!window.Shopify&&!!document.querySelector('button[aria-label="Select size 9"]')`), 'product controls', 30000);
  await p.evaluate(`(async()=>{window.__cartStateRead=()=>fetch(Shopify.routes.root+'cart.js',{signal:AbortSignal.timeout(10000)}).then(r=>r.json());window.__cartStateBefore=await window.__cartStateRead();window.__cartStateParts=c=>({itemsUnchanged:JSON.stringify(c.items.map(i=>[i.key,i.quantity]))===JSON.stringify(window.__cartStateBefore.items.map(i=>[i.key,i.quantity])),attributesUnchanged:JSON.stringify(c.attributes)===JSON.stringify(window.__cartStateBefore.attributes),noteUnchanged:c.note===window.__cartStateBefore.note});})()`);
  const phases = [];
  for (const mode of ['baseline', 'captured', 'baseline']) {
    if (mode === 'captured') await s.start(p); else await s.stop(p);
    for (const size of [9, 10]) {
      const coords = await p.evaluate(`(()=>{const b=document.querySelector('button[aria-label="Select size ${size}"]');b.scrollIntoView({block:'center',behavior:'instant'});const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!b.contains(document.elementFromPoint(x,y)))throw Error('Size control occluded');return{x,y};})()`);
      for (const type of ['mousePressed', 'mouseReleased']) await s.client.send('Input.dispatchMouseEvent', { type, ...coords, button: 'left', clickCount: 1 }, p.sessionId);
      await p.evaluate(`new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))`);
    }
    const parts = await p.evaluate(`window.__cartStateRead().then(c=>window.__cartStateParts(c))`);
    phases.push({ mode, ...parts });
  }
  const result = { complete: true, phases, limitations: ['Separate diagnostic after the main comparison; it cannot reconstruct the earlier private snapshot.', 'Only field-level equality booleans leave the page. No cart values, keys or contents exported.', 'Two trusted size changes per phase; no cart writes or checkout.'] };
  await writeFile('spikes/capture/results/allbirds-cart-state.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally { await s.close(); }
