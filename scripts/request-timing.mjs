// Diagnostic CDP observer only. Never intercepts requests or reads headers/bodies/query values.
// Fixed route labels omit resource IDs, credentials, provider asset URLs and report content.
export async function requestTiming(context, extensionId) {
  const debug = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await debug.send('Target.getTargets');
  const target = targetInfos.find(t => t.type === 'service_worker' && t.url.startsWith('chrome-extension://' + extensionId + '/'));
  if (!target) throw Error('Timing observer worker unavailable');
  const { sessionId } = await debug.send('Target.attachToTarget', { targetId: target.targetId, flatten: false });
  const requests = new Map();
  let phase = 'setup', firstTimestamp;
  let resolveEnabled, rejectEnabled;
  const enabled = new Promise((resolve, reject) => { resolveEnabled = resolve; rejectEnabled = reject; });
  const timer = setTimeout(() => rejectEnabled(Error('Timing observer enable timeout')), 15000);
  const route = raw => {
    const u = new URL(raw), p = u.pathname;
    if (u.origin === 'https://chirp-v2-staging.axel-ece.workers.dev') {
      if (/^\/v1\/(?:direct\/(?:access|reserve|claim|receipt|refresh|backoff)|proof\/outputs|destinations|fields|mappings)(?:\/[^/]*)?$/.test(p))
        return { service: 'staging', path: p.replace(/^(\/v1\/(?:direct\/[^/]+|proof\/outputs|destinations|fields|mappings))\/[^/]+$/, '$1/:resource') };
      return { service: 'staging', path: '[other-staging-route]' };
    }
    if (u.origin === 'https://api.notion.com' && /^\/v1\/(?:search|users|data_sources|databases|file_uploads|pages)(?:\/[a-f0-9-]{36})?(?:\/(?:query|send|complete))?$/.test(p))
      return { service: 'notion', path: p.replace(/[a-f0-9-]{36}/gi, ':id') };
    return null;
  };
  const listener = event => {
    if (event.sessionId !== sessionId) return;
    const m = JSON.parse(event.message), p = m.params;
    if (m.id === 1) { clearTimeout(timer); m.error ? rejectEnabled(Error('Timing observer rejected')) : resolveEnabled(); }
    if (m.method === 'Network.requestWillBeSent') {
      const label = route(p.request.url); if (!label) return;
      firstTimestamp ??= p.timestamp;
      requests.set(p.requestId, { ...label, method: p.request.method, phase, startMs: (p.timestamp - firstTimestamp) * 1000, timestamp: p.timestamp });
    }
    const r = p?.requestId && requests.get(p.requestId); if (!r) return;
    if (m.method === 'Network.responseReceived') Object.assign(r, { status: p.response.status, protocol: p.response.protocol, responseMs: (p.timestamp - r.timestamp) * 1000 });
    if (m.method === 'Network.loadingFinished' || m.method === 'Network.loadingFailed') Object.assign(r, {
      complete: m.method === 'Network.loadingFinished', durationMs: (p.timestamp - r.timestamp) * 1000,
      ...(m.method === 'Network.loadingFailed' ? { failed: true } : {}),
    });
  };
  debug.on('Target.receivedMessageFromTarget', listener);
  try { await debug.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: 1, method: 'Network.enable' }) }); await enabled; }
  catch (error) { clearTimeout(timer); debug.off('Target.receivedMessageFromTarget', listener); await debug.detach(); throw error; }
  return {
    phase(value) { if (!['setup', 'capture-and-fields', 'submit', 'after-send'].includes(value)) throw Error('Unknown timing phase'); phase = value; },
    result() { return [...requests.values()].map(({ timestamp, ...r }) => r); },
    async close() { clearTimeout(timer); debug.off('Target.receivedMessageFromTarget', listener); await debug.detach(); },
  };
}
