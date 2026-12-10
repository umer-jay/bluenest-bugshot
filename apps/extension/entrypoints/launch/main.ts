import './style.css';
import {browser} from 'wxt/browser';
const result=await browser.runtime.sendMessage({type:'INPAGE_OPEN'}).catch(()=>null);
if(result?.ok)window.close();else{document.getElementById('status')!.textContent=result?.message??'Could not open Chirp. Your saved reports are kept.';const button=document.getElementById('settings')!;button.hidden=false;button.onclick=()=>void browser.runtime.openOptionsPage();}
