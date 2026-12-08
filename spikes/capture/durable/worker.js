// Research worker. Build embeds capture.js as a static function, not eval.
const PREFIX = 'chirpResearchSession:';
const bootId = crypto.randomUUID(); // Diagnostic identity, never capture flow state.
const approvedStoreOrigins = /* CHIRP_APPROVED_ORIGINS */ [];
const key = tabId => PREFIX + tabId;
const read = async tabId => (await chrome.storage.session.get(key(tabId)))[key(tabId)];
const same = (a, b) => a?.epoch === b?.epoch && a?.origin === b?.origin;
const scriptIds = tabId => [`chirp-main-${tabId}`, `chirp-bridge-${tabId}`];
async function register(tabId, origin) {
  const ids = scriptIds(tabId);
  await chrome.scripting.unregisterContentScripts({ ids }).catch(() => {});
  const u = new URL(origin), matches = [`${u.protocol}//${u.hostname}/*`];
  await chrome.scripting.registerContentScripts([
    { id: ids[0], matches, js: ['entry.js'], world: 'MAIN', runAt: 'document_start', persistAcrossSessions: false },
    { id: ids[1], matches, js: ['entry-bridge.js'], world: 'ISOLATED', runAt: 'document_start', persistAcrossSessions: false },
  ]);
}

function install(epoch) {
  if (window.__chirpResearchEpoch !== epoch) {
    const old = window.__chirpSpike;
    old?.stop();
  }
  if (sessionStorage.getItem('__chirpResearchEpoch') !== epoch) {
    sessionStorage.removeItem('__chirpSpikePagesV2');
    sessionStorage.setItem('__chirpResearchEpoch', epoch);
  }
  /* CHIRP_CAPTURE_SOURCE */
  window.__chirpResearchEpoch = epoch;
  window.__chirpSpike.resume();
  return window.__chirpSpike.status();
}
function installBridge(epoch) {
  /* CHIRP_BRIDGE_SOURCE */
}
function stopInPage(expectedEpoch) {
  if (expectedEpoch && window.__chirpResearchEpoch !== expectedEpoch) return;
  const api = window.__chirpSpike;
  api?.stop(); api?.clear();
  sessionStorage.removeItem('__chirpResearchEpoch');
  delete window.__chirpResearchEpoch;
}
async function stop(tabId) {
  // Remove consent first; cached pages will be rejected on pageshow too.
  await chrome.storage.session.remove(key(tabId));
  try { await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func: stopInPage }); } catch { /* revoked origin or closed tab */ }
  await chrome.scripting.unregisterContentScripts({ ids: scriptIds(tabId) }).catch(() => {});
}
async function reconcile(tabId, documentId) {
  const session = await read(tabId);
  if (!session) {
    try { await chrome.scripting.executeScript({ target: { tabId, ...(documentId ? { documentIds: [documentId] } : {}) }, world: 'MAIN', func: stopInPage }); } catch { /* no grant */ }
    return;
  }
  const tab = await chrome.tabs.get(tabId);
  if (!tab.url || new URL(tab.url).origin !== session.origin) { await stop(tabId); return; }
  const target = { tabId, ...(documentId ? { documentIds: [documentId] } : {}) };
  await chrome.scripting.executeScript({ target, world: 'MAIN', injectImmediately: true, func: install, args: [session.epoch] });
  if (!same(session, await read(tabId))) {
    // A stop can race a pending injection. Do not leave a stale collector active.
    await chrome.scripting.executeScript({ target, world: 'MAIN', func: stopInPage, args: [session.epoch] });
    return;
  }
  await chrome.scripting.executeScript({ target, world: 'ISOLATED', func: installBridge, args: [session.epoch] });
}
async function start(tab) {
  if (!tab.url || !['http://127.0.0.1:18743', 'http://localhost:18743', ...approvedStoreOrigins].includes(new URL(tab.url).origin)) throw new Error('Origin is not approved for this research build');
  await chrome.storage.session.set({ [key(tab.id)]: { epoch: crypto.randomUUID(), origin: new URL(tab.url).origin } });
  try { await register(tab.id, new URL(tab.url).origin); } catch (error) { await stop(tab.id); throw error; }
  await reconcile(tab.id);
}

// Synchronous top-level registrations are recreated whenever Chrome wakes this worker.
chrome.action.onClicked.addListener(tab => { void start(tab).catch(error => console.error('[chirp-research] start', error.message)); });
chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === 'loading' || change.status === 'complete') {
    void read(tabId).then(session => session && reconcile(tabId)).catch(() => {});
  }
});
chrome.tabs.onRemoved.addListener(tabId => { void stop(tabId); });
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (message?.type === 'chirpResearch:pageshow' && sender.frameId === 0 && sender.tab && sender.documentId) {
    void (async () => {
      const session = await read(sender.tab.id);
      if (!session || session.epoch !== message.epoch) return reply({ allowed: false });
      await reconcile(sender.tab.id, sender.documentId);
      reply({ allowed: same(session, await read(sender.tab.id)) });
    })().catch(() => reply({ allowed: false }));
    return true;
  }
  if (!sender.url?.startsWith(chrome.runtime.getURL('control.html'))) return false;
  if (message?.type === 'chirpResearch:report') {
    void chrome.storage.session.get(null).then(all => reply({ bootId, sessions: Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(PREFIX))) }));
    return true;
  }
  if (message?.type === 'chirpResearch:stop' && Number.isInteger(message.tabId)) {
    void stop(message.tabId).then(() => reply({ stopped: true }));
    return true;
  }
  return false;
});
