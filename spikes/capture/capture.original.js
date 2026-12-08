// THROWAWAY SPIKE (docs/SPEC.md S-5.4, S-5.5, S-5.6, S-11.2). Runs in the page's MAIN world.
// Answers three questions:
//   1. Does patching console/fetch/XHR break or slow the page? (overhead per call, page errors)
//   2. How much of Resource Timing (requests before Chirp opened) is usable? (status coverage)
//   3. Does the masking approach catch common personal-data fields?
(() => {
  if (window.__chirpSpike) return; // already running on this page

  const t0 = performance.now();
  const events = [];
  const overhead = { fetch: [], xhr: [], console: [] }; // microseconds of our own sync work
  const now = () => performance.now();
  const rel = () => Math.round(now() - t0);
  const BODY_CAP = 4096;
  const MASK_KEY = /(e-?mail|phone|tel|address|addr|street|zip|postcode|password|passwd|pwd|token|secret|auth|card|cc-?num|cvv|cvc|iban)/i;
  const MASK_VALUE_EMAIL = /[^\s@"]+@[^\s@"]+\.[^\s@"]+/g;

  function maskBody(text) {
    if (typeof text !== "string" || !text) return text ?? "";
    let out = text;
    try {
      const obj = JSON.parse(text);
      const walk = (v) => {
        if (Array.isArray(v)) return v.map(walk);
        if (v && typeof v === "object") {
          const o = {};
          for (const [k, val] of Object.entries(v)) o[k] = MASK_KEY.test(k) ? "████" : walk(val);
          return o;
        }
        return v;
      };
      out = JSON.stringify(walk(obj));
    } catch {
      // not JSON: mask form-encoded keys and any email-looking values
      out = out.replace(/([?&]|^)([^=&]+)=([^&]*)/g, (m, p, k, v) => (MASK_KEY.test(decodeURIComponent(k)) ? `${p}${k}=████` : m));
    }
    out = out.replace(MASK_VALUE_EMAIL, "████");
    return out.length > BODY_CAP ? out.slice(0, BODY_CAP) + "…[cut]" : out;
  }

  const isSensitivePage = /\/(checkout|checkouts|account)(\/|$)/i.test(location.pathname);

  // ---- console + errors ----
  for (const level of ["log", "info", "warn", "error", "debug"]) {
    const orig = console[level];
    console[level] = function (...args) {
      const s = now();
      try {
        events.push({
          t: rel(), kind: "console", level,
          message: args.map((a) => { try { return typeof a === "string" ? a : JSON.stringify(a); } catch { return String(a); } }).join(" ").slice(0, 2000),
          stack: level === "error" ? (new Error().stack || "").split("\n").slice(2, 8).join("\n") : undefined,
        });
      } catch {}
      overhead.console.push((now() - s) * 1000);
      return orig.apply(this, args);
    };
  }
  window.addEventListener("error", (e) => events.push({ t: rel(), kind: "console", level: "error", message: e.message, source: `${e.filename}:${e.lineno}:${e.colno}`, stack: e.error?.stack }));
  window.addEventListener("unhandledrejection", (e) => events.push({ t: rel(), kind: "console", level: "error", message: "Unhandled rejection: " + String(e.reason?.message ?? e.reason), stack: e.reason?.stack }));

  // ---- fetch ----
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    const s = now();
    const method = (init?.method || input?.method || "GET").toUpperCase();
    const url = typeof input === "string" ? input : input?.url || String(input);
    const reqBody = typeof init?.body === "string" ? init.body : "";
    const started = now();
    overhead.fetch.push((now() - s) * 1000);
    return origFetch.apply(this, arguments).then(
      (res) => {
        const s2 = now();
        const ev = { t: rel(), kind: "request", via: "fetch", method, url, status: res.status, durationMs: Math.round(now() - started) };
        events.push(ev);
        if (!res.ok && !isSensitivePage) {
          ev.requestBody = maskBody(reqBody);
          res.clone().text().then((b) => (ev.responseBody = maskBody(b))).catch(() => {});
        }
        overhead.fetch.push((now() - s2) * 1000);
        return res;
      },
      (err) => {
        events.push({ t: rel(), kind: "request", via: "fetch", method, url, status: 0, error: String(err), durationMs: Math.round(now() - started) });
        throw err;
      }
    );
  };

  // ---- XHR ----
  const XO = XMLHttpRequest.prototype.open;
  const XS = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__chirp = { method: String(method).toUpperCase(), url: String(url) };
    return XO.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const s = now();
    const meta = this.__chirp || {};
    const started = now();
    this.addEventListener("loadend", () => {
      const s2 = now();
      const ev = { t: rel(), kind: "request", via: "xhr", method: meta.method, url: meta.url, status: this.status, durationMs: Math.round(now() - started) };
      if ((this.status === 0 || this.status >= 400) && !isSensitivePage) {
        ev.requestBody = maskBody(typeof body === "string" ? body : "");
        try { ev.responseBody = maskBody(typeof this.response === "string" ? this.response : this.responseText); } catch {}
      }
      events.push(ev);
      overhead.xhr.push((now() - s2) * 1000);
    });
    overhead.xhr.push((now() - s) * 1000);
    return XS.apply(this, arguments);
  };

  // ---- actions ----
  const selectorOf = (el) => {
    if (!el || el.nodeType !== 1) return "";
    if (el.id) return `${el.tagName.toLowerCase()}#${el.id}`;
    const cls = [...el.classList].slice(0, 2).join(".");
    return el.tagName.toLowerCase() + (cls ? "." + cls : "");
  };
  document.addEventListener("click", (e) => events.push({ t: rel(), kind: "click", target: selectorOf(e.target) }), true);
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (!el || !("value" in el)) return;
    events.push({ t: rel(), kind: "input", target: selectorOf(el), name: el.name || "", value: `████ (${String(el.value).length} chars)` });
  }, true);

  // ---- report ----
  const stats = (arr) => {
    if (!arr.length) return { calls: 0 };
    const s = [...arr].sort((a, b) => a - b);
    const p = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
    return { calls: s.length, avgUs: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1), p95Us: +p(0.95).toFixed(1), maxUs: +s[s.length - 1].toFixed(1) };
  };

  const PAGES_KEY = "__chirpSpikePages";
  const savedPages = () => { try { return JSON.parse(sessionStorage.getItem(PAGES_KEY) || "[]"); } catch { return []; } };

  function pageReport() {
    {
      const res = performance.getEntriesByType("resource");
      const before = res.filter((r) => r.startTime < t0);
      const hasStatus = (r) => typeof r.responseStatus === "number" && r.responseStatus > 0;
      const fetchXhrBefore = before.filter((r) => r.initiatorType === "fetch" || r.initiatorType === "xmlhttprequest");
      const counts = {};
      for (const e of events) counts[e.kind + (e.level ? ":" + e.level : "")] = (counts[e.kind + (e.level ? ":" + e.level : "")] || 0) + 1;
      return {
        page: location.href,
        shopify: window.Shopify ? { theme: window.Shopify.theme?.name, themeId: window.Shopify.theme?.id, shop: window.Shopify.shop } : null,
        sensitivePage: isSensitivePage,
        capturedForMs: Math.round(now() - t0),
        counts,
        failedRequests: events.filter((e) => e.kind === "request" && (e.status === 0 || e.status >= 400)).length,
        overhead: { fetch: stats(overhead.fetch), xhr: stats(overhead.xhr), console: stats(overhead.console) },
        resourceTiming: {
          total: res.length,
          beforeChirpOpened: before.length,
          beforeWithStatus: before.filter(hasStatus).length,
          beforeFetchXhr: fetchXhrBefore.length,
          beforeFetchXhrWithStatus: fetchXhrBefore.filter(hasStatus).length,
          beforeFailed: before.filter((r) => hasStatus(r) && r.responseStatus >= 400).map((r) => ({ url: r.name, status: r.responseStatus, type: r.initiatorType })),
          bufferFullRisk: res.length >= 250 ? "yes (default buffer is 250 entries; older ones may be dropped)" : "no",
        },
        events,
      };
    }
  }

  // Shopify navigates with full page loads; save this page's results before it goes away.
  window.addEventListener("pagehide", () => {
    try {
      const r = pageReport();
      r.events = r.events.slice(-300); // keep sessionStorage small
      sessionStorage.setItem(PAGES_KEY, JSON.stringify([...savedPages(), r].slice(-20)));
    } catch {}
  });

  const sumStats = (list) => {
    const calls = list.reduce((a, s) => a + (s.calls || 0), 0);
    if (!calls) return { calls: 0 };
    return {
      calls,
      avgUs: +(list.reduce((a, s) => a + (s.avgUs || 0) * (s.calls || 0), 0) / calls).toFixed(1),
      worstPageP95Us: Math.max(...list.map((s) => s.p95Us || 0)),
      maxUs: Math.max(...list.map((s) => s.maxUs || 0)),
    };
  };

  window.__chirpSpike = {
    report() {
      const pages = [...savedPages(), pageReport()];
      const counts = {};
      for (const p of pages) for (const [k, v] of Object.entries(p.counts)) counts[k] = (counts[k] || 0) + v;
      const first = pages[0];
      return {
        summary: {
          pagesCaptured: pages.length,
          pages: pages.map((p) => p.page),
          shopify: pages.find((p) => p.shopify)?.shopify || null,
          capturedForMs: pages.reduce((a, p) => a + p.capturedForMs, 0),
          counts,
          failedRequests: pages.reduce((a, p) => a + p.failedRequests, 0),
          overhead: {
            fetch: sumStats(pages.map((p) => p.overhead.fetch)),
            xhr: sumStats(pages.map((p) => p.overhead.xhr)),
            console: sumStats(pages.map((p) => p.overhead.console)),
          },
          resourceTimingOnFirstPage: first.resourceTiming,
        },
        pages,
      };
    },
    clear() { sessionStorage.removeItem(PAGES_KEY); },
  };
  console.info("[chirp-spike] capture started on", location.pathname);
})();
