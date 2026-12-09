// Test-only counters: native input/form events plus exact provider/control request counts.
// No request bodies/headers, query strings, credentials or report content are retained.
export async function submissionProbe(context, extensionId, dialog) {
  const events = await dialog.evaluateHandle(element => {
    const counts = { trustedButtonClicks: 0, trustedCommandEnters: 0, submitEvents: 0 };
    element.addEventListener('click', e => { if (e.isTrusted && e.target.closest('.create-card')) counts.trustedButtonClicks++; }, true);
    element.addEventListener('keydown', e => { if (e.isTrusted && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) counts.trustedCommandEnters++; }, true);
    element.querySelector('form').addEventListener('submit', () => counts.submitEvents++, true);
    return counts;
  });
  const network = { pageCreatePosts: 0, reservations: 0, claims: 0, receipts: 0 };
  const debug = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await debug.send('Target.getTargets');
  const target = targetInfos.find(t => t.type === 'service_worker' && t.url.startsWith('chrome-extension://' + extensionId + '/'));
  if (!target) throw Error('Submission probe worker unavailable');
  const { sessionId } = await debug.send('Target.attachToTarget', { targetId: target.targetId, flatten: false });
  let resolveEnabled, rejectEnabled;
  const enabled = new Promise((resolve, reject) => { resolveEnabled = resolve; rejectEnabled = reject; });
  const timeout = setTimeout(() => rejectEnabled(Error('Submission network probe timed out')), 15000);
  const listener = event => {
    if (event.sessionId !== sessionId) return;
    const m = JSON.parse(event.message);
    if (m.id === 1) { clearTimeout(timeout); if (m.error) rejectEnabled(Error('Submission probe rejected')); else resolveEnabled(); }
    if (m.method !== 'Network.requestWillBeSent' || m.params.request.method !== 'POST') return;
    const u = new URL(m.params.request.url);
    if (u.origin === 'https://api.notion.com' && u.pathname === '/v1/pages') network.pageCreatePosts++;
    if (u.origin === 'https://chirp-v2-staging.axel-ece.workers.dev') {
      if (u.pathname === '/v1/direct/reserve') network.reservations++;
      if (u.pathname === '/v1/direct/claim') network.claims++;
      if (u.pathname === '/v1/direct/receipt') network.receipts++;
    }
  };
  debug.on('Target.receivedMessageFromTarget', listener);
  await debug.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: 1, method: 'Network.enable' }) });
  await enabled;
  return { async result() { return { ...await events.evaluate(value => value), ...network }; }, async close() {
    debug.off('Target.receivedMessageFromTarget', listener); clearTimeout(timeout);
    await events.dispose(); await debug.detach();
  } };
}
