import { expect, type Page, type Frame } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import type { AnnotationDocument } from '../../apps/extension/src/editor/annotations';

export async function exerciseAnnotations(editor:Page|Frame,document:()=>Promise<AnnotationDocument>,beforePixelate?:()=>Promise<void>) {
  const page='page' in editor?editor.page():editor;
  const index=async()=> (await document())?.index??0;
  async function drag(tool:string,from:[number,number],to:[number,number]) {
    const before=await index();
    await page.bringToFront();
    await expect.poll(()=>editor.evaluate(()=>globalThis.document.hasFocus()&&globalThis.document.visibilityState==='visible')).toBe(true);
    await editor.getByRole('button',{name:tool,exact:true}).click();
    await expect(editor.getByRole('button',{name:tool,exact:true})).toHaveAttribute('aria-pressed','true');
    const surface=editor.getByRole('img',{name:'Screenshot annotation canvas'});
    const b=await surface.boundingBox();
    if(!b)throw Error('Missing annotation surface');
    await surface.evaluate(c=>{
      const canvas=c as HTMLCanvasElement & {diagnosticPointerTrace?:{events:unknown[];stop:()=>void}};
      const events:unknown[]=[];
      const listener=(event:Event)=>{const e=event as PointerEvent;if(events.length<24)events.push({type:e.type,x:e.clientX,y:e.clientY,buttons:e.buttons,pointerId:e.pointerId});};
      const types=['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture'];
      types.forEach(type=>canvas.addEventListener(type,listener));
      canvas.diagnosticPointerTrace={events,stop:()=>types.forEach(type=>canvas.removeEventListener(type,listener))};
    });
    try{
      await page.mouse.move(b.x+b.width*from[0],b.y+b.height*from[1]);await page.mouse.down();
      await page.mouse.move(b.x+b.width*to[0],b.y+b.height*to[1],{steps:8});await page.mouse.up();
      await expect.poll(index).toBe(before+1);
    }catch(error){
      const trace=await surface.evaluate(c=>{const canvas=c as HTMLCanvasElement & {diagnosticPointerTrace?:{events:unknown[]}};return {boundsAfter:canvas.getBoundingClientRect().toJSON(),width:innerWidth,height:innerHeight,dpr:devicePixelRatio,events:canvas.diagnosticPointerTrace?.events};});
      await mkdir('test-results',{recursive:true});
      await writeFile('test-results/annotation-failure.json',JSON.stringify({tool,from,to,boundsBefore:b,before,trace},null,2));
      await page.screenshot({path:'test-results/annotation-failure.png'});throw Error(`${tool} failed to persist: ${await editor.getByRole('alert').allTextContents()}`,{cause:error});
    }finally{await surface.evaluate(c=>{const canvas=c as HTMLCanvasElement & {diagnosticPointerTrace?:{stop:()=>void}};canvas.diagnosticPointerTrace?.stop();delete canvas.diagnosticPointerTrace;});}
  }
  await expect(editor.getByRole('button',{name:'Pencil',exact:true})).toBeEnabled();
  await editor.getByRole('button',{name:'Annotation color',exact:true}).click();
  await editor.getByLabel('Drawing color',{exact:true}).fill('#e6483d');
  await editor.getByRole('button',{name:'Annotation color',exact:true}).click();
  await drag('Rectangle',[.1,.1],[.5,.5]);
  const firstShape=(await document()).history[1]!.shapes[0]!;
  expect(firstShape.color).toBe('#e6483d');
  await drag('Move',[.12,.12],[.16,.16]);
  expect((await document()).history[2]!.shapes[0]!.points[0]!.x).toBeGreaterThan(firstShape.points[0]!.x);
  await editor.getByRole('button',{name:'Undo',exact:true}).click();await expect.poll(index).toBe(1);
  expect((await document()).history[1]!.shapes[0]).toEqual(firstShape);
  await editor.getByRole('button',{name:'Redo',exact:true}).click();await expect.poll(index).toBe(2);
  await drag('Circle',[.65,.2],[.9,.5]);
  await drag('Arrow',[.2,.6],[.6,.7]);
  await drag('Line',[.65,.65],[.9,.8]);
  await drag('Pencil',[.1,.85],[.5,.9]);
  await editor.getByRole('button',{name:'Text',exact:true}).click();
  await editor.getByLabel('Text size',{exact:true}).fill('28');
  const b=await editor.getByRole('img',{name:'Screenshot annotation canvas'}).boundingBox();
  await page.mouse.click(b!.x+b!.width*.15,b!.y+b!.height*.65);
  await expect(editor.getByRole('button',{name:'Create card',exact:true})).toBeDisabled();
  await editor.getByLabel('Annotation text',{exact:true}).fill('Check this area');
  await editor.getByRole('button',{name:'Add text',exact:true}).click();await expect.poll(index).toBe(7);
  expect((await document()).history[7]!.shapes.at(-1)!.text).toBe('Check this area');
  // A zero-area mask must not be recorded as a privacy redaction.
  await editor.getByRole('button',{name:'Pixelate',exact:true}).click();
  const maskBounds=await editor.getByRole('img',{name:'Screenshot annotation canvas'}).boundingBox();
  await page.mouse.move(maskBounds!.x+50,maskBounds!.y+50);await page.mouse.down();
  await page.mouse.move(maskBounds!.x+50,maskBounds!.y+100);await page.mouse.up();
  expect(await index()).toBe(7);
  await beforePixelate?.();
  // Keep retina pixel arrays inside the browser; return only bounded verification summaries.
  await editor.getByRole('img',{name:'Screenshot annotation canvas'}).evaluate(c=>{
    const canvas=c as HTMLCanvasElement & {annotationTestPixels?:Uint8ClampedArray};
    canvas.annotationTestPixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data;
  });
  await drag('Pixelate',[.08,.12],[.6,.35]);
  const pixelResult=await editor.getByRole('img',{name:'Screenshot annotation canvas'}).evaluate(c=>{
    const canvas=c as HTMLCanvasElement & {annotationTestPixels?:Uint8ClampedArray},before=canvas.annotationTestPixels!;delete canvas.annotationTestPixels;
    const ctx=canvas.getContext('2d')!,data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const x=Math.round(canvas.width*.2),y=Math.round(canvas.height*.2),at=(px:number,py:number)=>Array.from(data.slice((py*canvas.width+px)*4,(py*canvas.width+px)*4+4));
    let changed=0;for(let y=Math.round(canvas.height*.13);y<canvas.height*.34;y++)for(let x=Math.round(canvas.width*.09);x<canvas.width*.59;x++){const i=(y*canvas.width+x)*4;if(data[i]!==before[i]||data[i+1]!==before[i+1]||data[i+2]!==before[i+2])changed++;}
    return {changed,block:[at(x,y),at(x+1,y),at(x,y+1)]};
  });
  expect(pixelResult.changed).toBeGreaterThan(100);
  expect(pixelResult.block[0]).toEqual(pixelResult.block[1]);expect(pixelResult.block[0]).toEqual(pixelResult.block[2]);
  const beforeCancel=await index();
  await editor.getByRole('button',{name:'Rectangle',exact:true}).click();
  const bounds=await editor.getByRole('img',{name:'Screenshot annotation canvas'}).boundingBox();
  await page.mouse.move(bounds!.x+20,bounds!.y+20);await page.mouse.down();
  await page.mouse.move(bounds!.x+80,bounds!.y+80);await page.keyboard.press('Escape');await page.mouse.up();
  expect(await index()).toBe(beforeCancel);
  await drag('Crop',[.05,.05],[.95,.95]);
  const crop1=(await document()).history.at(-1)!.crop;
  await drag('Crop',[.1,.1],[.9,.9]);
  const crop2=(await document()).history.at(-1)!.crop;
  expect(crop2.x).toBeGreaterThan(crop1.x);expect(crop2.width).toBeLessThan(crop1.width);
  await editor.getByRole('button',{name:'Undo',exact:true}).click();await expect.poll(index).toBe(9);
  expect((await document()).history[9]!.crop).toEqual(crop1);
  await editor.getByRole('button',{name:'Redo',exact:true}).click();await expect.poll(index).toBe(10);
  return crop2;
}
