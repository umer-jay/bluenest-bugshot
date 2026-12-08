// Read-only public-theme probe. Set __chirpCandidateSource from local capture.js first.
// Uses native theme controls; scripted clicks/two frames are NOT trusted-input INP.
(async () => {
  window.__chirpStorefrontBenchmark = { complete: false, running: true };
  const source = window.__chirpCandidateSource; delete window.__chirpCandidateSource;
  const nativeFetch = window.fetch;
  const root = window.Shopify.routes.root;
  const initialCart = await (await nativeFetch(root + 'cart.js')).json();
  const signature = cart => JSON.stringify(cart.items.map(i => [i.key, i.quantity]).sort());
  const cartBefore = signature(initialCart);
  const allbirds = window.Shopify.shop === 'weareallbirds.myshopify.com';
  const selectors = allbirds ? ['button[aria-label="Select size 9"]', 'button[aria-label="Select size 10"]'] : ['input[name="Color"][value="Clay"]', 'input[name="Color"][value="Denim"]'];
  const controls = selectors.map(s => document.querySelector(s));
  if (controls.some(c => !c || c.disabled)) throw new Error('Expected native variant controls unavailable');
  const distribution = samples => {
    const sorted = [...samples].sort((a, b) => a - b);
    return { samples: sorted.length, medianMs: +sorted[Math.floor(sorted.length / 2)].toFixed(3), p95Ms: +sorted[Math.ceil(sorted.length * .95) - 1].toFixed(3), maxMs: +sorted.at(-1).toFixed(3) };
  };
  const phases = [];
  for (const mode of ['baseline', 'captured', 'captured', 'baseline']) {
    sessionStorage.removeItem('__chirpSpikePagesV2');
    if (mode === 'captured') (0, eval)(source);
    const handlerMs = [], twoFramesMs = [], cartReadMs = [], longTasks = [];
    const observer = new PerformanceObserver(list => { for (const e of list.getEntries()) longTasks.push(e.duration); });
    observer.observe({ type: 'longtask' });
    let cartReadsOK = true;
    for (let i = 0; i < 10; i++) {
      const start = performance.now();
      controls[i % 2].click();
      handlerMs.push(performance.now() - start);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      twoFramesMs.push(performance.now() - start);
      if (i % 2 === 0) {
        const start = performance.now();
        const response = await fetch(root + 'cart.js');
        await response.json();
        cartReadsOK &&= response.ok;
        cartReadMs.push(performance.now() - start);
      }
    }
    observer.disconnect();
    if (window.__chirpSpike) await window.__chirpSpike.flush();
    const current = window.__chirpSpike?.report().pages.at(-1);
    phases.push({ mode, nativeControlDispatch: distribution(handlerMs), throughTwoFrames: distribution(twoFramesMs), cartReads: distribution(cartReadMs), cartReadsOK, longTasks: { count: longTasks.length, totalMs: +longTasks.reduce((a, b) => a + b, 0).toFixed(1) }, capture: current ? { counts: current.counts, overhead: current.overhead, captureFailures: current.captureFailures, readerLimitOmissions: current.readerLimitOmissions, ...(window.__chirpProfile ? { diagnosticStages: window.__chirpProfile.snapshot() } : {}) } : null });
    window.__chirpSpike?.stop();
    delete window.__chirpProfile;
  }
  const cartAfter = await (await nativeFetch(root + 'cart.js')).json();
  const resources = performance.getEntriesByType('resource');
  window.__chirpStorefrontBenchmark = { complete: true, page: location.origin + location.pathname, theme: window.Shopify.theme.name, resourceCounts: { total: resources.length, scripts: resources.filter(r => r.initiatorType === 'script').length }, cartUnchanged: signature(cartAfter) === cartBefore, phases, limitations: ['Public reference stores, not the actual heavy client theme.', 'Post-load manual MAIN-world injection, no extension or early-navigation validation.', 'Ten scripted native-control clicks and five read-only cart requests per phase; no purchase or cart mutation.', 'Two animation frames and synchronous dispatch timings are descriptive, not INP; small samples and 100-us clock limit inference.', 'Single-page ABBA ordering does not eliminate cache, network or browser scheduling effects.'] };
})().catch(error => { window.__chirpSpike?.stop(); window.__chirpStorefrontBenchmark = { complete: false, error: String(error) }; });
