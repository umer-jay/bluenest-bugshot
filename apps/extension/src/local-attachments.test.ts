import 'fake-indexeddb/auto';
import { beforeEach,it,expect } from 'vitest';
import { openProofDatabase,stageAttachment,readAttachment } from './local-attachments';
import { attachmentManifest,ATTACHMENT_MAX_BYTES } from '@chirp/shared/attachments';
import { sha256 } from '@chirp/shared/auth';
beforeEach(async()=>{await new Promise<void>((ok,bad)=>{const r=indexedDB.deleteDatabase('chirp-proof');r.onsuccess=()=>ok();r.onerror=()=>bad(r.error);});});
it('upgrades the existing local database without deleting old draft records',async()=>{
 const old=await new Promise<IDBDatabase>((ok,bad)=>{const r=indexedDB.open('chirp-proof',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts',{keyPath:'tabId'});r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);});
 await new Promise<void>(ok=>{const tx=old.transaction('drafts','readwrite');tx.objectStore('drafts').put({tabId:9,marker:'preserved legacy record'});tx.oncomplete=()=>ok();});old.close();
 const next=await openProofDatabase();expect(next.version).toBe(3);expect(next.objectStoreNames.contains('direct')).toBe(true);expect(next.objectStoreNames.contains('attachments')).toBe(true);const legacy=await new Promise<unknown>(ok=>{const r=next.transaction('drafts').objectStore('drafts').get(9);r.onsuccess=()=>ok(r.result);});expect(legacy).toEqual({tabId:9,marker:'preserved legacy record'});next.close();
});
it('keeps exact file bytes, fallback MIME and immutable filename/part manifest on reopen',async()=>{
 const id=crypto.randomUUID(),file=new File(['Owned résumé evidence'],'résumé.txt');const descriptor=await stageAttachment(9,'c'.repeat(32),id,file),restored=await readAttachment(id);
 expect(restored.descriptor).toEqual(descriptor);expect(restored.blob.type).toBe('text/plain');expect(await restored.blob.text()).toBe('Owned résumé evidence');expect(descriptor.digest).toBe(await sha256(attachmentManifest(descriptor)));expect(descriptor.parts).toEqual([await sha256(new Uint8Array(await file.arrayBuffer()))]);
});
it('rejects unsafe filenames and over-limit files before buffering or replacing existing storage',async()=>{
 await expect(stageAttachment(9,'c'.repeat(32),crypto.randomUUID(),new File(['x'],'../bad.txt'))).rejects.toThrow();
 const large=new File(['x'],'large.bin');Object.defineProperty(large,'size',{value:ATTACHMENT_MAX_BYTES+1});await expect(stageAttachment(9,'c'.repeat(32),crypto.randomUUID(),large)).rejects.toThrow();
});
