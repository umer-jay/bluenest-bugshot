// Alternate native and captured requests against the same local response; do not infer a client gate.
(async () => {
  const nativeFetch = window.__chirpNativeAliases.fetch;
  const capturedFetch = window.fetch;
  const nativeMs = [], capturedMs = [], deltas = [];
  for (let i = 0; i < 100; i++) {
    const sample = {};
    for (const mode of i % 2 ? ['captured', 'native'] : ['native', 'captured']) {
      const start = performance.now();
      const response = await (mode === 'native' ? nativeFetch : capturedFetch).call(window, `/ok?case=paired-${mode}-${i}`);
      await response.arrayBuffer();
      sample[mode] = performance.now() - start;
    }
    nativeMs.push(sample.native); capturedMs.push(sample.captured); deltas.push(sample.captured - sample.native);
  }
  await window.__chirpSpike.flush();
  const stats = values => {
    const sorted = [...values].sort((a, b) => a - b);
    return { samples: sorted.length, medianMs: +sorted[Math.floor(sorted.length / 2)].toFixed(3), p95Ms: +sorted[Math.ceil(sorted.length * .95) - 1].toFixed(3) };
  };
  const differences = [];
  let previous = performance.now();
  for (let i = 0; i < 10000; i++) { const current = performance.now(); if (current > previous) differences.push(current - previous); previous = current; }
  window.__chirpPairedBenchmark = { complete: true, native: stats(nativeMs), captured: stats(capturedMs), pairedDifferences: stats(deltas), smallestObservedClockStepMs: differences.length ? +Math.min(...differences).toFixed(6) : null, capture: window.__chirpSpike.report().summary, limitations: ['Local success responses only; loopback latency and scheduling noise are included.', 'No real-store responsiveness, report/storage, early-navigation or whole-client performance gate is established.'] };
})().catch(error => { window.__chirpPairedBenchmark = { complete: false, error: String(error) }; });
