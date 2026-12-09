// These functions are serialized into the source document's isolated world; keep closures local.
export function prepareCapturePage(job:string,full:boolean){
 const scope=globalThis as any;scope.__chirpCapture?.restore();const host=scope.__chirpPageHost;if(!host)throw Error('The capture host was removed.');
 const original={x:scrollX,y:scrollY,url:location.href},attributes=[document.documentElement,document.body].filter(Boolean).map(element=>({element:element!,style:element!.getAttribute('style')})),changes:{element:HTMLElement;name:string;value:string;priority:string;owned:string}[]=[];let timer:ReturnType<typeof setTimeout>,restored=false;
 const metrics=()=>({url:location.href,width:innerWidth,height:innerHeight,x:scrollX,y:scrollY,totalHeight:Math.max(innerHeight,document.documentElement.scrollHeight,document.body?.scrollHeight??0),totalWidth:Math.max(innerWidth,document.documentElement.scrollWidth,document.body?.scrollWidth??0)});
 if(full)for(const element of [document.documentElement,document.body].filter(Boolean) as HTMLElement[])for(const [name,owned] of [['scroll-behavior','auto'],['scroll-snap-type','none'],['overflow-anchor','none']]){changes.push({element,name:name!,value:element.style.getPropertyValue(name!),priority:element.style.getPropertyPriority(name!),owned:owned!});element.style.setProperty(name!,owned!,'important');}
 function escape(e:KeyboardEvent){if(e.isTrusted&&e.key==='Escape'){e.preventDefault();e.stopPropagation();void scope.chrome.runtime.sendMessage({type:'INPAGE_CANCEL_CAPTURE',nonce:host.nonce});}}
 function restore(){if(restored)return;restored=true;clearTimeout(timer);document.removeEventListener('keydown',escape,true);host.visibility?.(true);for(const c of changes)if(c.element.style.getPropertyValue(c.name)===c.owned&&c.element.style.getPropertyPriority(c.name)==='important'){if(c.value)c.element.style.setProperty(c.name,c.value,c.priority);else c.element.style.removeProperty(c.name);}for(const a of attributes)if(a.style===null&&a.element.style.length===0){/* Flush Chrome's lazy CSSOM attribute serialization before removing it. */a.element.getAttribute('style');a.element.removeAttribute('style');}if(full&&location.href===original.url)window.scrollTo({left:original.x,top:original.y,behavior:'instant'});delete scope.__chirpCapture;}
 function ping(){clearTimeout(timer);timer=setTimeout(restore,5000);}
 scope.__chirpCapture={job,restore,ping,metrics,original};document.addEventListener('keydown',escape,true);ping();return metrics();
}
export async function controlCapturePage(job:string,command:'scroll'|'hide'|'show'|'finish',y=0){
 const scope=globalThis as any,state=scope.__chirpCapture;if(!state||state.job!==job)return {active:false};
 if(command==='finish'){state.restore();return {active:false};}state.ping();
 if(command==='scroll')window.scrollTo({left:0,top:y,behavior:'instant'});
 if(command==='hide')scope.__chirpPageHost?.visibility(false);
 if(command==='show')scope.__chirpPageHost?.visibility(true);
 await new Promise<void>(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())));if(scope.__chirpCapture!==state)return {active:false};return {active:true,...state.metrics()};
}
