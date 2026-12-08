// Run on a freshly loaded local fixture before injecting capture.js.
sessionStorage.removeItem('__chirpSpikePages');
sessionStorage.removeItem('__chirpSpikePagesV2');
window.__chirpNativeAliases = { fetch: window.fetch, open: XMLHttpRequest.prototype.open, send: XMLHttpRequest.prototype.send, warn: console.warn };
// A stale legacy report must never be imported by the repaired capture script.
sessionStorage.setItem('__chirpSpikePages', JSON.stringify([{ page: location.href, capturedForMs: 0, counts: {}, failedRequests: 0, overhead: { fetch: { calls: 0 }, xhr: { calls: 0 }, console: { calls: 0 } }, resourceTiming: {}, events: [{ message: 'synthetic@example.invalid SYNTHETIC_TOKEN' }] }]));
(async () => {
  for (let i = 0; i < 20; i++) await (await fetch(`/ok?case=before-fetch-${i}`)).arrayBuffer();
  for (let i = 0; i < 20; i++) {
    const xhr = new XMLHttpRequest();
    await new Promise(resolve => {
      xhr.open('GET', `/ok?case=before-xhr-${i}`);
      xhr.addEventListener('loadend', resolve, { once: true });
      xhr.send();
    });
  }
  window.__fixtureBaseline = { ready: true, fetchCalls: 20, xhrCalls: 20 };
})().catch(error => { window.__fixtureBaseline = { ready: false, error: String(error) }; });
