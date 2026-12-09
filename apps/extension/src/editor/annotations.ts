// Coordinates are always original-image pixels. Crop is a view, never a resampled source.
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };
export type ShapeKind = 'pencil' | 'rectangle' | 'circle' | 'arrow' | 'line' | 'text' | 'pixelate';
export interface Shape { type: ShapeKind; points: Point[]; color: string; width: number; text: string; fontSize: number }
export interface Scene { crop: Rect; shapes: Shape[] }
export interface AnnotationDocument { width: number; height: number; history: Scene[]; index: number }
export const MAX_HISTORY = 40;
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v,k));
const integer = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export function validAnnotations(v: unknown): v is AnnotationDocument {
  if (!object(v) || !exact(v,['width','height','history','index']) || !integer(v.width) || !integer(v.height) || v.width < 1 || v.height < 1 || v.width > 16384 || v.height > 16384 || v.width*v.height > 20_000_000 || !integer(v.index) || !Array.isArray(v.history) || v.history.length < 1 || v.history.length > MAX_HISTORY || v.index < 0 || v.index >= v.history.length) return false;
  const {width,height} = v;
  try { if (JSON.stringify(v).length > 500_000) return false; } catch { return false; }
  return v.history.every(s => {
    if (!object(s) || !exact(s,['crop','shapes']) || !object(s.crop) || !exact(s.crop,['x','y','width','height']) || !Array.isArray(s.shapes) || s.shapes.length > 200) return false;
    const r=s.crop;
    if (![r.x,r.y,r.width,r.height].every(integer) || (r.x as number)<0 || (r.y as number)<0 || (r.width as number)<1 || (r.height as number)<1 || (r.x as number)+(r.width as number)>width || (r.y as number)+(r.height as number)>height) return false;
    return s.shapes.every(a => object(a) && exact(a,['type','points','color','width','text','fontSize']) && ['pencil','rectangle','circle','arrow','line','text','pixelate'].includes(String(a.type)) && typeof a.color==='string' && /^#[0-9a-f]{6}$/i.test(a.color) && finite(a.width) && a.width>=1 && a.width<=1024 && finite(a.fontSize) && a.fontSize>=1 && a.fontSize<=4096 && typeof a.text==='string' && a.text.length<=500 && Array.isArray(a.points) && a.points.length>=1 && a.points.length <= (a.type==='pencil'?2000:2) && (a.type==='pencil' || a.points.length===(a.type==='text'?1:2)) && a.points.every(p => object(p) && exact(p,['x','y']) && finite(p.x) && finite(p.y) && p.x>=0 && p.y>=0 && p.x<=width && p.y<=height));
  });
}
export const initialAnnotations = (width:number,height:number):AnnotationDocument => ({width,height,history:[{crop:{x:0,y:0,width,height},shapes:[]}],index:0});
export const sceneOf = (doc:AnnotationDocument) => doc.history[doc.index]!;
export function commitScene(doc:AnnotationDocument,scene:Scene):AnnotationDocument {
  const history=[...doc.history.slice(0,doc.index+1),scene].slice(-MAX_HISTORY);
  const next={...doc,history,index:history.length-1};
  if(!validAnnotations(next)) throw Error('The annotation limit was reached. Undo or remove some marks before continuing.');
  return next;
}
export function selection(a:Point,b:Point):Rect { const x=Math.round(Math.min(a.x,b.x)),y=Math.round(Math.min(a.y,b.y)); return {x,y,width:Math.max(1,Math.round(Math.max(a.x,b.x))-x),height:Math.max(1,Math.round(Math.max(a.y,b.y))-y)}; }
export function imagePoint(client:Point,bounds:{left:number;top:number;width:number;height:number},crop:Rect):Point {
  return {x:Math.max(crop.x,Math.min(crop.x+crop.width,crop.x+(client.x-bounds.left)*crop.width/bounds.width)),y:Math.max(crop.y,Math.min(crop.y+crop.height,crop.y+(client.y-bounds.top)*crop.height/bounds.height))};
}
export function shapeBounds(shape:Shape):Rect {
  const xs=shape.points.map(p=>p.x),ys=shape.points.map(p=>p.y);
  return {x:Math.min(...xs),y:Math.min(...ys),width:shape.type==='text'?shape.text.length*shape.fontSize:Math.max(...xs)-Math.min(...xs),height:shape.type==='text'?shape.fontSize*1.3:Math.max(...ys)-Math.min(...ys)};
}
export function moveShape(shape:Shape,delta:Point,width:number,height:number):Shape {
  const xs=shape.points.map(p=>p.x),ys=shape.points.map(p=>p.y);
  const dx=Math.max(-Math.min(...xs),Math.min(width-Math.max(...xs),delta.x));
  const dy=Math.max(-Math.min(...ys),Math.min(height-Math.max(...ys),delta.y));
  return {...shape,points:shape.points.map(p=>({x:p.x+dx,y:p.y+dy}))};
}
function lineDistance(p:Point,a:Point,b:Point) {
  const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
}
export function hitShape(shape:Shape,p:Point,tolerance:number,ctx:CanvasRenderingContext2D):boolean {
  const a=shape.points[0]!,b=shape.points.at(-1)!;
  if(['line','arrow','pencil'].includes(shape.type)) return shape.points.some((q,i)=> i?lineDistance(p,shape.points[i-1]!,q)<=tolerance:Math.hypot(p.x-q.x,p.y-q.y)<=tolerance);
  const r=shapeBounds(shape);
  if(shape.type==='text'){ctx.font=`${shape.fontSize}px sans-serif`;r.width=ctx.measureText(shape.text).width;}
  if(shape.type==='circle') {const rx=Math.max(1,Math.abs(b.x-a.x)/2),ry=Math.max(1,Math.abs(b.y-a.y)/2);return ((p.x-(a.x+b.x)/2)/ (rx+tolerance))**2+((p.y-(a.y+b.y)/2)/(ry+tolerance))**2<=1;}
  return p.x>=r.x-tolerance&&p.x<=r.x+r.width+tolerance&&p.y>=r.y-tolerance&&p.y<=r.y+r.height+tolerance;
}
// Export has only raster pixels; no DOM, SVG, layer metadata or original source is embedded.
export function renderScene(canvas:HTMLCanvasElement,source:CanvasImageSource,scene:Scene) {
  const {crop,shapes}=scene;canvas.width=crop.width;canvas.height=crop.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Could not draw this screenshot.');
  ctx.drawImage(source,crop.x,crop.y,crop.width,crop.height,0,0,crop.width,crop.height);
  ctx.save();ctx.translate(-crop.x,-crop.y);
  // Pixelation is drawn last so later vector marks cannot reveal the covered content.
  for(const s of [...shapes.filter(s=>s.type!=='pixelate'),...shapes.filter(s=>s.type==='pixelate')]) {
    const a=s.points[0]!,b=s.points.at(-1)!,r=shapeBounds(s);
    ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineWidth=s.width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
    if(s.type==='pixelate') {
      const x=Math.max(crop.x,Math.floor(r.x)),y=Math.max(crop.y,Math.floor(r.y));
      const w=Math.min(crop.x+crop.width,Math.ceil(r.x+r.width))-x,h=Math.min(crop.y+crop.height,Math.ceil(r.y+r.height))-y;
      if(w<=0||h<=0)continue;
      const tile=document.createElement('canvas'),block=Math.max(16,Math.round(s.width*8));
      tile.width=Math.max(1,Math.ceil(w/block));tile.height=Math.max(1,Math.ceil(h/block));
      const tiny=tile.getContext('2d');if(!tiny)throw Error('Could not pixelate this screenshot.');
      tiny.drawImage(canvas,x-crop.x,y-crop.y,w,h,0,0,tile.width,tile.height);
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,0,0,tile.width,tile.height,x,y,w,h);ctx.restore();
    } else if(s.type==='text'){ctx.font=`${s.fontSize}px sans-serif`;ctx.textBaseline='top';ctx.fillText(s.text,a.x,a.y);}
    else if(s.type==='rectangle')ctx.strokeRect(r.x,r.y,r.width,r.height);
    else if(s.type==='circle'){ctx.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.max(.5,r.width/2),Math.max(.5,r.height/2),0,0,Math.PI*2);ctx.stroke();}
    else {ctx.moveTo(a.x,a.y);for(const p of s.points.slice(1))ctx.lineTo(p.x,p.y);if(s.points.length===1)ctx.lineTo(a.x+.01,a.y);ctx.stroke();
      if(s.type==='arrow'){const angle=Math.atan2(b.y-a.y,b.x-a.x),length=s.width*5;ctx.beginPath();ctx.moveTo(b.x-length*Math.cos(angle-.5),b.y-length*Math.sin(angle-.5));ctx.lineTo(b.x,b.y);ctx.lineTo(b.x-length*Math.cos(angle+.5),b.y-length*Math.sin(angle+.5));ctx.stroke();}
    }
  }
  ctx.restore();
}
export async function exportAnnotations(rendered:HTMLCanvasElement):Promise<string> {
  // Snapshot the exact displayed native-resolution pixels before a subsequent gesture redraws.
  // This also avoids deferred toBlob callbacks stalling in an inactive extension tab.
  const url=rendered.toDataURL('image/png');
  if(!url.startsWith('data:image/png;base64,'))throw Error('Could not export this screenshot.');
  const png=url.slice('data:image/png;base64,'.length);
  const bytes=png.length*3/4-(png.endsWith('==')?2:png.endsWith('=')?1:0);
  if(bytes>5*1024*1024)throw Error('The annotated screenshot exceeds the 5 MiB staging limit. Your local marks are kept open.');
  return png;
}

export interface AnnotationOutputs { png:string; originalPng:string; privacyRedacted:boolean }
export async function encodePngBlob(blob:Blob):Promise<string> {
  const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';
  for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return btoa(binary);
}
export async function exportImagePair(rendered:HTMLCanvasElement,source:CanvasImageSource,sourceBlob:Blob,doc:AnnotationDocument):Promise<AnnotationOutputs> {
  // Snapshot the displayed image synchronously before another gesture can redraw it.
  const png=exportAnnotations(rendered);
  const redactions=sceneOf(doc).shapes.filter(shape=>shape.type==='pixelate');
  let originalPng:Promise<string>;
  if(redactions.length){
    const original=document.createElement('canvas');
    renderScene(original,source,{crop:{x:0,y:0,width:doc.width,height:doc.height},shapes:redactions});
    originalPng=exportAnnotations(original);
  }else originalPng=encodePngBlob(sourceBlob); // Preserve the exact captured bytes when no masking is needed.
  const values=await Promise.all([png,originalPng]);
  return {png:values[0],originalPng:values[1],privacyRedacted:redactions.length>0};
}
