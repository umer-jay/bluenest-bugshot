import {expect,it} from 'vitest';
import {sendRequestSchema,sendResultSchema} from './send';
import {report} from './test-fixture';
it('accepts the screenshot transport without inventing a reporter',()=>{expect(sendRequestSchema.parse(report)).toEqual(report);});
it.each([{...report,reportedBy:'spoofed'},{...report,title:' '},{...report,priority:'Urgent'},{...report,destination:{...report.destination,dataSourceId:'bad'}},{...report,page:{url:'https://user:password@example.com',title:''}},{...report,screenshot:{...report.screenshot,bytes:-1}}])('rejects malformed or spoofed transport fields',input=>{expect(sendRequestSchema.safeParse(input).success).toBe(false);});
it('rejects a false success or non-Notion receipt URL',()=>{expect(sendResultSchema.safeParse({ok:true,chirpId:report.chirpId,pageUrl:'https://evil.example/'}).success).toBe(false);});
