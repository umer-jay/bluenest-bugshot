// These functions are serialized into the source document's isolated world; keep closures local.
export function prepareCapturePage(job:string,full:boolean){
 const scope=globalThis as any;scope.__chirpCapture?.restore();const host=scope.__chirpPageHost;if(!host)throw Error('The capture host was removed.');
 const original={x:scrollX,y:scrollY,url:location.href};
 type Styled=HTMLElement|SVGElement;
 const records=new Map<Styled,{style:string|null;owned:string|null;mutated:boolean;properties:Map<string,{value:string;priority:string;owned:string}>}>();
 const fixed=new Set<Styled>();let timer:ReturnType<typeof setTimeout>,restored=false;
 const metrics=()=>({url:location.href,width:innerWidth,height:innerHeight,x:scrollX,y:scrollY,totalHeight:Math.max(innerHeight,document.documentElement.scrollHeight,document.body?.scrollHeight??0),totalWidth:Math.max(innerWidth,document.documentElement.scrollWidth,document.body?.scrollWidth??0)});
 function own(element:Styled,name:string,value:string){
  let record=records.get(element);
  if(!record){const style=element.getAttribute('style');record={style,owned:style,mutated:false,properties:new Map()};records.set(element,record);}
  if(element.getAttribute('style')!==record.owned)record.mutated=true;
  let property=record.properties.get(name);
  if(property&&(element.style.getPropertyValue(name)!==property.owned||element.style.getPropertyPriority(name)!=='important')){
   property.value=element.style.getPropertyValue(name);property.priority=element.style.getPropertyPriority(name);
  }
  if(!property){property={value:element.style.getPropertyValue(name),priority:element.style.getPropertyPriority(name),owned:value};record.properties.set(name,property);}
  property.owned=value;element.style.setProperty(name,value,'important');record.owned=element.getAttribute('style');
 }
 function viewportFixed(element:Element){
  // A transformed/contained ancestor makes fixed content scroll with that ancestor.
  for(let parent=element.parentElement;parent;parent=parent.parentElement){
   const css=getComputedStyle(parent);
   if(css.transform!=='none'||css.perspective!=='none'||css.filter!=='none'||css.backdropFilter!=='none'||/layout|paint|strict|content/.test(css.contain)||/transform|perspective|filter/.test(css.willChange)||css.contentVisibility==='auto')return false;
  }
  return true;
 }
 function normalize(y:number){
  // Sticky content belongs at its document position. Fixed overlays belong in the first tile only.
  // Opacity hides the whole fixed subtree, including children with explicit visibility:visible.
  for(const element of document.querySelectorAll('*')){
   if(!(element instanceof HTMLElement||element instanceof SVGElement)||element.hasAttribute('data-chirp-host'))continue;
   const position=getComputedStyle(element).position;
   if(position==='sticky'){
    own(element,'position','relative');for(const name of ['top','right','bottom','left'])own(element,name,'auto');
   }else if(position==='fixed'&&viewportFixed(element))fixed.add(element);
  }
  for(const element of fixed)if(element.isConnected&&y>0)own(element,'opacity','0');
 }
 if(full){
  for(const element of [document.documentElement,document.body].filter(Boolean) as HTMLElement[])for(const name of ['scroll-behavior','scroll-snap-type','overflow-anchor'])own(element,name,name==='scroll-behavior'?'auto':'none');
  normalize(0);
 }
 function escape(e:KeyboardEvent){if(e.isTrusted&&e.key==='Escape'){e.preventDefault();e.stopPropagation();void scope.chrome.runtime.sendMessage({type:'INPAGE_CANCEL_CAPTURE',nonce:host.nonce});}}
 function restore(){
  if(restored)return;restored=true;clearTimeout(timer);document.removeEventListener('keydown',escape,true);host.visibility?.(true);
  for(const [element,record] of records){
   if(!record.mutated&&element.getAttribute('style')===record.owned){if(record.style===null)element.removeAttribute('style');else element.setAttribute('style',record.style);}
   else{
    // Preserve unrelated site mutations made while capture was running.
    for(const [name,p] of record.properties)if(element.style.getPropertyValue(name)===p.owned&&element.style.getPropertyPriority(name)==='important'){
     if(p.value)element.style.setProperty(name,p.value,p.priority);else element.style.removeProperty(name);
    }
    if(record.style===null&&element.style.length===0)element.removeAttribute('style');
   }
  }
  if(full&&location.href===original.url)window.scrollTo({left:original.x,top:original.y,behavior:'instant'});delete scope.__chirpCapture;
 }
 function ping(){clearTimeout(timer);timer=setTimeout(restore,5000);}
 scope.__chirpCapture={job,restore,ping,metrics,original,normalize:full?normalize:undefined};document.addEventListener('keydown',escape,true);ping();return metrics();
}
export async function controlCapturePage(job:string,command:'scroll'|'hide'|'show'|'finish',y=0){
 const scope=globalThis as any,state=scope.__chirpCapture;if(!state||state.job!==job)return {active:false};
 if(command==='finish'){state.restore();return {active:false};}state.ping();
 if(command==='scroll'){state.normalize?.(y);window.scrollTo({left:0,top:y,behavior:'instant'});}
 if(command==='hide'){state.normalize?.(scrollY);scope.__chirpPageHost?.visibility(false);}
 if(command==='show')scope.__chirpPageHost?.visibility(true);
 await new Promise<void>(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())));if(scope.__chirpCapture!==state)return {active:false};return {active:true,...state.metrics()};
}
