# Native hosted failure diagnostics — 2026-12-10

Hostedc32ec41 failed cancellation (scroll remained137) and pending navigation (timeout).
The newerb612dcc run passes those two checks and identity/popup width, but fails the existing
saved-editor errors assertion with `net::ERR_FILE_NOT_FOUND`. [Exact newer failure](hosted-b612dcc-failure.txt):
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48469998908
This changes the observed failure, not proof that either intermittent issue is fixed.

There were no saved run artifacts. Existing console assertion stores error text without asset location,
so the missing file cannot be identified from that log. No root cause is guessed or error ignored.

A credential-free native diagnostic helper now records console error location/line, failed resource
path/type/error code, stage markers and cleanup progress; it snapshots up to three owned fixture/
extension pages before closing. Local resource URLs omit query/fragment; blob IDs/other origins are
redacted. No request/response headers, bodies, auth, cookies or live credentials are collected.
Existing error arrays/assertions remain unchanged. Screenshots are diagnostics, not new product UI.

The affected capture and saved-editor tests record artifacts under test-results. CI uploads only
that directory on job failure, with one-day retention and a pinned official upload-artifactv6 commit
(read from the actions repository tag). Existing job permissions stay contents:read. No reruns,
blanket retries, timeout increases, baseline masks or exception suppression were introduced.
All contexts/servers/profiles still close via their existing finally path; markers distinguish a
browser/server cleanup stall from an earlier wait. No runtime/deploy/manifest/paid/production changes.

## Validation

The first scoped run passes13 native cases/49.1s with resource collection. After adding explicit
browser/server cleanup markers and final safe-origin formatting, the final modified helper passes
[2 affected native cases/12.3s](final-native.txt) and [workspace typecheck](typecheck.txt).
[Initial scoped log](initial-native.txt), [capture markers](capture-diagnostics.json), [saved-editor
markers](proof-diagnostics.json). The final capture record includes browser-closed/server-closed;
proof records browser-closed. Screenshots are generated under test-results before cleanup.
Count stays248; diagnostics do not add product coverage or establish a new full248 local run.

The workflow pin was resolved from the official actions/upload-artifactv6 tag through GitHub API.
Only credential-free test-results are eligible for failure-only upload, hidden files excluded by
platform default; no secrets/retained browser profile path is selected. This change is not a new
OAuth/extension permission or a paid upgrade. Hosted artifact delivery is unverified until the
updated workflow runs; do not claim already-recovered artifacts for past runs that saved none.
 This step
improves evidence for investigation; it does not claim to fix the hosted failures. Retained staging
profile and Notion were not used. Existing actual screenshots remain the product evidence.
