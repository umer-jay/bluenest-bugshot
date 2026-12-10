// Native test driver only. Holds one or two successful upload responses so the caller can stop the
// real worker while its durable progress still says inflight. No request/body/header exports.
export async function pauseFirstUpload(context, extensionId, successfulSend = 1, pauseCount = 1) {
  if(!Number.isSafeInteger(successfulSend)||successfulSend<1||successfulSend>10)throw Error('Invalid upload pause ordinal');
  if(!Number.isSafeInteger(pauseCount)||pauseCount<1||pauseCount>2)throw Error('Invalid upload pause count');
  let successfulResponses=0;
  const debug = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await debug.send('Target.getTargets');
  const target = targetInfos.find(t => t.type === 'service_worker' && t.url.startsWith('chrome-extension://' + extensionId + '/'));
  if (!target) throw Error('Upload pause target unavailable');
  const { sessionId } = await debug.send('Target.attachToTarget', { targetId: target.targetId, flatten: false });
  let sequence = 0;
  const pending = new Map();
  const state = { paused: 0, serverStatus: null, uploadId: null, uploads: [], error: null };
  function command(method, params = {}) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { pending.delete(id); reject(Error('Upload pause command timed out')); }, 15000);
      pending.set(id, { resolve, reject, timeout });
      debug.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params }) }).catch(e => { pending.delete(id); clearTimeout(timeout); reject(e); });
    });
  }
  const listener = event => {
    if (event.sessionId !== sessionId) return;
    const m = JSON.parse(event.message);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id); clearTimeout(p.timeout);
      if (m.error) p.reject(Error('Upload pause command rejected')); else p.resolve(m.result);
    } else if (m.method === 'Fetch.requestPaused') {
      const p = m.params;
      const match = p.request.url.match(/^https:\/\/api\.notion\.com\/v1\/file_uploads\/([a-f0-9-]{36})\/send$/i);
      const success = match && p.request.method === 'POST' && p.responseStatusCode === 200;
      if (success) successfulResponses++;
      if (success && successfulResponses >= successfulSend && state.paused < pauseCount) {
        state.paused++; state.serverStatus = 200; state.uploadId ??= match[1]; state.successfulSendOrdinal ??= successfulResponses;
        state.uploads.push({ uploadId: match[1], ordinal: successfulResponses });
      } else void command('Fetch.continueResponse', { requestId: p.requestId }).catch(() => { state.error = 'Could not continue unrelated upload response'; });
    }
  };
  debug.on('Target.receivedMessageFromTarget', listener);
  await command('Fetch.enable', { patterns: [{ urlPattern: 'https://api.notion.com/v1/file_uploads/*/send', requestStage: 'Response' }] });
  return { state, async close(workerStopped = false) {
    try { if (!workerStopped) await command('Fetch.disable'); }
    finally { debug.off('Target.receivedMessageFromTarget', listener); for (const p of pending.values()) { clearTimeout(p.timeout); p.reject(Error('Upload pause closed')); } pending.clear(); await debug.detach(); }
  } };
}
