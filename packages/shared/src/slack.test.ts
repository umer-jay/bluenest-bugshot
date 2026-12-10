import { expect,it } from 'vitest';
import { slackMappingSchema,slackMappingWriteSchema,slackMappingCatalogSchema } from './slack';
import { mappingCatalogSchema,mappingWriteSchema } from './site-mappings';
const slack={teamId:'T123',channel:{id:'C123',name:'qa'}};
const destination={dataSourceId:'11111111-1111-4111-8111-111111111111',project:'QA'};
it('defaults a selected channel on, retains explicit off and refuses unsupported metadata',()=>{
 expect(slackMappingSchema.parse(slack).enabled).toBe(true);expect(slackMappingSchema.parse({...slack,enabled:false}).enabled).toBe(false);
 for(const value of [{...slack,channel:{id:'G123',name:'private'}},{...slack,token:'secret'},{...slack,enabled:'false'},{...slack,teamId:'other'},{...slack,channel:{...slack.channel,topic:'extra'}}])expect(slackMappingSchema.safeParse(value).success).toBe(false);
});
it('requires an existing mapping revision and canonical key, permitting explicit removal only',()=>{
 const value={domain:'EXAMPLE.COM',pathPrefix:'/shop/',expectedRevision:1,slack};
 expect(slackMappingWriteSchema.parse(value)).toMatchObject({domain:'example.com',pathPrefix:'/shop',slack:{enabled:true}});
 expect(slackMappingWriteSchema.safeParse({...value,slack:null}).success).toBe(true);
 for(const v of [{...value,expectedRevision:0},{...value,workspaceId:crypto.randomUUID()},{...value,slack:undefined}])expect(slackMappingWriteSchema.safeParse(v).success).toBe(false);
});
it('keeps the legacy strict mapping contracts unchanged and uses a separate versioned catalog',()=>{
 const row={domain:'example.com',pathPrefix:'/',destination,revision:1};const old={workspaceId:crypto.randomUUID(),mappings:[row]};
 expect(mappingCatalogSchema.parse(old)).toEqual(old);
 const next={...old,version:2,mappings:[{...row,slack:{...slack,enabled:true}}]};expect(slackMappingCatalogSchema.parse(next)).toEqual(next);
 expect(mappingCatalogSchema.safeParse(next).success).toBe(false);expect(mappingWriteSchema.safeParse({action:'save',...row,expectedRevision:1,slack}).success).toBe(false);
});
