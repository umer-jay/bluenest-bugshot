import {browser} from 'wxt/browser';
import {prepareCapturePage,controlCapturePage} from './capture-page';
import {assertImageBounds,fullPageOffsets,regionPixels,tileSlice,type CaptureChoice} from './capture-geometry';
export interface CaptureTarget {tabId:number;windowId:number;documentId:string;job:string;check:()=>Promise<void>}
const delay=(ms:number)=>new Promise<void>(ok=>setTimeout(ok,ms));
function decode(data:string){if(!data.startsWith('data:image/png;base64,'))throw Error('Could not decode the screenshot.');return new Blob([Uint8Array.from(atob(data.slice(22)),c=>c.charCodeAt(0))],{type:'image/png'});}
async function dataUrl(blob:Blob){if(blob.size>5*1024*1024)throw Error('This screenshot exceeds 5 MiB. Choose a smaller region.');const b=new Uint8Array(await blob.arrayBuffer());let text='';for(let i=0;i<b.length;i+=8192)text+=String.fromCharCode(...b.subarray(i,i+8192));return 'data:image/png;base64,'+btoa(text);}
export async function capturePixels(t:CaptureTarget,choice:CaptureChoice){
 async function control(command:'scroll'|'hide'|'show'|'finish',y=0){const [r]=await browser.scripting.executeScript({target:{tabId:t.tabId,documentIds:[t.documentId]},func:controlCapturePage,args:[t.job,command,y]});if(command!=='finish'&&!r?.result?.active)throw Error('Capture stopped or the page changed. Retry.');return r?.result as any;}
 await t.check();const [prepared]=await browser.scripting.executeScript({target:{tabId:t.tabId,documentIds:[t.documentId]},func:prepareCapturePage,args:[t.job,choice.mode==='fullPage']});const size=prepared?.result;
 let canvas:OffscreenCanvas|undefined;const bitmaps:ImageBitmap[]=[];
 try{
  if(!size||size.width<1||size.height<1)throw Error('Could not measure the page.');
  if(choice.mode==='fullPage'&&size.totalWidth>size.width+1)throw Error('This page scrolls horizontally. Choose a region or visible area.');
  const offsets=choice.mode==='fullPage'?fullPageOffsets(size.totalHeight,size.height):[size.y];let covered=0,ratio=1;
  for(let i=0;i<offsets.length;i++){
   await t.check();if(choice.mode==='fullPage')await control('scroll',offsets[i]);await delay(200);await t.check();const before=await control('hide');
   if(before.width!==size.width||before.height!==size.height||choice.mode==='fullPage'&&(before.totalHeight!==size.totalHeight||before.totalWidth!==size.totalWidth||Math.abs(before.y-offsets[i]!)>1))throw Error('The page size or scroll position changed. Retry after it settles.');
   const raw=await browser.tabs.captureVisibleTab(t.windowId,{format:'png'});const after=await control('show');await t.check();if(after.width!==before.width||after.height!==before.height||after.y!==before.y||after.x!==before.x||choice.mode==='fullPage'&&after.totalHeight!==size.totalHeight)throw Error('The page moved during capture. Retry.');
   const bitmap=await createImageBitmap(decode(raw));bitmaps.push(bitmap);const scale=bitmap.width/size.width;
   if(Math.abs(bitmap.height/size.height-scale)>.02)throw Error('The capture scale changed. Retry without resizing the page.');
   if(i===0){ratio=scale;const width=bitmap.width,height=choice.mode==='fullPage'?Math.round(size.totalHeight*ratio):bitmap.height;assertImageBounds(width,height);canvas=new OffscreenCanvas(width,height);}else if(Math.abs(scale-ratio)>.0001||bitmap.width!==canvas!.width)throw Error('The page zoom changed. Retry.');
   const ctx=canvas!.getContext('2d');if(!ctx)throw Error('Could not prepare the screenshot.');
   if(choice.mode==='fullPage'){const part=tileSlice(covered,Math.round(before.y*ratio),bitmap.height,canvas!.height);ctx.drawImage(bitmap,0,part.sourceY,bitmap.width,part.height,0,part.destinationY,bitmap.width,part.height);covered+=part.height;}else ctx.drawImage(bitmap,0,0);
   bitmap.close();bitmaps.pop();if(i+1<offsets.length)await delay(600);
  }
  if(!canvas||choice.mode==='fullPage'&&covered!==canvas.height)throw Error('The full-page capture is incomplete. Retry.');
  if(choice.mode==='region'){const crop=regionPixels(choice.region,canvas.width,canvas.height),region=new OffscreenCanvas(crop.width,crop.height),ctx=region.getContext('2d');if(!ctx)throw Error('Could not crop the screenshot.');ctx.drawImage(canvas,crop.x,crop.y,crop.width,crop.height,0,0,crop.width,crop.height);canvas.width=1;canvas.height=1;canvas=region;}
  await t.check();const png=await canvas.convertToBlob({type:'image/png'});return {dataUrl:await dataUrl(png),viewport:{width:size.width,height:size.height,pixelRatio:ratio}};
 }finally{for(const b of bitmaps)b.close();await control('finish').catch(()=>undefined);if(canvas){canvas.width=1;canvas.height=1;}canvas=undefined;}
}
