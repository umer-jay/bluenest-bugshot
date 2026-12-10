// Only the owned credential-free fixture. No text, values, attributes, URLs or keys are recorded.
import type {BrowserContext,Frame,Page,TestInfo,Locator} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
export async function inputDiagnostics(context:BrowserContext,page:Page,frame:Frame,button:Locator,info:TestInfo,traceName='native-close'){
 const events:unknown[]=[];const started=performance.now();
 await context.exposeBinding('__chirpInputDiagnostic',(source,value)=>{
  if(source.page!==page||!(source.frame===frame||source.frame===page.mainFrame()))return;
  events.push({elapsedMs:Math.round(performance.now()-started),document:source.frame===frame?'extension':'source',...value});
 });
 const listen=(button:Element|null)=>{
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','focus','blur'])document.addEventListener(type,event=>{
   const target=event.composedPath()[0];const pointer=event instanceof MouseEvent;const rect=button?.getBoundingClientRect();
   void (globalThis as any).__chirpInputDiagnostic({type:event.type,trusted:event.isTrusted,buttonTarget:button?event.composedPath().includes(button):false,fonts:document.fonts.status,...(rect?{targetRect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height}}:{}),target:target instanceof Element?target.tagName:'other',close:target instanceof Element&&target.getAttribute('aria-label')==='Close Chirp',...(pointer?{x:event.clientX,y:event.clientY,button:event.button}:{}),focused:document.hasFocus()}).catch(()=>undefined);
  },true);
 };
 await page.evaluate(listen,null);const handle=await button.elementHandle();if(!handle)throw Error('Diagnostic target missing');try{await frame.evaluate(listen,handle);}finally{await handle.dispose();}
 await context.tracing.start({screenshots:false,snapshots:true,sources:false});
 const snapshots:unknown[]=[];
 async function snapshot(stage:string){
  const source=await page.evaluate(()=>({focus:document.hasFocus(),visibility:document.visibilityState,active:document.activeElement?.tagName,width:innerWidth,height:innerHeight,x:scrollX,y:scrollY,fonts:document.fonts.status}));
  const target=await button.evaluate(b=>{const rect=b.getBoundingClientRect();let hit:Element|null=b.getRootNode() instanceof ShadowRoot?(b.getRootNode() as ShadowRoot).elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2):document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);return {focus:document.hasFocus(),visibility:document.visibilityState,active:document.activeElement?.tagName,rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},hit:hit?.tagName,hitIsButton:hit===b,disabled:(b as HTMLButtonElement).disabled};});
  snapshots.push({stage,elapsedMs:Math.round(performance.now()-started),source,target,absoluteBox:await button.boundingBox()});
 }
 return {snapshot,async save(failed:boolean){await context.tracing.stop(failed?{path:info.outputPath(traceName+'-trace.zip')}:{});await writeFile(info.outputPath('native-input.json'),JSON.stringify({scope:'credential-free native fixture',events,snapshots},null,2)+'\n');}};
}
