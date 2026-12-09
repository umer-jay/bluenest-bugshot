import {it,expect,vi} from 'vitest';
import {verifiedDownload} from './verified-download';
it('replaces an interrupted full body with every nonoverlapping byte range, including the tail',async()=>{
 const source=Buffer.from(Array.from({length:100000},(_,i)=>i%251));
 const calls:(string|null)[]=[];
 const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>{
  const range=new Headers(init?.headers).get('Range');calls.push(range);
  if(!range)return new Response(new ReadableStream({start(controller){controller.enqueue(source.subarray(0,8));controller.error(Error('body interrupted'));}}));
  const [start,end]=range.slice(6).split('-').map(Number) as [number,number];
  return new Response(source.subarray(start,end+1),{status:206,headers:{'Content-Range':`bytes ${start}-${end}/${source.length}`}});
 });
 const result=await verifiedDownload('https://files.example.test/owned.png',source.length,{fetcher:fetcher as typeof fetch});
 expect(calls).toEqual([null,'bytes=0-16383','bytes=16384-32767','bytes=32768-49151','bytes=49152-65535','bytes=65536-81919','bytes=81920-98303','bytes=98304-99999']);expect(result.data.equals(source)).toBe(true);expect(result).toMatchObject({method:'range',parts:7});
});
it('rejects a mismatched Content-Range even when the payload length looks correct',async()=>{
 const fetcher=vi.fn(async()=>new Response(new Uint8Array(100),{status:206,headers:{'Content-Range':'bytes 1-100/100'}}));
 await expect(verifiedDownload('https://files.example.test/owned.png',100,{fetcher,rangeOnly:true})).rejects.toThrow('range mismatch');
});
it('rejects a truncated range body instead of accepting a partial file',async()=>{
 const fetcher=vi.fn(async()=>new Response(new Uint8Array(99),{status:206,headers:{'Content-Range':'bytes 0-99/100'}}));
 await expect(verifiedDownload('https://files.example.test/owned.png',100,{fetcher,rangeOnly:true})).rejects.toThrow('Incomplete download');
});

it('retries a failed range without reusing its partial bytes',async()=>{
 const source=Buffer.from(Array.from({length:70000},(_,i)=>i%251));let first=true;
 const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>{
  const range=new Headers(init?.headers).get('Range')!;
  const [start,end]=range.slice(6).split('-').map(Number) as [number,number];
  const headers={'Content-Range':`bytes ${start}-${end}/${source.length}`};
  if(first){first=false;return new Response(new Uint8Array(8),{status:206,headers});}
  return new Response(source.subarray(start,end+1),{status:206,headers});
 });
 const result=await verifiedDownload('https://files.example.test/owned.png',source.length,{fetcher:fetcher as typeof fetch,rangeOnly:true});
 expect(result.data.equals(source)).toBe(true);expect(fetcher).toHaveBeenCalledTimes(6);expect(result.parts).toBe(5);
});

it('discards a truncated whole response to a range and reassembles out-of-order retries',async()=>{
 const source=Buffer.from(Array.from({length:100000},(_,i)=>i%251));let first=true;
 const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>{
  if(first){first=false;return new Response(new Uint8Array(8),{status:200});}
  const [start,end]=new Headers(init?.headers).get('Range')!.slice(6).split('-').map(Number) as [number,number];
  if(start===16384)await new Promise(ok=>setTimeout(ok,30));
  return new Response(source.subarray(start,end+1),{status:206,headers:{'Content-Range':`bytes ${start}-${end}/${source.length}`}});
 });
 const result=await verifiedDownload('https://files.example.test/owned.png',source.length,{fetcher:fetcher as typeof fetch,rangeOnly:true});
 expect(result.data.equals(source)).toBe(true);expect(result.method).toBe('range');expect(result.parts).toBe(7);
});
