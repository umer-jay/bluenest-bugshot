import { readFile, writeFile } from 'node:fs/promises';
import { connect, until } from './cdp.mjs';
const client = await connect(Number(process.argv[2] || 18744));
const prefix = process.argv[3] || 'fixture-durable';
try {
  for (const [name, suffix] of [['normal', ''], ['isolated', '?isolate=1']]) {
    const target = await client.send('Target.createTarget', { url: 'http://127.0.0.1:18743/' + suffix });
    const { sessionId } = await client.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
    const evaluate = async expression => {
      const r = await client.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    try {
      await until(async () => { try { return await evaluate(`document.readyState==='complete'`); } catch { return false; } }, 'fixture loaded');
      for (const file of ['fixture-baseline.js', 'capture.js', 'fixture-checks.js']) {
        await evaluate(await readFile(new URL('../' + file, import.meta.url), 'utf8'));
        if (file === 'fixture-baseline.js') await until(() => evaluate('window.__fixtureBaseline?.ready'), 'baseline');
      }
      await until(() => evaluate('window.__chirpHarness?.complete !== undefined'), 'regression result');
      const result = await evaluate('window.__chirpHarness');
      await writeFile(`spikes/capture/results/${prefix}-${name}.json`, JSON.stringify(result, null, 2) + '\n');
      console.log(JSON.stringify({ name, complete: result.complete, passed: result.passed, failed: result.failed, errors: result.results?.filter(r => !r.passed) }));
      if (!result.complete || result.failed) process.exitCode = 1;
    } finally { await client.send('Target.closeTarget', { targetId: target.targetId }); }
  }
} finally { client.close(); }
