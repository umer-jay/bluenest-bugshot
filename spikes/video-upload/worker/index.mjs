// Local-only feasibility relay. No production auth, deployment, secrets or global session state.
const PART=10*1024*1024;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'http://127.0.0.1:18746','Access-Control-Allow-Headers':'Content-Type,X-Chirp-Spike,X-Part-Bytes','Access-Control-Allow-Methods':'GET,POST,OPTIONS'}});
async function smallJSON(body,limit=4096){const reader=body.getReader(),chunks=[];let bytes=0;try{while(true){const{done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>limit)throw Error('Small JSON limit');chunks.push(value);}const out=new Uint8Array(bytes);let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.length;}return JSON.parse(new TextDecoder().decode(out));}finally{reader.releaseLock();}}
export default{async fetch(request,env){
 const url=new URL(request.url);if(request.method==='OPTIONS')return json({});
 if(env.UPSTREAM!=='http://127.0.0.1:18748/v1')return json({error:'Only loopback fake upstream supported'},403);
 const origin=request.headers.get('Origin');if(origin&&origin!=='http://127.0.0.1:18746')return json({error:'Origin denied'},403);
 if(request.headers.get('X-Chirp-Spike')!=='1')return json({error:'Local spike marker required'},403);
 try{
  if(url.pathname==='/uploads'&&request.method==='POST'){
   const data=await smallJSON(request.body);if(!Number.isSafeInteger(data.bytes)||data.bytes<=0||data.bytes>210*1024*1024)return json({error:'Invalid test file size'},400);
   const parts=Math.ceil(data.bytes/PART),res=await fetch(env.UPSTREAM+'/file_uploads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'multi_part',filename:'synthetic.bin',content_type:'application/octet-stream',number_of_parts:parts,expected_bytes:data.bytes})});return json({...await smallJSON(res.body,16384),parts},res.status);
  }
  const match=url.pathname.match(/^\/uploads\/([a-f0-9-]+)\/(parts\/(\d+)|complete)$/);
  if(!match||request.method!=='POST')return json({error:'Route not found'},404);
  const id=match[1];if(match[2]==='complete'){const res=await fetch(env.UPSTREAM+'/file_uploads/'+id+'/complete',{method:'POST'});return json(await smallJSON(res.body,16384),res.status);}
  const part=Number(match[3]),expected=Number(request.headers.get('X-Part-Bytes'));if(!Number.isSafeInteger(part)||part<1||part>21||!Number.isSafeInteger(expected)||expected<1||expected>PART)return json({error:'Invalid part size/number'},400);
  const boundary='chirp-'+crypto.randomUUID(),encode=s=>new TextEncoder().encode(s),prefix=encode(`--${boundary}\r\nContent-Disposition: form-data; name="part_number"\r\n\r\n${part}\r\n--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="synthetic.bin"\r\nContent-Type: application/octet-stream\r\n\r\n`),suffix=encode(`\r\n--${boundary}--\r\n`),reader=request.body.getReader();let forwarded=0,peakChunkBytes=0,phase=0;
  const body=new ReadableStream({async pull(controller){try{if(phase===0){phase=1;controller.enqueue(prefix);return;}const{done,value}=await reader.read();if(done){if(forwarded!==expected)throw Error('Part length mismatch');controller.enqueue(suffix);controller.close();reader.releaseLock();return;}forwarded+=value.byteLength;peakChunkBytes=Math.max(peakChunkBytes,value.byteLength);if(forwarded>expected||forwarded>PART)throw Error('Part limit');controller.enqueue(value);}catch(e){await reader.cancel().catch(()=>{});controller.error(e);}},async cancel(reason){await reader.cancel(reason);}});
  const res=await fetch(env.UPSTREAM+'/file_uploads/'+id+'/send',{method:'POST',headers:{'Content-Type':'multipart/form-data; boundary='+boundary},body});const ack=await smallJSON(res.body,16384);return json({...ack,relay:{forwarded,peakChunkBytes,wholeFileBuffered:false}},res.status);
 }catch(e){return json({error:e.message.slice(0,120)},502);}
}};
