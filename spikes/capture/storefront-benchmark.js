// Read-only public-theme probe. Set __chirpCandidateSource from local capture.js first.
// Uses native theme controls; scripted clicks/two frames are NOT trusted-input INP.
(async () => {
  window.__chirpStorefrontBenchmark = { complete: false, running: true };
  const source = window.__chirpCandidateSource; delete window.__chirpCandidateSource;
  const nativeFetch = window.fetch;
  const visibilityAtStart = document.visibilityState;
  const root = window.Shopify.routes.root;
  const initialCart = await (await nativeFetch(root + 'cart.js')).json();
  const signature = cart => JSON.stringify({ items: cart.items.map(i => [i.key, i.quantity]).sort(), attributes: cart.attributes, note: cart.note });
  const cartBefore = signature(initialCart);
  const allbirds = window.Shopify.shop === 'weareallbirds.myshopify.com';
  const pastael = location.hostname === 'pastael.co.uk';
  const selectors = allbirds ? ['button[aria-label="Select size 9"]', 'button[aria-label="Select size 10"]'] : pastael ? ['input[name^="Color-"][value="Citron"]', 'input[name^="Color-"][value="Espresso"]'] : ['input[name="Color"][value="Clay"]', 'input[name="Color"][value="Denim"]'];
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
    let checkedSelections = 0;
    const siteErrors = { errors: 0, unhandledRejections: 0 };
    const onError = () => siteErrors.errors++;
    const onRejection = () => siteErrors.unhandledRejections++;
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    for (let i = 0; i < 10; i++) {
      // Dawn can replace variant markup after a response. Never click a detached old node.
      const control = document.querySelector(selectors[i % 2]);
      if (!control?.isConnected || control.disabled) throw new Error('Native control disappeared during the probe');
      const start = performance.now();
      const label = control.type === 'radio' ? [...control.labels].find(l => l.getBoundingClientRect().width) : null;
      (label || control).click();
      handlerMs.push(performance.now() - start);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      twoFramesMs.push(performance.now() - start);
      if (control.type === 'radio' && document.querySelector(selectors[i % 2])?.checked) checkedSelections++;
      if (i % 2 === 0) {
        const start = performance.now();
        const response = await fetch(root + 'cart.js');
        await response.json();
        cartReadsOK &&= response.ok;
        cartReadMs.push(performance.now() - start);
      }
    }
    observer.disconnect();
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
    if (window.__chirpSpike) await window.__chirpSpike.flush();
    const current = window.__chirpSpike?.report().pages.at(-1);
    phases.push({ mode, visibilityAtEnd: document.visibilityState, checkedSelections, siteErrors, nativeControlDispatch: distribution(handlerMs), throughTwoFrames: distribution(twoFramesMs), cartReads: distribution(cartReadMs), cartReadsOK, longTasks: { count: longTasks.length, totalMs: +longTasks.reduce((a, b) => a + b, 0).toFixed(1) }, capture: current ? { counts: current.counts, overhead: current.overhead, captureFailures: current.captureFailures, readerLimitOmissions: current.readerLimitOmissions, ...(window.__chirpProfile ? { diagnosticStages: window.__chirpProfile.snapshot() } : {}) } : null });
    window.__chirpSpike?.stop();
    delete window.__chirpProfile;
  }
  const cartAfter = await (await nativeFetch(root + 'cart.js')).json();
  const resources = performance.getEntriesByType('resource');
  window.__chirpStorefrontBenchmark = { complete: true, visibilityAtStart, clientProvided: pastael, page: location.origin + location.pathname, theme: window.Shopify.theme.name, resourceCounts: { total: resources.length, scripts: resources.filter(r => r.initiatorType === 'script').length }, cartUnchanged: signature(cartAfter) === cartBefore, phases, limitations: [pastael ? 'User-provided BlueNest client; this does not identify the heaviest theme across all clients.' : 'Public reference stores, not the actual heavy client theme.', 'Post-load manual MAIN-world injection; extension navigation is tested separately.', 'Ten scripted native-control clicks and five read-only cart requests per phase; no purchase or cart mutation.', 'Two animation frames and synchronous dispatch timings are descriptive, not INP; small samples and 100-us clock limit inference.', 'Single-page ABBA ordering does not eliminate cache, network or browser scheduling effects.'] };
})().catch(error => { window.__chirpSpike?.stop(); window.__chirpStorefrontBenchmark = { complete: false, error: String(error) }; });
