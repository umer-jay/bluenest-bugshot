// Independent connected-Notion receipt/download check. Input URLs remain in ignored files.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const output=resolve('secrets/chirp-staging/direct-editor'),local=resolve('secrets/chirp-staging/live-editor');
const status=JSON.parse(await readFile(join(local,'status.json'),'utf8')),draft=status.draft;
const query=JSON.parse(await readFile(join(output,'query-0.json'),'utf8')),old=JSON.parse(await readFile(join(output,'query-1.json'),'utf8'));
if(query.has_more||query.results.length!==1||old.results.length!==0)throw Error('Card count mismatch');
const row=query.results[0],request=draft.request;
for(const [key,value] of Object.entries({Name:request.title,Project:request.destination.project,Priority:request.priority,'date:Deadline:start':request.deadline,'Chirp ID':request.chirpId,Status:'Triage'}))if(row[key]!==value)throw Error('Card property mismatch: '+key);
for(const [key,id] of [['Reported by',status.session.notionUserId],['Assignee',request.assigneeId]])if(JSON.parse(row[key]).join(',')!=='user://'+id)throw Error('Person mismatch');
await build({entryPoints:['packages/shared/src/notion-report.ts'],bundle:true,format:'esm',platform:'node',outfile:join(output,'contract.mjs')});
const {contextFile}=await import(pathToFileURL(join(output,'contract.mjs')).href);
const expectedContext=Buffer.from(JSON.stringify(contextFile(request,status.session)));
const filenames={'annotated.png':'captured.png','screenshot.png':'original-output.png','reference.png':'reference.png','notes.txt':'notes.txt','large-fixture.pdf':'large-fixture.pdf'};
const result={queryMatches:true,selectedCount:1,oldDefaultCount:0,files:[],fields:row};
const downloads=JSON.parse(await readFile(join(output,'downloads.json'),'utf8'));
if(downloads.unresolved.length||downloads.files.length!==6)throw Error('Native Notion files missing');
result.files=await Promise.all(downloads.files.map(async(file)=>{
 const name=new URL(file.reference).searchParams.get('name'),u=new URL(file.url);
 if(u.protocol!=='https:'||!u.hostname.endsWith('.amazonaws.com'))throw Error('Unexpected download host');
 const expected=name==='chirp-context.json'?expectedContext:await readFile(join(local,filenames[name]??'missing-file'));
 async function readBody(response,limit){const chunks=[];let total=0;for await(const chunk of response.body){total+=chunk.length;if(total>limit)throw Error('Downloaded file exceeds expected size: '+name);chunks.push(Buffer.from(chunk));}if(total!==limit)throw Error('Incomplete native download: '+name);return Buffer.concat(chunks);}
 let bytes;
 if(expected.length>20*1024*1024){
  // S3 supports signed range reads. Reassemble every nonoverlapping byte, then compare the entire
  // file; this avoids one throttled long connection without weakening the binary check.
  const size=2*1024*1024,ranges=Array.from({length:Math.ceil(expected.length/size)},(_,i)=>[i*size,Math.min(expected.length-1,(i+1)*size-1)]);
  const chunks=await Promise.all(ranges.map(async([start,end])=>{const response=await fetch(u,{headers:{Range:'bytes='+start+'-'+end},redirect:'error',signal:AbortSignal.timeout(90000)});if(response.status!==206||response.headers.get('Content-Range')!=='bytes '+start+'-'+end+'/'+expected.length)throw Error('Native range mismatch');return readBody(response,end-start+1);}));bytes=Buffer.concat(chunks);
 }else{const response=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('Native file download failed: '+name);bytes=await readBody(response,expected.length);}

 if(!bytes.equals(expected))throw Error('Downloaded bytes differ: '+name);
 const verified={name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),exactMatch:true};
 await writeFile(join(output,'verified-'+name+'.json'),JSON.stringify(verified));console.log(JSON.stringify({downloadVerified:name,bytes:bytes.length}));return verified;
}));
if(new Set(result.files.map(f=>f.name)).size!==6)throw Error('Duplicate/missing file roles');
await writeFile(join(output,'verified-downloads.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({selectedCount:1,oldDefaultCount:0,downloads:result.files}));
