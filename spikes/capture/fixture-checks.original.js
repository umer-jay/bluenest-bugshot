// Run after capture.js on the local fixture. Exports only assertions and aggregate metrics.
(async () => {
  const results = [];
  const record = (name, passed, detail) => results.push({ name, passed, detail });
  const wait = () => new Promise(resolve => setTimeout(resolve, 40));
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
  const report = window.__chirpSpike.report();
  window.__chirpHarness = { complete: true, results, passed: results.filter(r => r.passed).length, failed: results.filter(r => !r.passed).length, summary: report.summary };
})().catch(e => { window.__chirpHarness = { complete: false, error: String(e) }; });
