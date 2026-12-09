// Driver-only response loss after the real staging server has returned 200. No forwarding,
// request mutation or credentials leave the browser through this helper's return value.
export async function loseOneReceipt(context, extensionId, chirpId) {
  const debug = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await debug.send('Target.getTargets');
  const target = targetInfos.find(t => t.type === 'service_worker' && t.url.startsWith('chrome-extension://' + extensionId + '/'));
  if (!target) throw Error('Receipt fault target unavailable');
  const { sessionId } = await debug.send('Target.attachToTarget', { targetId: target.targetId, flatten: false });
  const pending = new Map();
  let sequence = 0;
  const state = { dropped: 0, serverStatus: null, pageUrl: null, error: null };
  function command(method, params = {}) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { pending.delete(id); reject(Error('Receipt fault command timed out')); }, 15000);
      pending.set(id, { resolve, reject, timeout });
      debug.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params }) }).catch(reject);
    });
  }
  async function paused(p) {
    let body;
    try { body = JSON.parse(p.request.postData); } catch { /* Never guess another request's identity. */ }
    if (state.dropped === 0 && p.request.method === 'POST' && p.responseStatusCode === 200 && body?.reservation?.chirpId === chirpId && body?.result?.ok === true && /^https:\/\/app\.notion\.com\//.test(body.result.pageUrl)) {
      state.dropped = 1;
      state.serverStatus = p.responseStatusCode;
      state.pageUrl = body.result.pageUrl;
      await command('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Failed' });
    } else await command('Fetch.continueResponse', { requestId: p.requestId });
  }
  const listener = event => {
    if (event.sessionId !== sessionId) return;
    const m = JSON.parse(event.message);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id); clearTimeout(p.timeout);
      if (m.error) p.reject(Error('Receipt fault command rejected')); else p.resolve(m.result);
    } else if (m.method === 'Fetch.requestPaused') void paused(m.params).catch(() => { state.error = 'Receipt fault could not finish'; });
  };
  debug.on('Target.receivedMessageFromTarget', listener);
  await command('Fetch.enable', { patterns: [{ urlPattern: 'https://chirp-v2-staging.axel-ece.workers.dev/v1/direct/receipt', requestStage: 'Response' }] });
  return { state, async close() {
    try { await command('Fetch.disable'); await debug.send('Target.detachFromTarget', { sessionId }); }
    finally { debug.off('Target.receivedMessageFromTarget', listener); for (const p of pending.values()) { clearTimeout(p.timeout); p.reject(Error('Receipt fault closed')); } pending.clear(); await debug.detach(); }
  } };
}
