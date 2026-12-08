// Isolated-world bridge survives with its document in BFCache. No long-lived port.
globalThis.__chirpResearchBridgeEpoch = epoch;
if (!globalThis.__chirpResearchBridge) {
  globalThis.__chirpResearchBridge = true;
  const check = async () => {
    const expected = globalThis.__chirpResearchBridgeEpoch;
    let allowed = false;
    // A worker termination can close a pending message without revoking consent.
    // Retry transport failure; an explicit denial still stops immediately.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        allowed = (await chrome.runtime.sendMessage({ type: 'chirpResearch:pageshow', epoch: expected })).allowed === true;
        break;
      } catch {
        if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 50 * (attempt + 1)));
      }
    }
    if (!allowed) window.dispatchEvent(new CustomEvent('__chirpResearchStop', { detail: { epoch: expected } }));
  };
  window.addEventListener('pageshow', check);
}
