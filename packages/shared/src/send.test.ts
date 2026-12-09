import {expect,it} from 'vitest';
import {sendRequestSchema,sendResultSchema} from './send';
import {report} from './test-fixture';
it('accepts the screenshot transport without inventing a reporter',()=>{expect(sendRequestSchema.parse(report)).toEqual(report);});
it.each([{...report,reportedBy:'spoofed'},{...report,title:' '},{...report,priority:'Urgent'},{...report,destination:{...report.destination,dataSourceId:'bad'}},{...report,page:{url:'https://user:password@example.com',title:''}},{...report,screenshot:{...report.screenshot,bytes:-1}}])('rejects malformed or spoofed transport fields',input=>{expect(sendRequestSchema.safeParse(input).success).toBe(false);});
it('rejects a false success or non-Notion receipt URL',()=>{expect(sendResultSchema.safeParse({ok:true,chirpId:report.chirpId,pageUrl:'https://evil.example/'}).success).toBe(false);});

it('requires distinct bounded image references and explicit privacy metadata for v2 while retaining v1',()=>{
 const pair={...report,transportVersion:2,originalScreenshot:{...report.screenshot,assetId:'33333333-3333-4333-8333-333333333333',privacyRedacted:false}};
 expect(sendRequestSchema.parse(pair)).toEqual(pair);
 for(const invalid of [{...pair,originalScreenshot:undefined},{...pair,transportVersion:3},{...pair,originalScreenshot:{...pair.originalScreenshot,assetId:report.screenshot.assetId}},{...pair,originalScreenshot:{...pair.originalScreenshot,privacyRedacted:undefined}},{...pair,originalScreenshot:{...pair.originalScreenshot,bytes:0}}])expect(sendRequestSchema.safeParse(invalid).success).toBe(false);
 expect(sendRequestSchema.safeParse({...report,originalScreenshot:pair.originalScreenshot}).success).toBe(false);
});
