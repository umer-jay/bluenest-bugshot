// Isolated-world bridge survives with its document in BFCache. No long-lived port.
globalThis.__chirpResearchBridgeEpoch = epoch;
if (!globalThis.__chirpResearchBridge) {
  globalThis.__chirpResearchBridge = true;
  const check = async () => {
    const expected = globalThis.__chirpResearchBridgeEpoch;
    let allowed = false;
    try { allowed = (await chrome.runtime.sendMessage({ type: 'chirpResearch:pageshow', epoch: expected })).allowed === true; } catch { /* invalidated context fails closed */ }
    if (!allowed) window.dispatchEvent(new CustomEvent('__chirpResearchStop', { detail: { epoch: expected } }));
  };
  window.addEventListener('pageshow', check);
}
