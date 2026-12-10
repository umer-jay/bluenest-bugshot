// Driver-only: replace one successful owned schema read with503; never read headers/body.
export async function fieldResponseFault(context, extensionId, sourceId) {
 if(!/^[a-f0-9-]{36}$/i.test(sourceId))throw Error('Invalid diagnostic source');
 const debug=await context.browser().newBrowserCDPSession();
 const {targetInfos}=await debug.send('Target.getTargets');
 const target=targetInfos.find(t=>t.type==='service_worker'&&t.url.startsWith('chrome-extension://'+extensionId+'/'));
 if(!target)throw Error('Field fault worker unavailable');
 const {sessionId}=await debug.send('Target.attachToTarget',{targetId:target.targetId,flatten:false});
 const pending=new Map();let sequence=0;
 const state={successfulSchemaReads:0,injected:0,serverStatus:null,error:null};
 function command(method,params={}) {const id=++sequence;return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{pending.delete(id);reject(Error('Field fault command timeout'));},15000);
  pending.set(id,{resolve,reject,timer});debug.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id,method,params})}).catch(e=>{pending.delete(id);clearTimeout(timer);reject(e);});
 });}
 async function paused(p){
  if(p.request.method==='GET'&&p.request.url==='https://api.notion.com/v1/data_sources/'+sourceId&&p.responseStatusCode===200&&++state.successfulSchemaReads===3){
   state.serverStatus=200;await command('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:503,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify({object:'error',status:503,code:'service_unavailable',message:'Owned diagnostic transient response'})).toString('base64')});state.injected++;
  } else await command('Fetch.continueResponse',{requestId:p.requestId});
 }
 const listener=event=>{if(event.sessionId!==sessionId)return;const m=JSON.parse(event.message);
  if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error('Field fault command rejected')):p.resolve(m.result);}
  else if(m.method==='Fetch.requestPaused')void paused(m.params).catch(()=>{state.error='Field fault did not complete';});
 };
 debug.on('Target.receivedMessageFromTarget',listener);
 await command('Fetch.enable',{patterns:[{urlPattern:'https://api.notion.com/v1/data_sources/'+sourceId,requestStage:'Response'}]});
 return {state,async close(){try{await command('Fetch.disable');await debug.send('Target.detachFromTarget',{sessionId});}finally{debug.off('Target.receivedMessageFromTarget',listener);for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Field fault closed'));}pending.clear();await debug.detach();}}};
}
