import { browser } from 'wxt/browser';
import { destinationFieldsSchema } from '@chirp/shared/destinations';
import { listDestinations,readDestination } from '@chirp/shared/notion-destinations';
import { peoplePage,composerFields } from '@chirp/shared/notion-composer-fields';
import { cursorSchema } from '@chirp/shared/fields';
import { directNotion } from './direct-notion';
import { api } from './auth';
import type { ProofDraft } from './proof-store';
export async function editorApi(draft:ProofDraft,path:string,credential:string,cursor?:string):Promise<Response>{
 if(draft.delivery!=='direct')return api(path,{headers:cursor?{'X-Chirp-Cursor':cursor}:{}},credential);
 if(cursor!==undefined)cursorSchema.parse(cursor);
 const notion=await metadataNotion(draft.identity);
 if(path==='/v1/destinations')return Response.json(await listDestinations(notion,cursor));
 if(path==='/v1/proof/fields')return Response.json(await composerFields(notion,draft.request.destination,cursor));
 const m=path.match(/^\/v1\/destinations\/([a-fA-F0-9-]{36})(\/fields)?$/);if(!m)throw Error('Could not load report options.');
 const info=await readDestination(notion,m[1]!);
 return Response.json(m[2]?destinationFieldsSchema.parse({...info,...(info.editable.includes('assignee')?await peoplePage(notion,cursor):{people:[],nextCursor:null})}):info);
}

export async function metadataNotion(identity:import('@chirp/shared/auth').Identity){
 const key='chirp:direct:metadata-backoff:'+identity.workspaceId;
 const prior=(await browser.storage.local.get(key))[key];
 const clock={retryAt:typeof prior==='number'&&Number.isFinite(prior)?prior:0,async save(){await browser.storage.local.set({[key]:this.retryAt});}};
 const notion=directNotion(identity,clock);
 return notion;
}
