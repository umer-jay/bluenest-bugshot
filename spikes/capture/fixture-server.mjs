// Local synthetic-data fixture. Never forwards traffic or talks to a store.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
const port = Number(process.env.CHIRP_FIXTURE_PORT || 18743);
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  if (url.pathname === '/capture.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(await readFile(new URL('./capture.js', import.meta.url), 'utf8')); return; }
  if (url.pathname === '/capture-before.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(await readFile(new URL('./capture.before-performance.js', import.meta.url), 'utf8')); return; }
  if (url.pathname === '/slow') {
    res.writeHead(422, { 'Content-Type': 'text/plain' }); res.write('safe ');
    setTimeout(() => res.end('slow body'), 1500); return;
  }
  if (url.pathname === '/large') {
    res.writeHead(422, { 'Content-Type': 'text/plain' });
    for (let i = 0; i < 32; i++) res.write('x'.repeat(2048));
    res.end(); return;
  }
  if (url.pathname === '/health') { res.end('ok'); return; }
  if (url.pathname.startsWith('/early/')) {
    res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
    res.end(`<!doctype html><script>
      window.__early={hookAtFirstScript:!!window.__chirpSpike,markerAtFirstScript:!!window.__chirpEarlyMarker,entry:window.__chirpEntryDiagnostic||null,epochPresent:!!sessionStorage.getItem('__chirpResearchEpoch'),complete:false};
      console.info('SYNTHETIC_EARLY_CONSOLE');
      const tag=location.pathname.split('/').at(-1);
      Promise.all([fetch('/fail?case=early-fetch-'+tag).then(r=>r.text()),new Promise(resolve=>{const x=new XMLHttpRequest();x.open('GET','/fail?case=early-xhr-'+tag);x.onloadend=resolve;x.send();})]).then(()=>{window.__early.complete=true;});
      </script><meta charset="utf-8"><title>Chirp earliest-request fixture</title><h1>First-script fetch, XHR and console</h1>`);
    return;
  }
  if (url.pathname.startsWith('/lifecycle/')) {
    res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'private, max-age=60' });
    res.end(`<!doctype html><meta charset="utf-8"><title>Chirp lifecycle fixture</title>
      <h1>Local lifecycle fixture</h1><a href="/lifecycle/a">Page A</a> <a href="/lifecycle/b">Page B</a>
      <script>window.__lifecycleFixture={id:crypto.randomUUID(),shown:[]};addEventListener('pageshow',e=>window.__lifecycleFixture.shown.push(e.persisted));</script>`);
    return;
  }
  if (url.pathname === '/chunked') {
    res.writeHead(422, { 'Content-Type': 'application/json' });
    res.write('{"email":');
    setTimeout(() => res.write('"synthetic@'), 20);
    setTimeout(() => res.write('example.invalid"'), 40);
    setTimeout(() => res.end('}'), 60);
    return;
  }
  if (url.pathname === '/ok' || url.pathname === '/fail') {
    let body = ''; for await (const chunk of req) body += chunk;
    res.writeHead(url.pathname === '/fail' ? 422 : 200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: url.pathname === '/ok', email: 'synthetic@example.invalid', phone: '+1-202-555-0100', address: '123 Synthetic Lane', password: 'SYNTHETIC_PASSWORD', token: 'SYNTHETIC_TOKEN', card: '4111111111111111', message: 'Contact synthetic@example.invalid or +1-202-555-0100; card 4111111111111111', echoed: body }));
    return;
  }
  if (url.searchParams.get('isolate') === '1') {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  }
  res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
  res.end('<!doctype html><meta charset="utf-8"><title>Chirp capture spike — synthetic fixture</title><h1>Chirp capture spike</h1><p>Local synthetic data only. No orders, checkout or external services.</p><input id="fixture-input" name="email"><button id="fixture-action">Synthetic action</button>');
});
server.listen(port, '127.0.0.1', () => console.log(`Chirp fixture: http://127.0.0.1:${port}`));
