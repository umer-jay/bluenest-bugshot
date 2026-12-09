// Verification only: read every expected byte, including a slow signed file via strict ranges.
// The caller still compares the complete SHA256 with the saved original.
const PART_BYTES=64*1024;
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
  const fetcher=options.fetcher??fetch;
  if(!options.rangeOnly){
    try{const response=await fetcher(url,{signal:AbortSignal.timeout(30000),credentials:'omit'});if(!response.ok)throw Error('Download rejected');return {data:await readBody(response,bytes),method:'whole' as const,parts:1};}
    catch{/* A partial/aborted body is never accepted; retry the complete byte space below. */}
  }
  const chunks:Buffer[]=[];
  for(let start=0;start<bytes;start+=PART_BYTES){
    const end=Math.min(bytes-1,start+PART_BYTES-1);
    const response=await fetcher(url,{headers:{Range:`bytes=${start}-${end}`},signal:AbortSignal.timeout(30000),credentials:'omit'});
    if(start===0&&response.status===200)return {data:await readBody(response,bytes),method:'whole' as const,parts:1};
    if(response.status!==206||response.headers.get('Content-Range')!==`bytes ${start}-${end}/${bytes}`){await response.body?.cancel();throw Error('Download range mismatch');}
    chunks.push(await readBody(response,end-start+1));
  }
  const data=Buffer.concat(chunks);if(data.length!==bytes)throw Error('Incomplete range reassembly');
  return {data,method:'range' as const,parts:chunks.length};
}
