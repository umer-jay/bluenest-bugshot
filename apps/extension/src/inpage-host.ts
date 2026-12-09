// Serialized by scripting.executeScript. Keep this function self-contained in the isolated world.
export function mountInPageHost(frameUrl:string,nonce:string){
 const scope=globalThis as any,api=scope.chrome;
 scope.__chirpPageHost?.close();
 const host=document.createElement('div');host.setAttribute('data-chirp-host','');
 host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;display:block!important;visibility:visible!important;opacity:1!important;';
 // Percent sizing uses the page's fixed containing block, which scrollbar-gutter can shrink.
 // Viewport units keep pointer coordinates aligned with captureVisibleTab pixels.
 const shadow=host.attachShadow({mode:'closed'}),frame=document.createElement('iframe');frame.src=frameUrl;frame.title='Chirp bug report';frame.referrerPolicy='no-referrer';frame.style.cssText='all:initial;position:fixed;inset:0;width:100vw;height:100vh;border:0;display:block;background:transparent;color-scheme:light;';shadow.append(frame);
 let closed=false;
 function close(){if(closed)return;closed=true;api.runtime.onMessage.removeListener(message);scope.__chirpCapture?.restore();host.remove();delete scope.__chirpPageHost;}
 function message(value:any,sender:any){if(sender.id===api.runtime.id&&value?.type==='CHIRP_HOST_CLOSE'&&value.nonce===nonce)close();}
 api.runtime.onMessage.addListener(message);scope.__chirpPageHost={close,nonce,visibility(visible:boolean){host.style.setProperty('visibility',visible?'visible':'hidden','important');frame.style.setProperty('visibility',visible?'visible':'hidden','important');if(visible)frame.focus();},focus(){if(!host.isConnected){close();return false;}frame.focus();return true;}};document.documentElement.append(host);frame.addEventListener('load',()=>frame.focus(),{once:true});
 return {mounted:true};
}
export function sourcePageProbe(){return {url:location.href,width:innerWidth,height:innerHeight};}

export function focusInPageHost(nonce:string){const value=(globalThis as any).__chirpPageHost;return value?.nonce===nonce&&value.focus();}
