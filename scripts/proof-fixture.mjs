import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../tests/fixtures/fixture.html',import.meta.url));
const server=createServer((request,response)=>{
  const url=new URL(request.url,'http://127.0.0.1:4173');
  if(request.method!=='GET'||url.pathname!=='/fixture.html'){response.writeHead(404);response.end();return;}
  response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"});response.end(html);
});
server.listen(4173,'127.0.0.1',()=>console.log('Owned fixture: http://127.0.0.1:4173/fixture.html'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
