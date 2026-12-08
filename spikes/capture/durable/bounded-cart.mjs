import { writeFile } from 'node:fs/promises';
import { researchSession } from './session.mjs';
import { until } from './cdp.mjs';
const s = await researchSession(process.argv[2] || '/tmp/chirp-bounded-build-20261208');
const output='spikes/capture/results/bounded-cart.json';
const result={complete:false, browser:s.client.info.Browser,initialAttempts:[],phases:[],limitations:['Separate reproduction cannot reconstruct prior private snapshots.','Only equality/order/type booleans, HTTP status and durations exported; no cart values.','Fixed baseline/captured/captured/baseline; two size clicks per phase, saved native/current reads. No cart writes.']};
const save=()=>writeFile(output,JSON.stringify(result,null,2)+'\n');
try {
 const url='https://www.allbirds.com/products/mens-tree-runner-nz-medium-grey';
 const p=await s.page(url);await p.show();
 await until(()=>p.evaluate(`!!window.Shopify&&!!document.querySelector('button[aria-label="Select size 9"]')`),'product controls',30000);
 const country=await p.evaluate(`(()=>{const select=document.querySelector('[data-testid="geofencing-modal-country-selector"]');if(!select?.getBoundingClientRect().width)return null;if(select.value!=='US')throw Error('Unexpected country');const b=select.parentElement.parentElement.querySelector('button'),r=b.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};})()`);
 if(country){
  const old=await p.evaluate('performance.timeOrigin');
  for(const type of ['mousePressed','mouseReleased'])await s.client.send('Input.dispatchMouseEvent',{type,...country,button:'left',clickCount:1},p.sessionId);
  await until(async()=>{try{return await p.evaluate(`performance.timeOrigin!==${old}&&document.readyState==='complete'&&!!window.Shopify`);}catch{return false;}},'country navigation',30000);
  await p.navigate(url);
 }
 await p.evaluate(`(()=>{
  window.__cartNative=window.fetch;
  window.__cartCanonical=v=>Array.isArray(v)?v.map(window.__cartCanonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,window.__cartCanonical(v[k])])):v;
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),canonicalEq=(a,b)=>eq(window.__cartCanonical(a),window.__cartCanonical(b));
  window.__cartCompare=(a,b)=>({rawSignatureEqual:eq({items:a.items.map(i=>[i.key,i.quantity]).sort(),attributes:a.attributes,note:a.note},{items:b.items.map(i=>[i.key,i.quantity]).sort(),attributes:b.attributes,note:b.note}),itemsEqual:eq(a.items.map(i=>[i.key,i.quantity]).sort(),b.items.map(i=>[i.key,i.quantity]).sort()),attributesRawEqual:eq(a.attributes,b.attributes),attributesCanonicalEqual:canonicalEq(a.attributes,b.attributes),attributeKeyOrderEqual:eq(Object.keys(a.attributes||{}),Object.keys(b.attributes||{})),noteEqual:eq(a.note,b.note),noteTypeEqual:typeof a.note===typeof b.note});
  window.__cartRead=async(mode,initial=false)=>{const t=performance.now();try{const r=await(mode==='native'?window.__cartNative:window.fetch)(Shopify.routes.root+'cart.js',{signal:AbortSignal.timeout(15000)});if(!r.ok)return{ok:false,status:r.status};const c=await r.json();if(!Array.isArray(c.items))return{ok:false,invalidShape:true};const comparisons=window.__cartBefore?{vsInitial:window.__cartCompare(window.__cartBefore,c),vsPrevious:window.__cartCompare(window.__cartPrevious,c)}:{};if(initial){window.__cartBefore=c;window.__cartPrevious=c;}else window.__cartPrevious=c;return{ok:true,status:r.status,wallMs:Math.round(performance.now()-t),...comparisons};}catch(e){return{ok:false,error:e.name,wallMs:Math.round(performance.now()-t)};}};
 })()`);
 let initial;
 for(let i=0;i<3;i++){initial=await p.evaluate(`window.__cartRead('native',true)`);result.initialAttempts.push(initial);await save();if(initial.ok)break;}
 if(!initial?.ok)throw Error('Initial cart unavailable within three attempts');
 for(const mode of ['baseline','captured','captured','baseline']){
  if(mode==='captured')await s.start(p);else await s.stop(p);
  const phase={mode,trustedClicks:0,reads:[]};result.phases.push(phase);await save();
  for(const size of [9,10]){
   const coords=await p.evaluate(`(()=>{const b=document.querySelector('button[aria-label="Select size ${size}"]');b.scrollIntoView({block:'center',behavior:'instant'});const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!b.contains(document.elementFromPoint(x,y)))throw Error('Size control occluded');window.__cartClick=new Promise(resolve=>b.addEventListener('click',e=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(e.isTrusted))),{once:true}));return{x,y};})()`);
   for(const type of ['mousePressed','mouseReleased'])await s.client.send('Input.dispatchMouseEvent',{type,...coords,button:'left',clickCount:1},p.sessionId);
   phase.trustedClicks+=Number(await p.evaluate('window.__cartClick'));
  }
  for(const via of ['native','current'])for(let attempt=0;attempt<2;attempt++){
   const read=await p.evaluate(`window.__cartRead('${via}')`);phase.reads.push({via,attempt,...read});await save();if(read.ok)break;
  }
  if(phase.reads.filter(r=>r.ok).length!==2)throw Error('Phase cart read unavailable within retry budget');
  console.log(JSON.stringify(phase));
 }
 result.complete=true;await save();
} catch(error){result.error={name:error.name,message:error.message.slice(0,200)};await save();console.log(JSON.stringify(result));process.exitCode=1;}
finally{await s.close();}
