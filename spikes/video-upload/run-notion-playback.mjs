import {readFile,writeFile} from 'node:fs/promises';
import {connect,until} from '../capture/durable/cdp.mjs';
const {url} = JSON.parse(await readFile('/tmp/chirp-notion-playback.json','utf8'));
const c = await connect(18744);
const {targetId} = await c.send('Target.createTarget',{url:'http://127.0.0.1:18746/'});
const {sessionId} = await c.send('Target.attachToTarget',{targetId,flatten:true});
const evaluate = async expression => {
  const r=await c.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},sessionId);
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
  return r.result.value;
};
// Poll long media operations so the CDP helper's20-second command limit does not truncate them.
const operation = async (expression,label,timeout=30000) => {
  await evaluate(`window.__chirpMedia={done:false};Promise.resolve(${expression}).then(value=>window.__chirpMedia={done:true,value},()=>window.__chirpMedia={done:true,error:true});void 0;`);
  await until(()=>evaluate('window.__chirpMedia.done'),label,timeout);
  const state=await evaluate('window.__chirpMedia');
  if(state.error)throw Error(label+' failed');
  return state.value;
};
const result={complete:false,source:'Notion signed hosted asset for persisted native video block; URL deliberately not exported',notionEditorControlsAutomated:false,network:[]};
c.on(e=>{if(e.params?.type!=='Media')return;if(e.method==='Network.requestWillBeSent')result.network.push({event:'request',range:e.params.request.headers.Range||e.params.request.headers.range||null});if(e.method==='Network.responseReceived'){const r=e.params.response;result.network.push({event:'response',status:r.status,contentLength:r.headers['content-length']||r.headers['Content-Length']||null,contentRange:r.headers['content-range']||r.headers['Content-Range']||null});}});
try {
  await until(async()=>{try{return await evaluate("!!document.querySelector('video')");}catch{return false;}},'video element');
  await c.send('Page.bringToFront',{},sessionId);
  await c.send('Network.enable',{},sessionId);
  result.metadata=await operation(`new Promise((resolve,reject)=>{const processLarge=${process.env.CHIRP_LARGE_NOTION_PLAYBACK==='1'},v=document.querySelector('video');v.preload=processLarge?'auto':'metadata';v.onloadedmetadata=()=>resolve({finite:Number.isFinite(v.duration),duration:v.duration,width:v.videoWidth,height:v.videoHeight});v.onerror=()=>reject(Error('Media load failed'));v.src=${JSON.stringify(url)};})`,'Hosted metadata',120000);
  console.log(JSON.stringify({metadata:result.metadata}));
  if(process.env.CHIRP_LARGE_NOTION_PLAYBACK==='1')result.initialPlayback=await operation(`(async()=>{const v=document.querySelector('video');v.muted=true;const start=v.currentTime;await v.play();await new Promise(r=>setTimeout(r,600));v.pause();return{advancedSeconds:v.currentTime-start,decodedFrames:v.getVideoPlaybackQuality().totalVideoFrames};})()`,'Initial hosted playback',120000);
  result.seeks=[];
  const times=process.env.CHIRP_LARGE_NOTION_PLAYBACK==='1'?[1,18,35]:[1,5];
  for(const time of times) {
    const seek=await operation(`new Promise((resolve,reject)=>{const v=document.querySelector('video');v.onseeked=()=>resolve({requested:${time},actual:v.currentTime,readyState:v.readyState,seekable:v.seekable.length>0});v.onerror=()=>reject(Error('Seek failed'));v.currentTime=${time};})`,'Hosted seek',120000);
    result.seeks.push(seek); console.log(JSON.stringify({seek}));
  }
  result.playback=await operation(`(async()=>{const v=document.querySelector('video');v.muted=true;const start=v.currentTime;await v.play();await new Promise(r=>setTimeout(r,600));v.pause();return{advancedSeconds:v.currentTime-start,decodedFrames:v.getVideoPlaybackQuality().totalVideoFrames};})()`,'Hosted playback');
  result.complete=result.metadata.finite&&result.seeks.every(s=>s.requested===s.actual&&s.seekable&&s.readyState>=2)&&result.playback.advancedSeconds>.3&&result.playback.decodedFrames>0;
} catch(error) { result.error={name:error.name,message:error.message.slice(0,200)};process.exitCode=1; }
finally {
  await writeFile(process.env.CHIRP_NOTION_PLAYBACK_OUTPUT||'spikes/video-upload/results/notion-hosted-playback.json',JSON.stringify(result,null,2)+'\n');
  await c.send('Target.closeTarget',{targetId});c.close();console.log(JSON.stringify(result));
}
