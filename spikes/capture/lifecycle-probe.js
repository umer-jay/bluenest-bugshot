// Disposable permission/navigation probe pasted into the existing extension worker's DevTools.
// No manifest changes, token reads or production-file edits. Build embeds a static MAIN function.
(async () => {
  if (globalThis.__chirpLifecycleProbe) throw new Error('Stop the existing probe first');
  const KEY = '__chirpSpikeLifecycleProbe';
  const read = async () => (await chrome.storage.session.get(KEY))[KEY];
  const write = state => chrome.storage.session.set({ [KEY]: state });
  function captureInMain() {
    /* CHIRP_CAPTURE_SOURCE */
    return { installed: !!window.__chirpSpike, path: location.pathname, origin: location.origin };
  }
  async function inject(tabId, phase) {
    const before = await read();
    if (!before?.active || before.tabId !== tabId) return;
    let result;
    try {
      const tab = await chrome.tabs.get(tabId);
      if (!tab.url || new URL(tab.url).origin !== before.origin) {
        result = { phase, ok: false, originBoundary: true };
      } else {
        const records = await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', injectImmediately: true, func: captureInMain });
        result = { phase, ok: records[0].result.installed, originMatches: records[0].result.origin === before.origin, path: records[0].result.path, documentId: records[0].documentId };
      }
    } catch { result = { phase, ok: false, permissionDeniedOrDocumentGone: true }; }
    const state = await read();
    if (!state?.active) return;
    state.results = [...state.results, result].slice(-50);
    await write(state);
  }
  const listener = (tabId, change) => {
    if (change.status === 'loading' || change.status === 'complete') void inject(tabId, change.status);
  };
  chrome.tabs.onUpdated.addListener(listener);
  globalThis.__chirpLifecycleProbe = {
    async start(tabId) {
      const tab = await chrome.tabs.get(tabId);
      const allowedOrigins = ['http://127.0.0.1:18743', 'http://localhost:18743', 'https://pastael.co.uk'];
      if (!tab.url || !allowedOrigins.includes(new URL(tab.url).origin)) throw new Error('Probe is limited to the loopback fixture and user-approved Pastael storefront');
      await write({ active: true, tabId, origin: new URL(tab.url).origin, results: [] });
      await inject(tabId, 'start');
      return read();
    },
    async report() { return read(); },
    async inspect() {
      const state = await read();
      try {
        const [result] = await chrome.scripting.executeScript({ target: { tabId: state.tabId }, world: 'MAIN', func: async () => {
          if (!window.__chirpSpike) return { installed: false };
          await window.__chirpSpike.flush();
          const report = window.__chirpSpike.report();
          return { installed: true, pages: report.summary.pagesCaptured, pending: report.summary.pendingTimingSamples, readers: report.summary.activeReaders, events: report.pages.at(-1).events.length, requestObserved: report.pages.at(-1).events.some(e => e.url?.includes('case=extension-probe')), syntheticSecretAbsent: !JSON.stringify(report).includes('SYNTHETIC_EXTENSION_SECRET') };
        } });
        return result.result;
      } catch { return { denied: true }; }
    },
    async stop() {
      chrome.tabs.onUpdated.removeListener(listener);
      const state = await read();
      if (state) {
        state.active = false; await write(state);
        try { await chrome.scripting.executeScript({ target: { tabId: state.tabId }, world: 'MAIN', func: () => window.__chirpSpike?.stop() }); } catch { /* origin permission may be revoked */ }
      }
      await chrome.storage.session.remove(KEY);
      delete globalThis.__chirpLifecycleProbe;
      return { stopped: true };
    },
  };
  console.log('CHIRP_PROBE_READY');
})();
