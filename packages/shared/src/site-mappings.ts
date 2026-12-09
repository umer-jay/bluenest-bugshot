import { z } from 'zod';
import { selectedDestinationSchema } from './destinations';
export const domainSchema=z.string().trim().min(1).max(253).transform((value,ctx)=>{
 try{if(/[\s/:?#@\\]/.test(value))throw Error();const u=new URL('https://'+value);const host=u.hostname.toLowerCase().replace(/\.$/,'');if(!host||host.includes('..')||!/^[a-z0-9.-]+$/.test(host)||host.split('.').some(s=>!s||s.startsWith('-')||s.endsWith('-')))throw Error();return host;}catch{ctx.addIssue({code:'custom',message:'Enter a domain only, such as example.com.'});return z.NEVER;}
});
export const pathPrefixSchema=z.string().trim().max(500).transform((value,ctx)=>{
 const path=value||'/';try{if(!path.startsWith('/')||path.startsWith('//')||/[?#\\\s\u0000-\u001f]/.test(path)||/%(?:2f|5c)/i.test(path))throw Error();const u=new URL(path,'https://site.test');if(u.origin!=='https://site.test')throw Error();return u.pathname.replace(/%[0-9a-f]{2}/gi,s=>s.toUpperCase()).replace(/\/+$/,'')||'/';}catch{ctx.addIssue({code:'custom',message:'Enter a path such as /shop, without a query or fragment.'});return z.NEVER;}
});
export const siteMappingSchema=z.strictObject({domain:domainSchema,pathPrefix:pathPrefixSchema,destination:selectedDestinationSchema,revision:z.number().int().positive().max(Number.MAX_SAFE_INTEGER)});
export type SiteMapping=z.infer<typeof siteMappingSchema>;
export const mappingCatalogSchema=z.strictObject({workspaceId:z.uuid(),mappings:z.array(siteMappingSchema).max(200)});
export const mappingWriteSchema=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('save'),domain:domainSchema,pathPrefix:pathPrefixSchema,destination:selectedDestinationSchema,expectedRevision:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)}),
 z.strictObject({action:z.literal('remove'),domain:domainSchema,pathPrefix:pathPrefixSchema,expectedRevision:z.number().int().positive().max(Number.MAX_SAFE_INTEGER)})
]);
export type MappingWrite=z.infer<typeof mappingWriteSchema>;
export function matchSiteMapping(url:string,mappings:SiteMapping[]):SiteMapping|null{
 try{const u=new URL(url);if(!['http:','https:'].includes(u.protocol))return null;const domain=domainSchema.parse(u.hostname),path=u.pathname.replace(/%[0-9a-f]{2}/gi,s=>s.toUpperCase()).replace(/\/+$/,'')||'/';return mappings.filter(m=>m.domain===domain&&(m.pathPrefix==='/'||path===m.pathPrefix||path.startsWith(m.pathPrefix+'/'))).sort((a,b)=>b.pathPrefix.length-a.pathPrefix.length)[0]??null;}catch{return null;}
}
