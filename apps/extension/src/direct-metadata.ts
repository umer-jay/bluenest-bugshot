import { AuthFailure,NotionFailure,type NotionClient } from '@chirp/shared/notion';
import { workspacePerson } from '@chirp/shared/database-people';
import { browser } from 'wxt/browser';
import { destinationFieldsSchema } from '@chirp/shared/destinations';
import { listDestinations,readDestination } from '@chirp/shared/notion-destinations';
import { peoplePage,composerFields } from '@chirp/shared/notion-composer-fields';
import { cursorSchema } from '@chirp/shared/fields';
import { directNotion } from './direct-notion';
import { api } from './auth';
import type { ProofDraft } from './proof-store';
async function includeSaved(notion:NotionClient,people:{id:string;name:string}[],id:string|undefined){if(!id||people.some(p=>p.id===id))return;try{people.push(await workspacePerson(notion,id));}catch(error){if(error instanceof NotionFailure&&error.status===404||error instanceof AuthFailure&&error.status===422)return;throw error;}}
export async function editorApi(draft:ProofDraft,path:string,credential:string,cursor?:string):Promise<Response>{
 if(draft.delivery!=='direct')return api(path,{headers:cursor?{'X-Chirp-Cursor':cursor}:{}},credential);
 if(cursor!==undefined)cursorSchema.parse(cursor);
 const notion=await metadataNotion(draft.identity);
 if(path==='/v1/destinations')return Response.json(await listDestinations(notion,cursor));
 if(path==='/v1/proof/fields'){const options=await composerFields(notion,draft.request.destination,cursor);const saved=draft.editor?.fields.assigneeId??draft.request.assigneeId;if(cursor===undefined)await includeSaved(notion,options.people,saved);return Response.json(options);}
 const m=path.match(/^\/v1\/destinations\/([a-fA-F0-9-]{36})(\/fields)?$/);if(!m)throw Error('Could not load report options.');
 const info=await readDestination(notion,m[1]!);
 if(!m[2])return Response.json(info);
 const options=info.editable.includes('assignee')?await peoplePage(notion,cursor):{people:[],nextCursor:null};
 const saved=draft.editor?.fields.assigneeId??draft.request.assigneeId;
 if(cursor===undefined&&info.editable.includes('assignee'))await includeSaved(notion,options.people,saved);
 return Response.json(destinationFieldsSchema.parse({...info,...options}));
}

export async function metadataNotion(identity:import('@chirp/shared/auth').Identity){
 const key='chirp:direct:metadata-backoff:'+identity.workspaceId;
 const prior=(await browser.storage.local.get(key))[key];
 const clock={retryAt:typeof prior==='number'&&Number.isFinite(prior)?prior:0,async save(){await browser.storage.local.set({[key]:this.retryAt});}};
 const notion=directNotion(identity,clock);
 return notion;
}
