# Native transport follow-up — 2026-12-10

Two sequential cold browser launches reuse the dedicated staging profile with normal DNS,
HTTP/2 and QUIC. Neither needs the IPv4 workaround. No new reports, uploads, user-data/schema/mapping
edits, consent, permissions, deployment, paid or production change.

## What the browser actually used

| Sample | Health | Authenticated output | Real owned schema read | Observed transport |
|---|---:|---:|---:|---|
| [First](first.json) |200 /172ms|200 /251ms|Compatible /1,957ms|IPv6; health HTTP/2, output/broker HTTP/3|
| [Second](second.json) |200 /39ms|200 /243ms|Compatible /1,006ms|IPv6; all observed requests HTTP/3|

These are native wall times, not Worker CPU. The broker request is200 in both samples. Each
native origin-less GET /auth/session correctly returns403 ORIGIN_DENIED; that guard is unchanged.
Both samples have0captured extension errors and close their owned browser while retaining login.

The observer attaches CDP Network to the extension service worker before the bounded fetches.
It selects only known staging paths, method, status, protocol, remote address/port, cache/connection
flags and network error enums. It never persists raw CDP events, request/response headers, bodies,
query strings, bearer tokens or Notion provider URLs. No production debugger permission is added;
this is the external native test driver. Known public CDN addresses are observations, not fixed
product endpoints. The diagnostic can also record net::ERR_* when a failure occurs.

## What remains unresolved

The previous [intermittent TypeError](../network-check-2026-12-10/README.md) did not reproduce in
these2instrumented samples. No failure code was captured, so no new root cause or transport fix
is claimed. The earlier [private netlog investigation](../TRANSPORT-FOLLOWUP.md) located a TLS reset
to IPv6 in a different run; these successful IPv6 observations do not erase that evidence.
Instrumentation may affect timing. These samples establish successful IPv6/h2/h3 reads now,
not general IPv6 reliability, cold OAuth, media upload or ordinary-network send acceptance.
The raw report's earlier conservative no-family-proof limit predates the added address observer;
actual address/protocol observations are retained here without a broad reliability claim.

Next: one owned native screenshot-to-Notion send with the normal network, preserved earlier drafts,
actual screenshot/sent views and independent provider receipt/download hashes. Keep exact Figma
matching open at16,913pixels; no masking/tolerance/reference change.

No UI was changed in this nonvisual diagnostic, so existing actual editor screenshots remain current.
Node syntax/diff checks pass and both native probes exit0. Full product regressions were not repeated
because only the diagnostic observer changed. Run the helper with a fresh CHIRP_NETWORK_DIR per
attempt to preserve earlier reports. No persistent product/browser network setting was changed.
