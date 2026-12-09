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
 expect(calls).toEqual([null,'bytes=0-65535','bytes=65536-99999']);expect(result.data.equals(source)).toBe(true);expect(result).toMatchObject({method:'range',parts:2});
});
it('rejects a mismatched Content-Range even when the payload length looks correct',async()=>{
 const fetcher=vi.fn(async()=>new Response(new Uint8Array(100),{status:206,headers:{'Content-Range':'bytes 1-100/100'}}));
 await expect(verifiedDownload('https://files.example.test/owned.png',100,{fetcher,rangeOnly:true})).rejects.toThrow('range mismatch');
});
it('rejects a truncated range body instead of accepting a partial file',async()=>{
 const fetcher=vi.fn(async()=>new Response(new Uint8Array(99),{status:206,headers:{'Content-Range':'bytes 0-99/100'}}));
 await expect(verifiedDownload('https://files.example.test/owned.png',100,{fetcher,rangeOnly:true})).rejects.toThrow('Incomplete download');
});
