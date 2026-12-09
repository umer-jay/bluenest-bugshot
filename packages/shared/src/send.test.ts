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

it('accepts real date-only deadlines and UUID assignees while leaving legacy envelopes unchanged',()=>{
 expect(sendRequestSchema.parse(report)).toEqual(report);
 expect(sendRequestSchema.parse({...report,deadline:'2028-02-29',assigneeId:'44444444-4444-4444-8444-444444444444'})).toMatchObject({deadline:'2028-02-29'});
 for(const deadline of ['2026-02-30','2025-02-29','2026-13-01','2026-12-09T00:00:00Z',''])expect(sendRequestSchema.safeParse({...report,deadline}).success).toBe(false);
 expect(sendRequestSchema.safeParse({...report,assigneeId:'foreign-user'}).success).toBe(false);
});

it('rejects attachment role collisions, duplicate IDs and unsafe file metadata without changing legacy requests',()=>{
 const file={assetId:'77777777-7777-4777-8777-777777777777',name:'note.txt',contentType:'text/plain',bytes:4,digest:'a'.repeat(43)};
 expect(sendRequestSchema.parse({...report,attachments:[file]})).toMatchObject({attachments:[file]});
 for(const attachments of [[{...file,assetId:report.screenshot.assetId}],[file,file],[{...file,name:'../secret'}],[{...file,contentType:'text/plain\r\nspoof'}]])expect(sendRequestSchema.safeParse({...report,attachments}).success).toBe(false);
 expect(JSON.stringify(sendRequestSchema.parse(report))).toBe(JSON.stringify(report));
});
