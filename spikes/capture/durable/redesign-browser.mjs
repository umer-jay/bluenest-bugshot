import {connect,until} from './cdp.mjs';
export async function browser(){
 const c=await connect(18744),contexts=new Set();
 async function page(url){
  const{browserContextId}=await c.send('Target.createBrowserContext',{disposeOnDetach:true});contexts.add(browserContextId);
  const{targetId}=await c.send('Target.createTarget',{url,browserContextId});
  const{sessionId}=await c.send('Target.attachToTarget',{targetId,flatten:true});
  const evaluate=async expression=>{const r=await c.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const ready=()=>until(async()=>{try{return await evaluate(`location.href!=='about:blank'&&document.readyState!=='loading'`);}catch{return false;}},'DOM ready',30000);
  const show=()=>c.send('Page.bringToFront',{},sessionId);
  const close=async()=>{await c.send('Target.disposeBrowserContext',{browserContextId});contexts.delete(browserContextId);};
  return{evaluate,ready,show,close,sessionId,targetId,browserContextId};
 }
 return{c,page,async close(){for(const browserContextId of contexts)await c.send('Target.disposeBrowserContext',{browserContextId}).catch(()=>{});c.close();}};
}
