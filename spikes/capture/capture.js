// THROWAWAY MAIN-world research harness. Not production v2 code.
// Capture must never consume the caller's body or throw into the site's request path.
(() => {
  if (window.__chirpSpike) return;
  const VERSION = 2;
  const MASK = '████';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const BODY_CAP = 4096;
  const MAX_EVENTS = 300;
  const MAX_READERS = 16;
  const READ_TIMEOUT_MS = 1000;
  const STORAGE_CAP = 192 * 1024;
  const PAGES_KEY = '__chirpSpikePagesV2';
  const KEY = /(e-?mail|phone|tel|address|addr|street|zip|postcode|password|passwd|pwd|token|secret|auth|card|cc-?num|cvv|cvc|iban|api[-_]?key|session|cookie|credential)/i;
  // Reuse the redaction patterns; JSON bodies are plain data and need no descriptor copies.
  const TEXT_MARKER = /[\d@:=]/;
  const PREFIX = /\b(?:Bearer|eyJ)/i;
  const PLAIN_ROOT_PATH = /^\/[A-Za-z/_.-]*$/;
  const ABSOLUTE_HTTP = /^https?:\/\/[^/\\?#\s]+(?:[/?#]|$)/i;
  const DOT_SEGMENT = /(?:^|\/)\.{1,2}(?:\/|$)/;
  const LINK = /https?:\/\/[^\s"'<>\)]+/gi;
  const BEARER = /\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi;
  const JWT = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;
  const CREDENTIAL = /\b(password|passwd|pwd|token|secret|authorization|cvv|cvc|iban)["\']?\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;&]+)/gi;
  const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  const PHONE_OR_CARD = /(?<!\w)\+?\d[\d(). -]{5,}\d(?!\w)/g;
  const STREET = /\b\d{1,6}\s+(?:[A-Za-z]+\s+){0,5}(?:street|st|road|rd|avenue|ave|lane|ln|drive|dr|boulevard|blvd)\b/gi;
  const native = { fetch: window.fetch, open: XMLHttpRequest.prototype.open, send: XMLHttpRequest.prototype.send, console: {} };
  const t0 = performance.now();
  const capturePageId = crypto.randomUUID();
  const now = () => performance.now();
  const rel = () => Math.round(now() - t0);
  const events = [], timing = { fetch: [], xhr: [], console: [] };
  const pending = new Set(), readers = new Set(), xhrMeta = new WeakMap(), xhrActive = new Map();
  let active = true, stopped = false, pausedAt = null, pausedMs = 0;
  let droppedEvents = 0, captureFailures = 0, readerLimitOmissions = 0;
  const omitted = reason => `[omitted: ${reason}]`;
  // All capture exceptions are contained; native request errors still propagate unchanged.
  function guard(fn, fallback) { try { return fn(); } catch { captureFailures++; return fallback; } }
  function ownData(object, key) {
    if (!object || typeof object !== 'object') return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(object, key);
    return descriptor && 'value' in descriptor ? descriptor.value : undefined;
  }
  function sensitive() { return /\/(checkout|checkouts|account)(\/|$)/i.test(location.pathname); }

  function text(value, depth = 0) {
    if (typeof value !== 'string') return MASK;
    if (value.length > BODY_CAP || depth > 6) return omitted('text limit');
    // Every supported free-text pattern has a digit, @, separator, or bearer/JWT prefix.
    if (!TEXT_MARKER.test(value) && !PREFIX.test(value)) return value;
    return value
      .replace(LINK, value => url(value, depth + 1))
      .replace(BEARER, `Bearer ${MASK}`)
      .replace(JWT, MASK)
      .replace(CREDENTIAL, `$1=${MASK}`)
      .replace(EMAIL, MASK)
      .replace(PHONE_OR_CARD, MASK)
      .replace(STREET, MASK);
  }
  function url(raw, depth = 0) {
    if (typeof raw !== 'string' || raw.length > BODY_CAP || depth > 6) return omitted('URL limit');
    // These paths cannot contain a supported PII pattern, URL credentials or query.
    // Preserve native normalization and token masking by excluding //, dot segments
    // and bearer/JWT prefixes. Every other input takes the full redaction path.
    if (raw.length <= 256 && raw[1] !== '/' && PLAIN_ROOT_PATH.test(raw) && !DOT_SEGMENT.test(raw) && !PREFIX.test(raw) && (location.protocol === 'http:' || location.protocol === 'https:')) return location.origin + raw;
    try {
      // Absolute HTTP URLs already carry an authority. Avoid reading/parsing a
      // redundant page base; ambiguous, relative and other schemes keep it.
      const u = ABSOLUTE_HTTP.test(raw) ? new URL(raw) : new URL(raw, location.href);
      if (!['http:', 'https:', 'chrome-extension:'].includes(u.protocol)) return omitted('URL scheme');
      if (u.username || u.password) { u.username = ''; u.password = ''; }
      if (u.hash) u.hash = '';
      const path = decodeURIComponent(u.pathname), maskedPath = text(path, depth + 1);
      if (maskedPath !== path) u.pathname = maskedPath;
      if (u.search) {
        // URL-bound searchParams.set() serializes the whole query each time.
        // Build once, preserving duplicate keys and masking query names as well.
        const query = new URLSearchParams();
        for (const [key, val] of u.searchParams) {
          query.append(text(key, depth + 1), KEY.test(key) ? MASK : queryValue(val, depth + 1));
        }
        u.search = query.toString();
      }
      return u.href;
    } catch { return omitted('invalid URL'); }
  }
  function queryValue(raw, depth) {
    if (depth > 6) return omitted('object limit');
    if (raw.length > BODY_CAP) return omitted('text limit');
    // URLSearchParams yields strings, so ordinary values need no object budget
    // or WeakSet. Keep the full structured path for embedded JSON values.
    return /^\s*[\[{]/.test(raw) ? value(raw, depth) : text(raw, depth);
  }
  // Do not invoke getters/toJSON while observing console objects. Bound depth, nodes and strings.
  function value(input, depth = 0, seen = new WeakSet(), budget = { nodes: 128 }, jsonData = false) {
    if (--budget.nodes < 0 || depth > 6) return omitted('object limit');
    if (typeof input === 'string') {
      if (input.length > BODY_CAP) return omitted('text limit');
      if (/^\s*[\[{]/.test(input)) {
        try { return JSON.stringify(value(JSON.parse(input), depth + 1, seen, budget, true)); } catch { /* ordinary text */ }
      }
      return text(input, depth);
    }
    if (input === null || typeof input === 'boolean' || typeof input === 'number') return input;
    if (typeof input !== 'object') return `[${typeof input}]`;
    if (!jsonData && seen.has(input)) return '[circular]';
    if (!jsonData) seen.add(input);
    const output = Array.isArray(input) ? [] : Object.create(null);
    const descriptors = jsonData ? null : Object.getOwnPropertyDescriptors(input);
    for (const key of Object.keys(descriptors || input).slice(0, 40)) {
      if (Array.isArray(input) && key === 'length') continue;
      const d = jsonData ? null : descriptors[key];
      output[text(key)] = KEY.test(key) || (!jsonData && !('value' in d)) ? MASK : value(jsonData ? input[key] : d.value, depth + 1, seen, budget, jsonData);
    }
    if (!jsonData) seen.delete(input);
    return output;
  }
  function body(raw) {
    if (typeof raw !== 'string') return omitted('unsupported body');
    if (raw.length > BODY_CAP || encoder.encode(raw).byteLength > BODY_CAP) return omitted('body limit');
    if (!raw) return '';
    let out;
    try { out = JSON.stringify(value(JSON.parse(raw), 0, new WeakSet(), { nodes: 128 }, true)); }
    catch {
      // Unknown plaintext cannot be safely interpreted; do not retain an unredacted prefix.
      if (!raw.includes('=')) return omitted('unstructured body');
      try {
        const pairs = raw.split('&').map(pair => {
          const index = pair.indexOf('=');
          if (index < 0) throw new Error('not form data');
          const key = decodeURIComponent(pair.slice(0, index).replace(/\+/g, ' '));
          const val = decodeURIComponent(pair.slice(index + 1).replace(/\+/g, ' '));
          return `${encodeURIComponent(text(key))}=${KEY.test(key) ? MASK : encodeURIComponent(text(val))}`;
        });
        out = pairs.join('&');
      } catch { return omitted('invalid form data'); }
    }
    return out.length <= BODY_CAP ? out : omitted('redacted body limit');
  }
  function safeMessage(args) {
    const out = args.slice(0, 10).map(arg => typeof arg === 'string' ? value(arg) : JSON.stringify(value(arg))).join(' ');
    return out.length <= BODY_CAP ? out : omitted('message limit');
  }
  function push(event) {
    if (!active) return;
    events.push(event);
    if (events.length > MAX_EVENTS) { events.shift(); droppedEvents++; }
  }
  function measure(state, fn) {
    const outermost = !state.measuring;
    const start = outermost ? now() : 0;
    state.measuring = (state.measuring || 0) + 1;
    try { return fn(); } finally {
      state.measuring--;
      if (outermost) state.cpuUs += (now() - start) * 1000;
    }
  }
  function sample(kind, cpuUs) {
    timing[kind].push(cpuUs);
    if (timing[kind].length > MAX_EVENTS) timing[kind].shift();
  }
  function finish(state, jobs = []) {
    measure(state, () => {
      const task = Promise.allSettled(jobs).then(() => {
        measure(state, () => pending.delete(task));
        if (active) sample(state.kind, state.cpuUs);
      });
      pending.add(task);
    });
  }
  // Read only a clone, never the original stream. Waiting time is excluded from CPU timing.
  async function boundedRead(stream, state) {
    let reader;
    const chunks = [];
    let size = 0;
    const deadline = now() + READ_TIMEOUT_MS;
    let timer;
    try {
      reader = measure(state, () => { const r = stream.getReader(); readers.add(r); return r; });
      // One deadline for the whole clone, rather than a new timer per chunk.
      const timeout = measure(state, () => new Promise(resolve => {
        timer = setTimeout(() => resolve({ timedOut: true }), READ_TIMEOUT_MS);
      }));
      while (active) {
        const resultPromise = measure(state, () => Promise.race([reader.read(), timeout]));
        const result = await resultPromise;
        // Background tabs can delay timer callbacks; enforce the deadline again on resume.
        if (result.timedOut || now() >= deadline) return omitted('body timeout');
        if (result.done) break;
        const exceeded = measure(state, () => {
          size += result.value.byteLength;
          if (size > BODY_CAP) return true;
          chunks.push(result.value);
          return false;
        });
        if (exceeded) return omitted('body limit');
      }
      return measure(state, () => {
        const bytes = new Uint8Array(size); let offset = 0;
        for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
        return body(decoder.decode(bytes));
      });
    } catch { return omitted('unreadable body'); }
    finally {
      measure(state, () => clearTimeout(timer));
      if (reader) {
        measure(state, () => readers.delete(reader));
        // A tee cancellation can wait for the caller's branch. Never await it here.
        guard(() => measure(state, () => { reader.cancel().catch(() => {}); }));
      }
    }
  }
  function readClone(makeClone, state) {
    if (readers.size >= MAX_READERS) { readerLimitOmissions++; return Promise.resolve(omitted('reader limit')); }
    return guard(() => {
      const clone = measure(state, makeClone);
      return clone.body ? boundedRead(clone.body, state) : Promise.resolve('');
    }, Promise.resolve(omitted('body unavailable')));
  }
  function requestInfo(input, init, state) {
    const isRequest = input instanceof Request;
    const rawUrl = typeof input === 'string' ? input : isRequest || input instanceof URL ? (isRequest ? input.url : input.href) : '';
    const method = ownData(init, 'method') || (isRequest ? input.method : 'GET');
    const rawBody = ownData(init, 'body');
    let requestBody;
    // String bodies are immutable. Retain at most the cap, and sanitize only if
    // the request fails. Request streams still need an immediate bounded clone.
    if (typeof rawBody === 'string') requestBody = rawBody.length <= BODY_CAP ? rawBody : Promise.resolve(omitted('body limit'));
    else if (rawBody !== undefined && rawBody !== null) requestBody = Promise.resolve(omitted('unsupported request body'));
    else if (isRequest && input.body) requestBody = readClone(() => input.clone(), state);
    else requestBody = Promise.resolve('');
    return { method: typeof method === 'string' ? text(method.toUpperCase()) : '[unavailable]', url: url(rawUrl), requestBody };
  }
  function attachBodies(event, info, response, state) {
    if (state.sensitiveAtStart || sensitive()) return [];
    const tasks = [Promise.resolve(typeof info.requestBody === 'string' ? body(info.requestBody) : info.requestBody).then(masked => {
      measure(state, () => { if (active && !sensitive()) event.requestBody = masked; });
    })];
    if (response) tasks.push(readClone(() => response.clone(), state).then(masked => {
      measure(state, () => { if (active && !sensitive()) event.responseBody = masked; });
    }));
    return tasks;
  }

  const wrappedFetch = function (...args) {
    if (!active) return native.fetch.apply(this, args);
    const state = { kind: 'fetch', cpuUs: 0, sensitiveAtStart: sensitive(), started: now() };
    let info = measure(state, () => guard(() => requestInfo(args[0], args[1], state), {
      method: '[unavailable]', url: omitted('request metadata'), requestBody: Promise.resolve(omitted('request metadata')),
    }));
    let promise;
    try { promise = native.fetch.apply(this, args); }
    catch (error) { finish(state, [info.requestBody]); throw error; }
    return promise.then(response => {
      if (!active) { finish(state, [info.requestBody]); return response; }
      const jobs = measure(state, () => guard(() => {
        const event = { t: rel(), kind: 'request', via: 'fetch', method: info.method, url: info.url, status: response.status, durationMs: Math.round(now() - state.started) };
        push(event);
        return response.status === 0 || response.status >= 400 ? attachBodies(event, info, response, state) : [info.requestBody];
      }, [info.requestBody]));
      finish(state, jobs);
      return response;
    }, error => {
      if (!active) { finish(state, [info.requestBody]); throw error; }
      const jobs = measure(state, () => guard(() => {
        const event = { t: rel(), kind: 'request', via: 'fetch', method: info.method, url: info.url, status: 0, error: safeMessage([error]), durationMs: Math.round(now() - state.started) };
        push(event);
        return attachBodies(event, info, null, state);
      }, [info.requestBody]));
      finish(state, jobs);
      throw error;
    });
  };
  window.fetch = wrappedFetch;

  const wrappedOpen = function (...args) {
    if (!active) return native.open.apply(this, args);
    const result = native.open.apply(this, args); // let the browser validate/abort first
    const start = now();
    guard(() => {
      const previous = xhrActive.get(this);
      // Chrome can reset a newly sent XHR without dispatching loadend. Close that
      // capture explicitly after a successful open, using the old immutable metadata.
      if (previous) previous.completeAborted();
      const method = typeof args[0] === 'string' ? text(args[0].toUpperCase()) : '[unavailable]';
      xhrMeta.set(this, { method, url: url(typeof args[1] === 'string' ? args[1] : ''), openCpuUs: 0 });
      xhrMeta.get(this).openCpuUs = (now() - start) * 1000;
    });
    return result;
  };
  const wrappedSend = function (...args) {
    if (!active) return native.send.apply(this, args);
    // A second send must throw natively without removing the first send's observer.
    if (xhrActive.has(this)) return native.send.apply(this, args);
    const meta = xhrMeta.get(this) || { method: '[unavailable]', url: omitted('XHR metadata'), openCpuUs: 0 };
    const state = { kind: 'xhr', cpuUs: meta.openCpuUs, started: now(), sensitiveAtStart: sensitive() };
    let requestBody;
    const listener = (event, reopened = false) => {
      if (state.completed || (event.type === 'readystatechange' && this.readyState !== 4)) return;
      state.completed = true;
      measure(state, () => guard(() => {
        this.removeEventListener('readystatechange', listener, true); this.removeEventListener('loadend', listener, true); xhrActive.delete(this);
        const event = { t: rel(), kind: 'request', via: 'xhr', method: meta.method, url: meta.url, status: reopened ? 0 : this.status, durationMs: Math.round(now() - state.started) };
        if ((event.status === 0 || event.status >= 400) && !state.sensitiveAtStart && !sensitive()) {
          event.requestBody = typeof requestBody === 'string' ? body(requestBody) : requestBody.masked;
          event.responseBody = reopened ? '' : !this.responseType || this.responseType === 'text' ? body(this.responseText) : omitted('non-text XHR body');
        }
        push(event);
      }));
      finish(state);
    };
    measure(state, () => guard(() => {
      requestBody = typeof args[0] === 'string' && args[0].length <= BODY_CAP ? args[0] : { masked: args[0] == null ? '' : omitted(typeof args[0] === 'string' ? 'body limit' : 'unsupported request body') };
      // Observe DONE before site load/loadend callbacks can reuse the same XHR.
      this.addEventListener('readystatechange', listener, true);
      this.addEventListener('loadend', listener, { once: true, capture: true });
      xhrActive.set(this, { listener, completeAborted: () => listener({ type: 'loadend' }, true) });
    }));
    try { return native.send.apply(this, args); }
    catch (error) {
      guard(() => { this.removeEventListener('readystatechange', listener, true); this.removeEventListener('loadend', listener, true); xhrActive.delete(this); });
      finish(state); throw error;
    }
  };
  XMLHttpRequest.prototype.open = wrappedOpen;
  XMLHttpRequest.prototype.send = wrappedSend;

  const consoleWrappers = {};
  for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
    native.console[level] = console[level];
    consoleWrappers[level] = function (...args) {
      if (!active) return native.console[level].apply(this, args);
      const start = now();
      guard(() => push({ t: rel(), kind: 'console', level, message: safeMessage(args), stack: level === 'error' ? guard(() => text(new Error().stack || ''), omitted('stack unavailable')) : undefined }));
      sample('console', (now() - start) * 1000);
      return native.console[level].apply(this, args);
    };
    console[level] = consoleWrappers[level];
  }
  const onError = event => guard(() => push({ t: rel(), kind: 'console', level: 'error', message: text(event.message || ''), source: url(event.filename || location.href), line: event.lineno, column: event.colno, stack: guard(() => text(ownData(event.error, 'stack') || ''), omitted('stack unavailable')) }));
  const onRejection = event => guard(() => push({ t: rel(), kind: 'console', level: 'error', message: safeMessage(['Unhandled rejection', event.reason]) }));
  const selector = el => !el || el.nodeType !== 1 ? '' : text(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : [...el.classList].slice(0, 2).map(c => '.' + c).join('')}`);
  const onClick = event => guard(() => push({ t: rel(), kind: 'click', target: selector(event.target) }));
  const onChange = event => guard(() => {
    const el = event.target;
    if (el && 'value' in el) push({ t: rel(), kind: 'input', target: selector(el), name: text(el.name || ''), value: `${MASK} (${String(el.value).length} chars)` });
  });
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  document.addEventListener('click', onClick, true);
  document.addEventListener('change', onChange, true);

  function stats(samples) {
    if (!samples.length) return { calls: 0 };
    const sorted = [...samples].sort((a, b) => a - b);
    return { calls: sorted.length, avgUs: +(sorted.reduce((a, b) => a + b, 0) / sorted.length).toFixed(1), p95Us: +sorted[Math.ceil(sorted.length * 0.95) - 1].toFixed(1), maxUs: +sorted.at(-1).toFixed(1) };
  }
  function history() {
    return guard(() => {
      const parsed = JSON.parse(sessionStorage.getItem(PAGES_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter(p => p.version === VERSION).slice(-20) : [];
    }, []);
  }
  // Native Resource Timing data is read only; >=250 entries does not prove buffer overflow.
  function pageReport() {
    const resources = performance.getEntriesByType('resource');
    const before = resources.filter(r => r.startTime < t0);
    const fetchXhr = before.filter(r => ['fetch', 'xmlhttprequest'].includes(r.initiatorType));
    const hasStatus = r => typeof r.responseStatus === 'number' && r.responseStatus > 0;
    const counts = {};
    for (const event of events) { const key = event.kind + (event.level ? ':' + event.level : ''); counts[key] = (counts[key] || 0) + 1; }
    return {
      version: VERSION, page: url(location.href), shopify: window.Shopify ? value({ theme: window.Shopify.theme?.name, themeId: window.Shopify.theme?.id, shop: window.Shopify.shop }) : null,
      capturePageId, sensitivePage: sensitive(), capturedForMs: Math.round((pausedAt ?? now()) - t0 - pausedMs), counts,
      failedRequests: events.filter(e => e.kind === 'request' && (e.status === 0 || e.status >= 400)).length,
      droppedEvents, captureFailures, readerLimitOmissions,
      overhead: { fetch: stats(timing.fetch), xhr: stats(timing.xhr), console: stats(timing.console) },
      resourceTiming: { total: resources.length, beforeChirpOpened: before.length, beforeWithStatus: before.filter(hasStatus).length, beforeFetchXhr: fetchXhr.length, beforeFetchXhrWithStatus: fetchXhr.filter(hasStatus).length, beforeFailed: before.filter(r => hasStatus(r) && r.responseStatus >= 400).map(r => ({ url: url(r.name), status: r.responseStatus, type: text(r.initiatorType) })), bufferCapacity: 'unknown', bufferFullRisk: 'unknown; resource count does not reveal configured capacity' },
      events,
    };
  }
  const onPageHide = event => {
    guard(() => persistPage());
    // A frozen document keeps its JS heap and wrappers. Require a fresh worker
    // consent check before resuming, including when stop happened on another page.
    if (event.persisted) api.pause();
  };
  function persistPage() {
    const pages = [...history().filter(p => p.capturePageId !== capturePageId), pageReport()].slice(-20);
    // Only sanitized records enter storage. Drop oldest material until the bounded snapshot fits.
    pages.at(-1).events = pages.at(-1).events.slice(-60);
    let serialized = JSON.stringify(pages);
    while (encoder.encode(serialized).byteLength > STORAGE_CAP && (pages.length > 1 || pages[0].events.length)) {
      if (pages.length > 1) pages.shift(); else pages[0].events.shift();
      serialized = JSON.stringify(pages);
    }
    sessionStorage.setItem(PAGES_KEY, serialized);
  }
  const onResearchStop = event => {
    if (event.detail?.epoch !== window.__chirpResearchEpoch) return;
    api.stop(); api.clear();
    delete window.__chirpResearchEpoch;
    guard(() => sessionStorage.removeItem('__chirpResearchEpoch'));
  };
  // One-way stop only. Resuming requires the extension's verified MAIN injection.
  window.addEventListener('__chirpResearchStop', onResearchStop);
  window.addEventListener('pagehide', onPageHide);
  guard(() => sessionStorage.removeItem('__chirpSpikePages')); // never export legacy unredacted records
  const sumStats = list => {
    const calls = list.reduce((n, s) => n + (s.calls || 0), 0);
    return calls ? { calls, avgUs: +(list.reduce((n, s) => n + (s.avgUs || 0) * (s.calls || 0), 0) / calls).toFixed(1), worstPageP95Us: Math.max(...list.map(s => s.p95Us || 0)), maxUs: Math.max(...list.map(s => s.maxUs || 0)) } : { calls: 0 };
  };
  const api = {
    version: VERSION,
    status() { return { active, stopped, capturePageId }; },
    pause() {
      if (active) { active = false; pausedAt = now(); }
      for (const reader of readers) guard(() => reader.cancel().catch(() => {}));
    },
    resume() {
      if (stopped) return false;
      if (pausedAt !== null) { pausedMs += now() - pausedAt; pausedAt = null; }
      active = true;
      return true;
    },
    async flush() { while (pending.size) await Promise.allSettled([...pending]); },
    report() {
      const pages = [...history().filter(p => p.capturePageId !== capturePageId), pageReport()];
      const counts = {};
      for (const p of pages) for (const [key, count] of Object.entries(p.counts)) counts[key] = (counts[key] || 0) + count;
      return JSON.parse(JSON.stringify({ summary: { pagesCaptured: pages.length, pages: pages.map(p => p.page), shopify: pages.find(p => p.shopify)?.shopify || null, capturedForMs: pages.reduce((n, p) => n + p.capturedForMs, 0), counts, failedRequests: pages.reduce((n, p) => n + p.failedRequests, 0), overhead: { fetch: sumStats(pages.map(p => p.overhead.fetch)), xhr: sumStats(pages.map(p => p.overhead.xhr)), console: sumStats(pages.map(p => p.overhead.console)) }, timingMethod: 'One finalized instrumented CPU sample per invocation, including bounded async body processing and scheduling; native I/O wait excluded. Timer/sampling bookkeeping and report/storage work are separate.', pendingTimingSamples: pending.size, activeReaders: readers.size, resourceTimingOnFirstPage: pages[0].resourceTiming }, pages }));
    },
    clear() { guard(() => sessionStorage.removeItem(PAGES_KEY)); },
    stop() {
      api.pause();
      stopped = true;
      if (window.fetch === wrappedFetch) window.fetch = native.fetch;
      if (XMLHttpRequest.prototype.open === wrappedOpen) XMLHttpRequest.prototype.open = native.open;
      if (XMLHttpRequest.prototype.send === wrappedSend) XMLHttpRequest.prototype.send = native.send;
      for (const level of Object.keys(consoleWrappers)) if (console[level] === consoleWrappers[level]) console[level] = native.console[level];
      for (const [xhr, { listener }] of xhrActive) guard(() => { xhr.removeEventListener('readystatechange', listener, true); xhr.removeEventListener('loadend', listener, true); });
      xhrActive.clear();
      for (const reader of readers) guard(() => reader.cancel().catch(() => {}));
      readers.clear();
      window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onRejection); window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('__chirpResearchStop', onResearchStop);
      document.removeEventListener('click', onClick, true); document.removeEventListener('change', onChange, true);
      if (window.__chirpSpike === api) delete window.__chirpSpike;
    },
  };
  window.__chirpSpike = api;
  console.info('[chirp-spike] capture started');
})();
