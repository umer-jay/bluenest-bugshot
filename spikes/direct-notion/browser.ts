import { DirectProofSender, type Record, type InputFile, type Permit } from './sender';
declare const chrome: {
  storage:{local:{get(key:string):Promise<{[key:string]:any}>};session:{setAccessLevel(value:{accessLevel:string}):Promise<void>}};
};
const DB='chirp-direct-proof';
async function database(){return new Promise<IDBDatabase>((ok,bad)=>{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore('reports',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>bad(Error('Could not open saved direct proof.'));});}
const store={
  async get(id:string){const db=await database();try{return await new Promise<Record|undefined>((ok,bad)=>{const q=db.transaction('reports').objectStore('reports').get(id);q.onsuccess=()=>ok(q.result as Record|undefined);q.onerror=()=>bad(Error('Could not read saved direct proof.'));});}finally{db.close();}},
  async put(value:Record){const db=await database();try{await new Promise<void>((ok,bad)=>{const tx=db.transaction('reports','readwrite');tx.objectStore('reports').put(value);tx.oncomplete=()=>ok();tx.onabort=tx.onerror=()=>bad(Error('Could not save direct proof.'));});}finally{db.close();}}
};
const sender=new DirectProofSender({store,fetch:fetch.bind(globalThis),sleep:ms=>new Promise(r=>setTimeout(r,ms)),now:()=>Date.now(),async permit(){
  const connection=(await chrome.storage.local.get('chirp:connection'))['chirp:connection'];
  if(!connection)throw Error('The saved staging login is unavailable.');
  const response=await fetch('https://chirp-v2-staging.axel-ece.workers.dev/v1/direct-proof/access',{method:'POST',headers:{Authorization:'Bearer '+connection.credential},credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30_000)});
  if(!response.ok)throw Error('Direct proof authorization is unavailable. Saved files are kept.');
  const value=await response.json() as Permit;
  if(value.workspaceId!==connection.session.workspaceId||value.notionUserId!==connection.session.notionUserId)throw Error('Reconnect with the saved person and workspace.');
  return value;
}});
// Only the isolated test driver in this trusted background realm calls this API. No runtime
// message listener, content-script bridge, UI token return or persistent access-token cache.
(globalThis as any).__chirpDirectProof={
  async prepare(id:string,files:InputFile[]){return navigator.locks.request('chirp-direct-proof',()=>sender.prepare(id,files));},
  async send(id:string){return navigator.locks.request('chirp-direct-proof',()=>sender.send(id));},
  async status(id:string){const row=await store.get(id);if(!row)return null;return {id:row.id,state:row.pageState,pageId:row.pageId,pageUrl:row.pageUrl,files:row.files.map(f=>({name:f.name,type:f.contentType,bytes:f.blob.size,digest:f.digest,uploadId:f.uploadId,parts:f.parts,complete:f.complete,inflight:f.inflight??null})),retryAt:row.retryAt};}
};
