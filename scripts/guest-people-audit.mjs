// Read only: real retained staging identity, only established owned test sources, no invitations.
import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const output=resolve('secrets/chirp-staging/guest-audit');await mkdir(output,{recursive:true,mode:0o700});
const context=await chromium.launchPersistentContext(resolve('secrets/chirp-staging/browser-profile'),{channel:'chromium',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--load-extension='+resolve('apps/extension/.output/chrome-mv3'),'--disable-quic','--disable-http2','--host-resolver-rules=MAP chirp-v2-staging.axel-ece.workers.dev 104.21.90.161']});
try{
 const page=await context.newPage();await page.goto('chrome-extension://gmknjfdedebmobcefndohefichghmdfj/settings.html');
 const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker');
 const result=await worker.evaluate(async()=>{
  const c=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];if(!c||c.session.workspaceId!=='d6caf3b2-2c7d-453e-a7b3-091050cda9ac')throw Error('Saved staging identity unavailable');
  const access=await fetch('https://chirp-v2-staging.axel-ece.workers.dev/v1/direct/access',{method:'POST',headers:{Authorization:'Bearer '+c.credential},redirect:'error',credentials:'omit'});if(!access.ok)throw Error('Staging access unavailable');const permit=await access.json();
  async function get(path,body){await new Promise(r=>setTimeout(r,400));const response=await fetch('https://api.notion.com/v1'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+permit.accessToken,'Notion-Version':'2026-12-01',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',credentials:'omit'});if(!response.ok)throw Error('Provider read failed: '+response.status);return response.json();}
  const members=new Set();let cursor;for(let i=0;i<20;i++){const v=await get('/users?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):''));for(const p of v.results)if(p.type==='person')members.add(p.id);if(!v.has_more)break;cursor=v.next_cursor;}
  const sources=[];for(const id of ['430d8c3b-a715-8107-8800-000b3681e3c8','431d8c3b-a715-81fe-8efc-000bcd4e435e','431d8c3b-a715-81c8-9d1a-000b9d79f14f','431d8c3b-a715-81b1-97ec-000bd8ed0713']){const rows=await get('/data_sources/'+id+'/query?filter_properties=Assignee',{page_size:100,filter:{property:'Assignee',people:{is_not_empty:true}}});const people=new Map();for(const row of rows.results)for(const p of row.properties?.Assignee?.people??[])people.set(p.id,{id:p.id,name:p.name??null,type:p.type??null,listedMember:members.has(p.id)});sources.push({id,rows:rows.results.length,hasMore:rows.has_more,people:[...people.values()]});}
  return {date:'2026-12-09',readOnly:true,loginReused:true,members:members.size,sources};
 });await writeFile(output+'/evidence.json',JSON.stringify(result,null,2),{mode:0o600});console.log(JSON.stringify({members:result.members,sources:result.sources.map(s=>({id:s.id,rows:s.rows,people:s.people.length,notInMemberList:s.people.filter(p=>!p.listedMember).length,hasMore:s.hasMore}))}));
}finally{await context.close();}
