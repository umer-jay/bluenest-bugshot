import {it,expect} from 'vitest';
import {domainSchema,pathPrefixSchema,matchSiteMapping,mappingWriteSchema,type SiteMapping} from './site-mappings';
const destination={dataSourceId:'11111111-1111-4111-8111-111111111111',project:'QA'};
const mapping=(domain:string,pathPrefix:string):SiteMapping=>({domain,pathPrefix,destination,revision:1});
it('canonicalizes domains and paths without accepting credentials, ports, queries or encoded separators',()=>{
 expect(domainSchema.parse('EXAMPLE.com.')).toBe('example.com');expect(domainSchema.parse('bücher.de')).toBe('xn--bcher-kva.de');
 for(const d of ['https://example.com','example.com:443','a@b.com','a/b','a..com'])expect(domainSchema.safeParse(d).success).toBe(false);
 expect(pathPrefixSchema.parse('')).toBe('/');expect(pathPrefixSchema.parse('/shop/')).toBe('/shop');
 for(const p of ['shop','//elsewhere','/a?token=x','/a#b','/a%2fb','/a\\b'])expect(pathPrefixSchema.safeParse(p).success).toBe(false);
});
it('uses longest segment prefix on exact domains, ignoring query and fragment',()=>{
 const rows=[mapping('example.com','/'),mapping('example.com','/shop'),mapping('example.com','/shop/uk')];
 expect(matchSiteMapping('https://EXAMPLE.com/shop/uk/item?q=x#p',rows)?.pathPrefix).toBe('/shop/uk');
 expect(matchSiteMapping('http://example.com/shopper',rows)?.pathPrefix).toBe('/');
 expect(matchSiteMapping('https://example.com/shop',rows)?.pathPrefix).toBe('/shop');
 expect(matchSiteMapping('https://example.com/shop%2Fuk',rows)?.pathPrefix).toBe('/');expect(matchSiteMapping('https://example.com/'+ 'x'.repeat(600),rows)?.pathPrefix).toBe('/');
 expect(matchSiteMapping('https://www.example.com/shop',rows)).toBeNull();expect(matchSiteMapping('https://example.com.evil/shop',rows)).toBeNull();expect(matchSiteMapping('file:///shop',rows)).toBeNull();
});
it('requires revision and rejects extra cross-workspace or arbitrary channel input',()=>{
 const value={action:'save',domain:'example.com',pathPrefix:'/',destination,expectedRevision:0};
 expect(mappingWriteSchema.safeParse(value).success).toBe(true);expect(mappingWriteSchema.safeParse({...value,workspaceId:crypto.randomUUID()}).success).toBe(false);expect(mappingWriteSchema.safeParse({...value,expectedRevision:-1}).success).toBe(false);
});
