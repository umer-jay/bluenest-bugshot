// Synthetic failed/successful paths, separated so a cheap majority cannot hide body cost.
// Run on a fresh isolated fixture. No raw events or bodies are exported.
(async () => {
  const nativeFetch = window.fetch;
  const visibilityAtStart = document.visibilityState;
  const sources = { before: await (await nativeFetch('/capture-before.js')).text(), after: await (await nativeFetch('/capture.js')).text() };
  const payload = JSON.stringify({ email: 'synthetic@example.invalid', token: 'SYNTHETIC_TOKEN', message: 'Contact synthetic@example.invalid', items: Array.from({ length: 20 }, (_, i) => ({ id: i, label: 'safe fixture item' })) });
  const runs = [];
  const distribution = samples => {
    const sorted = [...samples].sort((a, b) => a - b);
    return { calls: sorted.length, medianMs: +sorted[Math.floor(sorted.length / 2)].toFixed(3), p95Ms: +sorted[Math.ceil(sorted.length * .95) - 1].toFixed(3), maxMs: +sorted.at(-1).toFixed(3) };
  };
  for (const [round, variant] of ['before', 'after', 'after', 'before'].entries()) {
  for (const kind of ['success-string', 'failure-string', 'failure-request', 'failure-get']) {
    sessionStorage.removeItem('__chirpSpikePagesV2');
    (0, eval)(sources[variant]);
    if (kind === 'failure-get') for (let i = 0; i < 100; i++) document.getElementById('fixture-action').click();
    const wallMs = [];
    for (let i = 0; i < 200; i++) {
      const path = `/${kind.startsWith('success') ? 'ok' : 'fail'}?case=cost-${i}`;
      const init = { method: 'POST', body: payload };
      const start = performance.now();
      const response = kind === 'failure-request' ? await fetch(new Request(location.origin + path, init)) : await fetch(path, kind === 'failure-get' ? undefined : init);
      await response.arrayBuffer();
      await window.__chirpSpike.flush();
      wallMs.push(performance.now() - start);
    }
    const report = window.__chirpSpike.report();
    const run = { round, variant, kind, visibilityAtEnd: document.visibilityState, overhead: report.pages.at(-1).overhead.fetch, wall: distribution(wallMs), captureFailures: report.pages.at(-1).captureFailures, pending: report.summary.pendingTimingSamples, readers: report.summary.activeReaders };
    if (kind === 'failure-get') {
      const reportMs = [], storageMs = [];
      for (let i = 0; i < 50; i++) { const start = performance.now(); window.__chirpSpike.report(); reportMs.push(performance.now() - start); }
      for (let i = 0; i < 20; i++) { const start = performance.now(); window.dispatchEvent(new PageTransitionEvent('pagehide')); storageMs.push(performance.now() - start); }
      const stored = sessionStorage.getItem('__chirpSpikePagesV2');
      const fullReportMs = [];
      for (let i = 0; i < 50; i++) { const start = performance.now(); window.__chirpSpike.report(); fullReportMs.push(performance.now() - start); }
      run.exportCost = { current300Events: distribution(reportMs), storageGrowingTo20Pages: distribution(storageMs), reportWithHistory: distribution(fullReportMs), storedBytes: new TextEncoder().encode(stored).length, storedCodeUnits: stored.length, storedPages: JSON.parse(stored).length };
    }
    runs.push(run);
    window.__chirpSpike.stop();
  }
  }
  window.__chirpCostBenchmark = { complete: true, crossOriginIsolated, visibilityAtStart, order: ['before', 'after', 'after', 'before'], payloadBytes: new TextEncoder().encode(payload).length, runs, limitations: ['Synthetic loopback workload; 200 sequential calls per class per round, including initial warmup. ABBA order limits but does not eliminate JIT and scheduling effects.', 'Instrumented capture CPU is a synchronous elapsed-time proxy; browser preemption can inflate it. Native I/O waits and timer/sampling bookkeeping are excluded; wall time includes flush and I/O.', 'Storage test dispatches synthetic pagehide events; it measures serialization/storage, not navigation wiring.', 'Not a client responsiveness or extension lifecycle test.'] };
})().catch(error => { window.__chirpCostBenchmark = { complete: false, error: String(error) }; });
