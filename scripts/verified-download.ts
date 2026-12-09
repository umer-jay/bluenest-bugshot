// Verification only: read every expected byte, including a slow signed file via strict ranges.
// The caller still compares the complete SHA256 with the saved original.
const PART_BYTES=16*1024;
async function readBody(response:Response,limit:number):Promise<Buffer>{
  if(!response.body)throw Error('Missing download body');
  const reader=response.body.getReader(),chunks:Buffer[]=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw Error('Download exceeds expected size');}chunks.push(Buffer.from(value));}}
  finally{reader.releaseLock();}
  if(total!==limit)throw Error('Incomplete download');
  return Buffer.concat(chunks);
}
export async function verifiedDownload(url:string,bytes:number,options:{rangeOnly?:boolean;fetcher?:typeof fetch}={}){
  if(!Number.isSafeInteger(bytes)||bytes<1)throw Error('Invalid expected file size');
  const fetcher=options.fetcher??fetch,deadline=AbortSignal.timeout(120000);
  const signal=()=>AbortSignal.any([deadline,AbortSignal.timeout(20000)]);
  if(!options.rangeOnly){
    try{const response=await fetcher(url,{signal:signal(),credentials:'omit'});if(!response.ok)throw Error('Download rejected');return {data:await readBody(response,bytes),method:'whole' as const,parts:1};}
    catch{/* A partial/aborted body is never accepted; retry the complete byte space below. */}
  }
  const count=Math.ceil(bytes/PART_BYTES),chunks:Buffer[]=new Array(count);let cursor=0,wholeResponse=false;
  async function readPart(index:number){
    const start=index*PART_BYTES,end=Math.min(bytes-1,start+PART_BYTES-1);
    // A failed part is discarded and requested again; no partial bytes enter reassembly.
    let part:Buffer|undefined;
    for(let attempt=0;attempt<3;attempt++){
      deadline.throwIfAborted();
      try{
        const response=await fetcher(url,{headers:{Range:`bytes=${start}-${end}`},signal:signal(),credentials:'omit'});
        if(start===0&&response.status===200){const data=await readBody(response,bytes);wholeResponse=true;return data;}
        if(response.status!==206||response.headers.get('Content-Range')!==`bytes ${start}-${end}/${bytes}`){await response.body?.cancel();throw Error('Download range mismatch');}
        part=await readBody(response,end-start+1);break;
      }catch(error){if(attempt===2||deadline.aborted)throw error;await new Promise(ok=>setTimeout(ok,100*(attempt+1)));}
    }
    if(!part)throw Error('Missing verified download part');
    return part;
  }
  // Bound parallelism: a slow file should not require hundreds of serialized connections.
  const first=await readPart(0);
  if(wholeResponse)return {data:first,method:'whole' as const,parts:1};
  chunks[0]=first;cursor=1;
  await Promise.all(Array.from({length:Math.min(4,count-1)},async()=>{
    while(cursor<count){const index=cursor++;chunks[index]=await readPart(index);}
  }));
  const data=Buffer.concat(chunks);if(data.length!==bytes)throw Error('Incomplete range reassembly');
  return {data,method:'range' as const,parts:chunks.length};
}
