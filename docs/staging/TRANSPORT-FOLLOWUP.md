# Browser transport and callback follow-up — 2026-12-09

## Two independent failures

Private Chromium netlog locates the original -101 reset in the SSL handshake to the IPv6 edge,
before an HTTP request reaches the Worker. Curl returns200 over both IPv4 and IPv6, includingHTTP/2.
A disposable-browser-only resolver override to the current IPv4 edge makes the actual extension’s
health/start requests succeed and opens Notion. This is an isolated diagnostic workaround, not a
system DNS change, fixed production address, or resolution of general IPv6 compatibility.

The next real callback exposed a separate Worker configuration bug. The pinned compatibility date
requires `fetch_redirect_error` to accept redirect:error. Mocked providers never constructed an
actual Request and hid that failure. A real-workerd constructor regression reproduces it before the
fix and passes after enabling the flag in all staging/test configs. Strict redirect protection stays.
Safe server diagnostics record only callback phase and error name, never credentials or codes.
Fix committed4c0baa1 and deployed as0d04837d-c140-42da-aeca-f3c8673321c1.

## Verification and current gate

Full check passes83 tests/types/builds:10 root,20 extension,51 actual workerd/D1 and2 native
Chromium checks (2.7s). A real consent/callback under the fixed deployment issued a verifier-bound
handoff. A cross-browser diagnostic handoff did not complete because the browser error-page URL
lost the fragment; no session was fabricated or seeded to replace it.

The subsequent test stays entirely in the real extension’s native auth window. Umer signed in to
Notion there; page consent is the remaining interactive step. Select only the dedicated staging
parent and descendants. No card acceptance is claimed before actual capture/send and independent
verification. Raw native profiles/netlogs/tails stay private; the extension retains no synthetic session.

Cloudflare trace samples show auth/start3 ms CPU/176 ms wall and successful callback8 ms CPU/891 ms
wall. They are observations for these requests under Workers Free, not complete screenshot/video
cost/performance acceptance. No paid plan, R2, permission expansion or production change.

## Reproduce safely

Use `CHIRP_FORCE_IP=<current verified IPv4 edge>` only on the owned live diagnostic when this
network exhibits the IPv6 failure. `CHIRP_NETLOG=1` writes a private log in ignored secrets storage;
do not publish raw logs or depend on a fixed CDN address in product code.
`auth-inspect` returns labels/types, not input values. `auth-email` submits the explicitly selected
QA identity, and `auth-code` accepts a securely supplied one-time code with PTY echo disabled.
The user can sign in directly instead. Use `stop` to close the owned browser, fixture server and
remove the disposable profile. Keep native consent/card/CPU evidence distinct from local mocks.
