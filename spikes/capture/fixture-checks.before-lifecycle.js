// Run after capture.js on the local fixture. Exports only assertions and aggregate metrics.
(async () => {
  const results = [];
  const record = (name, passed, detail) => results.push({ name, passed, detail });
  const wait = async () => { if (window.__chirpSpike.flush) await window.__chirpSpike.flush(); else await new Promise(resolve => setTimeout(resolve, 40)); };
  const getEvents = () => window.__chirpSpike.report().pages.at(-1).events;
  const findRequest = tag => getEvents().filter(e => e.kind === 'request' && e.url?.includes(`case=${tag}`));
  const fake = { email: 'synthetic@example.invalid', phone: '+1-202-555-0100', address: '123 Synthetic Lane', password: 'SYNTHETIC_PASSWORD', token: 'SYNTHETIC_TOKEN', card: '4111111111111111' };
  const fixtureData = JSON.stringify(fake);
  // Settled HTTP failures must remain resolved Response objects for site callers.
  let response = await fetch('/fail?case=json', { method: 'POST', body: fixtureData });
  await response.text(); await wait();
  let captured = findRequest('json').at(-1);
  record('failed_json_request_keys_masked', typeof captured?.requestBody === 'string' && Object.values(fake).every(v => !captured.requestBody.includes(v)));
  let responseJSON = null; try { responseJSON = JSON.parse(captured?.responseBody); } catch {}
  record('failed_json_response_remains_valid_json', responseJSON !== null);
  record('failed_json_response_keys_masked', responseJSON !== null && ['email', 'phone', 'address', 'password', 'token', 'card'].every(k => responseJSON[k] === '████'));
  record('free_text_phone_card_masked', typeof captured?.responseBody === 'string' && !captured.responseBody.includes(fake.phone) && !captured.responseBody.includes(fake.card));
  const success = await fetch('/ok?case=success', { method: 'POST', body: fixtureData }); await success.text(); await wait();
  captured = findRequest('success').at(-1);
  record('successful_bodies_omitted', Boolean(captured) && !('requestBody' in captured) && !('responseBody' in captured));
  let malformedResolved = false;
  try { response = await fetch('/fail?case=malformed', { method: 'POST', body: 'bad%ZZ=value&email=synthetic%40example.invalid' }); malformedResolved = response.status === 422; await response.text(); } catch {}
  record('malformed_form_key_preserves_fetch_response', malformedResolved, 'HTTP 422 should resolve even if a form key contains malformed percent escapes.');
  const req = new Request(`${location.origin}/fail?case=request-object`, { method: 'POST', body: fixtureData });
  response = await fetch(req); await response.text(); await wait();
  captured = findRequest('request-object').at(-1);
  record('request_object_failed_body_captured', Boolean(captured?.requestBody) && captured.requestBody.includes('████'));
  const xhr = new XMLHttpRequest();
  const sendXhr = (path, body) => new Promise(resolve => { xhr.open(body ? 'POST' : 'GET', path); xhr.addEventListener('loadend', resolve, { once: true }); xhr.send(body); });
  await sendXhr('/ok?case=xhr-first'); await sendXhr('/fail?case=xhr-reuse', fixtureData); await wait();
  record('reused_xhr_records_once_per_send', findRequest('xhr-first').length === 1 && findRequest('xhr-reuse').length === 1, { first: findRequest('xhr-first').length, second: findRequest('xhr-reuse').length });
  const controller = new AbortController(); controller.abort();
  try { await fetch('/fail?case=abort', { method: 'POST', body: fixtureData, signal: controller.signal }); } catch {}
  await wait(); captured = findRequest('abort').at(-1);
  record('network_failure_records_event', captured?.status === 0);
  record('network_failure_keeps_masked_request_body', Boolean(captured?.requestBody?.includes('████')));
  console.warn({ email: fake.email, token: fake.token });
  record('console_sensitive_fields_masked', !JSON.stringify(getEvents().filter(e => e.kind === 'console')).includes(fake.email) && !JSON.stringify(getEvents().filter(e => e.kind === 'console')).includes(fake.token));
  const input = document.getElementById('fixture-input'); input.value = fake.email; input.dispatchEvent(new Event('change', { bubbles: true }));
  record('typed_value_masked', !JSON.stringify(getEvents().filter(e => e.kind === 'input')).includes(fake.email));
  history.pushState({}, '', '/account');
  response = await fetch('/fail?case=spa-sensitive', { method: 'POST', body: fixtureData }); await response.text(); await wait();
  captured = findRequest('spa-sensitive').at(-1);
  record('spa_account_navigation_omits_bodies', Boolean(captured) && !('requestBody' in captured) && !('responseBody' in captured));
  history.replaceState({}, '', '/');
  // Additional regression cases guard caller semantics and all exported surfaces.
  response = await fetch('/ok?case=caller-body', { method: 'POST', body: fixtureData });
  const originalBody = await response.json(); await wait();
  record('caller_response_body_unchanged', originalBody.echoed === fixtureData && originalBody.email === fake.email);
  const rejectionReason = new Error('expected abort reason');
  const abort = new AbortController(); abort.abort(rejectionReason); let originalReason = false;
  try { await fetch('/fail?case=identity', { signal: abort.signal }); } catch (error) { originalReason = error === rejectionReason; }
  await wait(); record('original_rejection_identity_preserved', originalReason);
  response = await fetch('/fail?case=url-secret&token=' + fake.token + '&email=' + encodeURIComponent(fake.email));
  await response.text(); await wait();
  record('URL_query_secrets_masked', findRequest('url-secret').length === 1 && !JSON.stringify(findRequest('url-secret')).includes(fake.token) && !JSON.stringify(findRequest('url-secret')).includes(fake.email));
  response = await fetch('/fail?case=nested-query&payload=' + encodeURIComponent(JSON.stringify({ token: fake.token, email: fake.email })));
  await response.text(); await wait();
  record('nested_URL_query_secrets_masked', findRequest('nested-query').length === 1 && !JSON.stringify(findRequest('nested-query')).includes(fake.token) && !JSON.stringify(findRequest('nested-query')).includes(fake.email));
  response = await fetch('/fail?case=duplicate-query&tag=first&tag=second&' + encodeURIComponent(fake.email) + '=safe&token=' + fake.token);
  await response.text(); await wait();
  const duplicateUrl = new URL(findRequest('duplicate-query').at(-1).url);
  record('URL_duplicate_query_values_preserved', duplicateUrl.searchParams.getAll('tag').join(',') === 'first,second');
  record('URL_query_names_and_values_redacted', !duplicateUrl.href.includes(fake.token) && !decodeURIComponent(duplicateUrl.href).includes(fake.email));
  console.warn(JSON.stringify(fake));
  record('JSON_console_string_redacted', !JSON.stringify(getEvents().filter(e => e.kind === 'console')).includes(fake.token));
  let getterCalls = 0;
  const accessor = {}; Object.defineProperty(accessor, 'payload', { enumerable: true, get() { getterCalls++; return fake.token; } });
  console.warn(accessor); record('console_getters_not_invoked', getterCalls === 0);
  const circular = { token: fake.token }; circular.self = circular; console.warn(circular);
  record('circular_console_is_safe', !JSON.stringify(getEvents().filter(e => e.kind === 'console')).includes(fake.token));
  window.dispatchEvent(new ErrorEvent('error', { message: 'password=' + fake.password, filename: location.origin + '/script.js?token=' + fake.token, lineno: 42, colno: 3 }));
  record('error_message_and_source_masked', !JSON.stringify(getEvents().filter(e => e.kind === 'console')).includes(fake.password) && !JSON.stringify(getEvents().filter(e => e.kind === 'console')).includes(fake.token));
  const binary = new XMLHttpRequest();
  await new Promise(resolve => { binary.open('GET', '/fail?case=binary-xhr'); binary.responseType = 'arraybuffer'; binary.addEventListener('loadend', resolve, { once: true }); binary.send(); });
  await wait(); record('binary_XHR_response_preserved', binary.response instanceof ArrayBuffer && binary.response.byteLength > 0);
  const large = await fetch('/large?case=large'); const largeText = await large.text(); await wait();
  record('large_response_caller_can_read_all_bytes', largeText.length === 65536);
  record('large_capture_is_bounded_and_omitted', findRequest('large').at(-1)?.responseBody?.startsWith('[omitted:'));
  const slow = await fetch('/slow?case=timeout'); const slowText = await slow.text(); await wait();
  record('body_timeout_preserves_caller_stream', slowText === 'safe slow body');
  record('body_timeout_is_bounded', findRequest('timeout').at(-1)?.responseBody === '[omitted: body timeout]');
  const chunked = await fetch('/chunked?case=chunked');
  const chunkedBody = await chunked.json(); await wait();
  record('chunked_body_preserves_caller', chunkedBody.email === fake.email);
  record('chunked_capture_redacts_across_chunks', findRequest('chunked').at(-1)?.responseBody === '{"email":"████"}');
  const reopen = new XMLHttpRequest(); reopen.open('GET', '/slow?case=xhr-abort-old'); reopen.send(); reopen.open('GET', '/ok?case=xhr-abort-new');
  await new Promise(resolve => { reopen.addEventListener('loadend', resolve, { once: true }); reopen.send(); }); await wait();
  record('open_aborts_old_XHR_without_stale_metadata', findRequest('xhr-abort-old').length === 1 && findRequest('xhr-abort-old')[0].status === 0 && findRequest('xhr-abort-new').length === 1 && findRequest('xhr-abort-new')[0].status === 200);
  const sync = new XMLHttpRequest(); sync.open('GET', '/ok?case=sync', false); sync.send(); await wait();
  record('synchronous_XHR_preserved', sync.status === 200 && findRequest('sync').length === 1);
  history.pushState({}, '', '/checkout'); response = await fetch('/fail?case=checkout', { method: 'POST', body: fixtureData }); await response.text(); await wait();
  record('checkout_bodies_omitted', Boolean(findRequest('checkout').at(-1)) && !('requestBody' in findRequest('checkout').at(-1)) && !('responseBody' in findRequest('checkout').at(-1))); history.replaceState({}, '', '/');
  let invalidSendError = false;
  try { new XMLHttpRequest().send(); } catch (e) { invalidSendError = e instanceof DOMException; }
  record('invalid_XHR_send_preserves_native_error', invalidSendError);
  const overlapping = new XMLHttpRequest();
  await new Promise(resolve => { overlapping.open('GET', '/ok?case=overlap'); overlapping.addEventListener('loadend', resolve, { once: true }); overlapping.send(); try { overlapping.send(); } catch {} });
  await wait(); record('second_XHR_send_keeps_first_observer', findRequest('overlap').length === 1);
  const wrapped = window.fetch;
  await new Promise((resolve, reject) => { const script = document.createElement('script'); script.src = '/capture.js'; script.onload = () => { script.remove(); resolve(); }; script.onerror = reject; document.head.append(script); });
  record('reinjection_does_not_stack_wrappers', window.fetch === wrapped);
  const n = 100;
  for (let i = 0; i < n; i++) { const r = await fetch(`/ok?case=bench-${i}`); await r.arrayBuffer(); }
  for (let i = 0; i < n; i++) { const x = new XMLHttpRequest(); await new Promise(resolve => { x.open('GET', `/ok?case=xhr-bench-${i}`); x.addEventListener('loadend', resolve, { once: true }); x.send(); }); }
  await wait();
  const api = window.__chirpSpike;
  window.dispatchEvent(new PageTransitionEvent('pagehide'));
  record('persisted_snapshot_redacted', !Object.values(fake).some(v => (sessionStorage.getItem('__chirpSpikePagesV2') || '').includes(v)));
  record('legacy_unredacted_snapshot_ignored', !JSON.stringify(api.report()).includes(fake.token));
  api.clear();
  const report = api.report();
  const requests = report.pages.at(-1).events.filter(e => e.kind === 'request');
  record('one_timing_sample_per_fetch_invocation', report.summary.overhead.fetch.calls === requests.filter(e => e.via === 'fetch').length);
  record('one_XHR_sample_per_observed_attempt', report.summary.overhead.xhr.calls === requests.filter(e => e.via === 'xhr').length + 1);
  // Invalid native sends are timed attempts, but must not generate fake HTTP events.
  record('timing_has_no_pending_body_work', report.summary.pendingTimingSamples === 0 && report.summary.activeReaders === 0);
  record('all_exported_fixture_secrets_absent', !Object.values(fake).some(v => JSON.stringify(report).includes(v)));
  for (let i = 0; i < 60; i++) window.dispatchEvent(new ErrorEvent('error', { message: 'π'.repeat(2000), filename: location.href }));
  window.dispatchEvent(new PageTransitionEvent('pagehide'));
  record('persisted_snapshot_cap_counts_UTF8_bytes', new TextEncoder().encode(sessionStorage.getItem('__chirpSpikePagesV2')).length <= 192 * 1024);
  api.clear();
  if (api.stop) {
    const retainedFetch = window.fetch, retainedOpen = XMLHttpRequest.prototype.open, retainedSend = XMLHttpRequest.prototype.send;
    const inFlight = await fetch('/slow?case=stop');
    const callerRead = inFlight.text();
    api.stop();
    record('stop_preserves_in_flight_caller_stream', await callerRead === 'safe slow body');
    await api.flush();
    record('stop_drains_capture_readers', api.report().summary.activeReaders === 0 && api.report().summary.pendingTimingSamples === 0);
    record('stop_restores_original_functions', window.fetch === window.__chirpNativeAliases.fetch && XMLHttpRequest.prototype.open === window.__chirpNativeAliases.open && XMLHttpRequest.prototype.send === window.__chirpNativeAliases.send && console.warn === window.__chirpNativeAliases.warn);
    const before = api.report().pages.at(-1).events.length;
    document.getElementById('fixture-action').click(); input.dispatchEvent(new Event('change', { bubbles: true }));
    record('stop_removes_action_listeners', api.report().pages.at(-1).events.length === before);
    const retainedResponse = await retainedFetch('/ok?case=retained-wrapper');
    await retainedResponse.text();
    const retainedXhr = new XMLHttpRequest(); retainedOpen.call(retainedXhr, 'GET', '/ok?case=retained-xhr');
    await new Promise(resolve => { retainedXhr.addEventListener('loadend', resolve, { once: true }); retainedSend.call(retainedXhr); });
    await api.flush();
    record('cached_wrappers_bypass_capture_after_stop', retainedResponse.status === 200 && retainedXhr.status === 200 && api.report().pages.at(-1).events.length === before && api.report().summary.activeReaders === 0);
  }
  window.__chirpHarness = { crossOriginIsolated: window.crossOriginIsolated, complete: true, results, passed: results.filter(x => x.passed).length, failed: results.filter(x => !x.passed).length, summary: report.summary, instrumentationLimits: ['CPU samples cover instrumented capture work, including bounded async body processing; native network wait is excluded.', 'Report/storage work, cross-site lifecycle and client responsiveness remain separate validation gates.'] };
})().catch(e => { window.__chirpHarness = { complete: false, error: String(e) }; });
