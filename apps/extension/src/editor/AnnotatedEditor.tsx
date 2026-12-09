import { useEffect, useRef, useState } from 'preact/hooks';
import { Editor, type EditorProps, type Tool } from './Editor';
import { commitScene, exportImagePair, validAnnotations, hitShape, imagePoint, initialAnnotations, moveShape, renderScene, sceneOf, selection, type AnnotationDocument, type AnnotationOutputs, type Point, type Scene, type Shape } from './annotations';

interface Props extends Omit<EditorProps,'media'|'annotation'> {
  source: string;
  document: AnnotationDocument | null;
  sourceBlob: Blob;
  prepareOriginal: boolean;
  onAnnotation: (doc:AnnotationDocument, outputs:Promise<AnnotationOutputs>)=>void;
  onInteraction: (busy:boolean)=>void;
}
type Gesture={id:number;start:Point;scene:Scene;shape:Shape|null;moving:number;crop:boolean};
export function AnnotatedEditor(props:Props) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const image=useRef<HTMLImageElement|null>(null);
  const gesture=useRef<Gesture|null>(null);
  const [doc,setDoc]=useState<AnnotationDocument|null>(props.document);
  const current=useRef(doc);
  const [tool,setTool]=useState<Tool>('pencil');
  const [cropMode,setCropMode]=useState(false);
  const [color,setColor]=useState('#d319e6');
  const [options,setOptions]=useState(false);
  const [fontSize,setFontSize]=useState(20);
  const [text,setText]=useState<{point:Point;value:string;color:string;size:number}|null>(null);
  const [error,setError]=useState('');
  const [ready,setReady]=useState(false);
  const textInput=useRef<HTMLInputElement>(null);
  const disabled=Boolean(props.readOnly);
  function paint(scene?:Scene) {if(canvas.current&&image.current&&current.current)renderScene(canvas.current,image.current,scene??sceneOf(current.current));}
  useEffect(()=>{
    let active=true;const source=new Image();source.onload=()=>{
      if(!active)return;image.current=source;
      const next=props.document??initialAnnotations(source.naturalWidth,source.naturalHeight);
      if(!validAnnotations(next)||next.width!==source.naturalWidth||next.height!==source.naturalHeight){setError('The saved image and annotation dimensions differ. Reopen the saved draft.');return;}
      current.current=next;setDoc(next);setError('');setReady(true);paint();
      if(props.prepareOriginal&&!disabled)props.onAnnotation(next,exportImagePair(canvas.current!,source,props.sourceBlob,next));
    };source.onerror=()=>{if(active)setError('Could not decode the saved screenshot. Reopen it before sending.');};source.src=props.source;
    return()=>{active=false;image.current=null;props.onInteraction(false);};
  },[props.source]);
  useEffect(()=>{if(text)textInput.current?.focus();},[Boolean(text)]);
  function cancel(){gesture.current=null;setText(null);props.onInteraction(false);paint();}
  useEffect(()=>{if(disabled&&gesture.current){gesture.current=null;props.onInteraction(false);paint();}},[disabled]);
  function save(next:AnnotationDocument){
    current.current=next;setDoc(next);setError('');paint();
    props.onAnnotation(next,exportImagePair(canvas.current!,image.current!,props.sourceBlob,next));
  }
  function commit(scene:Scene){try{save(commitScene(current.current!,scene));}catch(e){setError(e instanceof Error?e.message:'Could not save these marks.');paint();}}
  function point(event:PointerEvent){const bounds=canvas.current!.getBoundingClientRect();return imagePoint({x:event.clientX,y:event.clientY},bounds,sceneOf(current.current!).crop);}
  function down(event:PointerEvent){
    if(disabled||!ready||!current.current||event.button!==0||gesture.current||text)return;
    event.preventDefault();const start=point(event),scene=sceneOf(current.current),scale=scene.crop.width/canvas.current!.getBoundingClientRect().width;
    if(tool==='text'&&!cropMode){setText({point:start,value:'',color,size:fontSize*scale});props.onInteraction(true);return;}
    let moving=-1;
    if(tool==='cursor'&&!cropMode){const ctx=canvas.current!.getContext('2d')!;for(let i=scene.shapes.length-1;i>=0;i--)if(hitShape(scene.shapes[i]!,start,7*scale,ctx)){moving=i;break;}if(moving<0)return;}
    const shape:Shape|null=tool==='cursor'||cropMode?null:{type:tool,points:tool==='pencil'?[start]:[start,start],color,width:Math.max(1,3*scale),text:'',fontSize:fontSize*scale};
    gesture.current={id:event.pointerId,start,scene,shape,moving,crop:cropMode};
    canvas.current!.setPointerCapture(event.pointerId);props.onInteraction(true);
  }
  function preview(event:PointerEvent):Scene|null {
    const g=gesture.current;if(!g||g.id!==event.pointerId||!current.current)return null;
    const p=point(event);
    if(g.crop){paint(g.scene);const r=selection(g.start,p),ctx=canvas.current!.getContext('2d')!,c=g.scene.crop;
      ctx.fillStyle='#0006';ctx.fillRect(0,0,c.width,r.y-c.y);ctx.fillRect(0,r.y-c.y,r.x-c.x,r.height);ctx.fillRect(r.x-c.x+r.width,r.y-c.y,c.width-(r.x-c.x+r.width),r.height);ctx.fillRect(0,r.y-c.y+r.height,c.width,c.height-(r.y-c.y+r.height));ctx.strokeStyle='#646edf';ctx.lineWidth=2;ctx.strokeRect(r.x-c.x,r.y-c.y,r.width,r.height);return {...g.scene,crop:r};}
    if(g.moving>=0){const shapes=g.scene.shapes.map((s,i)=>i===g.moving?moveShape(s,{x:p.x-g.start.x,y:p.y-g.start.y},current.current!.width,current.current!.height):s);return {...g.scene,shapes};}
    if(!g.shape)return null;
    if(g.shape.type==='pencil'&&g.shape.points.length>=2000){gesture.current=null;props.onInteraction(false);setError('This pencil stroke reached its limit. Draw it in shorter strokes; your saved marks are kept.');paint();return null;}
    if(g.shape.type==='pencil') {if(g.shape.points.length<2000&&Math.hypot(p.x-g.shape.points.at(-1)!.x,p.y-g.shape.points.at(-1)!.y)>.5)g.shape={...g.shape,points:[...g.shape.points,p]};}
    else g.shape={...g.shape,points:[g.start,p]};
    return {...g.scene,shapes:[...g.scene.shapes,g.shape]};
  }
  function move(event:PointerEvent){const scene=preview(event);if(scene&&!gesture.current?.crop)paint(scene);}
  function up(event:PointerEvent){
    const g=gesture.current;if(!g||g.id!==event.pointerId)return;
    const scene=preview(event),p=point(event);gesture.current=null;props.onInteraction(false);
    if(canvas.current!.hasPointerCapture(event.pointerId))canvas.current!.releasePointerCapture(event.pointerId);
    if(!scene||((g.crop||g.shape?.type!=='pencil')&&Math.hypot(p.x-g.start.x,p.y-g.start.y)<2)||((g.crop||g.shape?.type==='pixelate')&&(Math.abs(p.x-g.start.x)<2||Math.abs(p.y-g.start.y)<2))){paint();return;}
    if(g.crop){const c=g.scene.crop,r=scene.crop;r.x=Math.min(c.x+c.width-1,Math.max(c.x,r.x));r.y=Math.min(c.y+c.height-1,Math.max(c.y,r.y));r.width=Math.min(r.width,c.x+c.width-r.x);r.height=Math.min(r.height,c.y+c.height-r.y);setCropMode(false);}
    commit(scene);
  }
  function history(delta:number){if(disabled||!current.current)return;cancel();const next=current.current.index+delta;if(next>=0&&next<current.current.history.length)save({...current.current,index:next});}
  function key(event:KeyboardEvent){
    if(event.key==='Escape'&&(gesture.current||text||cropMode||options)){event.stopPropagation();event.preventDefault();cancel();setCropMode(false);setOptions(false);}
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='z'&&!(event.target instanceof HTMLInputElement)&&!(event.target instanceof HTMLTextAreaElement)){event.preventDefault();event.stopPropagation();history(event.shiftKey?1:-1);}
  }
  const annotation={active:cropMode ? 'crop' as const : tool,color,onSelect:(next:Tool)=>{cancel();setTool(next);setCropMode(false);setOptions(next==='text');},onColor:()=>setOptions(!options),onUndo:()=>history(-1),onRedo:()=>history(1),canUndo:!disabled&&Boolean(doc&&doc.index>0),canRedo:!disabled&&Boolean(doc&&doc.index<doc.history.length-1)};
  return <div onKeyDownCapture={key}>
    <Editor {...props} submitDisabled={props.submitDisabled||!ready} {...(ready?{annotation}:{})} onClose={()=>{if(text){setError('Add or cancel your text before closing.');return;}cancel();props.onClose();}} media={<div class="annotation-surface">
      <canvas ref={canvas} class="annotation-canvas" aria-label="Screenshot annotation canvas" role="img" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={()=>{if(gesture.current)cancel();}} style={doc?{aspectRatio:`${sceneOf(doc).crop.width}/${sceneOf(doc).crop.height}`,cursor:disabled?'default':tool==='cursor'&&!cropMode?'move':'crosshair'}:{}} />
      {!ready&&<p role="status">Loading screenshot…</p>}
    </div>} mediaActions={<>
      <button class="crop-tool" type="button" aria-pressed={cropMode} disabled={disabled||!ready} onClick={()=>{cancel();setCropMode(!cropMode);setOptions(false);}}>Crop</button>
      {options&&<div class="annotation-options"><label>Color<input aria-label="Drawing color" type="color" value={color} disabled={disabled} onInput={e=>setColor(e.currentTarget.value)} /></label>{tool==='text'&&<label>Text size<input aria-label="Text size" type="number" min="10" max="48" value={fontSize} disabled={disabled} onInput={e=>setFontSize(Math.max(10,Math.min(48,Number(e.currentTarget.value)||20)))} /></label>}</div>}
      {text&&<form class="annotation-text" onSubmit={e=>{e.preventDefault();if(text.value.trim()&&current.current)commit({...sceneOf(current.current),shapes:[...sceneOf(current.current).shapes,{type:'text',points:[text.point],color:text.color,width:1,fontSize:text.size,text:text.value}]});setText(null);props.onInteraction(false);}}><label>Annotation text<input ref={textInput} aria-label="Annotation text" maxLength={500} value={text.value} onInput={e=>setText({...text,value:e.currentTarget.value})} /></label><button type="submit">Add text</button><button type="button" onClick={cancel}>Cancel text</button></form>}
      {cropMode&&<p class="annotation-hint">Drag to keep part of the image. Escape cancels.</p>}
      {error&&<p class="annotation-hint" role="alert">{error}</p>}
    </>} />
  </div>;
}
