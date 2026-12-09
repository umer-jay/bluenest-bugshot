import { mappingCatalogSchema,mappingWriteSchema,matchSiteMapping,type MappingWrite } from '@chirp/shared/site-mappings';
import type { Identity } from '@chirp/shared/auth';
import { samePerson } from '@chirp/shared/auth';
import { api,getConnection } from './auth';
import { metadataNotion } from './direct-metadata';
import { inspectSetupSource } from '@chirp/shared/setup';
async function connectionFor(identity:Identity){const c=await getConnection();if(!c||!samePerson(c.session,identity))throw Error('Reconnect with the same person and workspace. Your saved reports are kept.');return c;}
export async function sharedMappings(identity:Identity,write?:MappingWrite){
 const c=await connectionFor(identity);
 if(write){mappingWriteSchema.parse(write);if(write.action==='save'){const review=await inspectSetupSource(await metadataNotion(identity),write.destination.dataSourceId);if(!review.compatible||!review.projects.includes(write.destination.project))throw Error('Fix the database issues and choose an available project before saving a site mapping.');}}
 await connectionFor(identity);
 const response=await api('/v1/site-mappings',write?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(write)}:{},c.credential);
 if(!response.ok)throw Error(response.status===409?'This mapping changed or the site limit was reached. Reload site mappings before trying again.':response.status===401?'Reconnect to Notion. Your saved reports are kept.':'Could not load or save shared site mappings. Retry before capturing. Your saved reports are kept.');
 const catalog=mappingCatalogSchema.parse(await response.json());if(catalog.workspaceId!==identity.workspaceId)throw Error('Could not confirm the mapping workspace.');await connectionFor(identity);return catalog;
}
export async function mappedDestination(identity:Identity,url:string){
 const catalog=await sharedMappings(identity),match=matchSiteMapping(url,catalog.mappings);if(!match)return null;
 const review=await inspectSetupSource(await metadataNotion(identity),match.destination.dataSourceId);
 if(!review.compatible||!review.projects.includes(match.destination.project))throw Error('This site’s mapped database is unavailable or needs attention. Check Settings before capturing.');
 await connectionFor(identity);return match.destination;
}
