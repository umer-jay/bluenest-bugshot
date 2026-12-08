import { writeFile } from 'node:fs/promises';
import { connect } from './cdp.mjs';
const c=await connect(18744);
const {targetId}=await c.send('Target.createTarget',{url:'about:blank'});
try{
 const {sessionId}=await c.send('Target.attachToTarget',{targetId,flatten:true});
 const r=await c.send('Runtime.evaluate',{expression:`(()=>{const pattern=/^https?:\\/\\/[^/\\\\?#\\s]+(?:[/?#]|$)/i;const inputs=[];for(const scheme of ['http:','https:','HTTP:','HTTPS:'])for(const authority of ['example.invalid','user:pass@example.invalid','[::1]:8080','','@','x:80','%','example.invalid\\t','example.invalid\\\\x'])for(const suffix of ['','/a/../b','?tag=a&tag=b&token=synthetic','#fragment','/?x=!*~()+%20'])inputs.push(scheme+'//'+authority+suffix);inputs.push('/cart.js','//example.invalid/cart.js','https:/relative','http://','https://?q=x');let selected=0;for(const raw of inputs){if(!pattern.test(raw))continue;selected++;for(const base of ['http://example.invalid/a','https://other.invalid/b?x=1']){const parse=fn=>{try{return fn().href;}catch{return '[invalid]';}};if(parse(()=>new URL(raw))!==parse(()=>new URL(raw,base)))throw Error('Absolute URL parity failure');}}return{complete:true,cases:inputs.length,selected,baseVariants:2,mismatches:0,limitation:'Finite synthetic parser corpus; fixture tests separately verify masking and duplicate query preservation.'};})()`,returnByValue:true},sessionId);
 if(r.exceptionDetails)throw Error('Parser parity evaluation failed');await writeFile('spikes/capture/results/request-url-parity.json',JSON.stringify(r.result.value,null,2)+'\n');console.log(JSON.stringify(r.result.value));
}finally{await c.send('Target.closeTarget',{targetId});c.close();}
