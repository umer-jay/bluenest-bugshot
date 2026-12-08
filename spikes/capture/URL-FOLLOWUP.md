# URL profiling and real-client navigation — 2026-12-08

**Latest:** [LIFECYCLE.md](LIFECYCLE.md) records the subsequent persistent-worker/BFCache build and
54-check suites. This document preserves the prior source and real-client measurements.

**48/48 regression checks pass in normal and isolated Chrome.** URL masking was the dominant
Allbirds cost. The normal candidate now records fetch p95 of 300–400 µs there, down from the earlier
800–900 µs observations, but still above the strict under-200-µs target. Basic extension navigation
and trusted variant interaction were also tested on the user-provided BlueNest client, Pastael.
The overall capture gate remains open; these are research results, not production integration.

## Profile and change

The diagnostic [source generator](profile-source.py) wraps URL, body, metadata and clone work and
exports only call counts and inclusive/exclusive elapsed-time sums. Nested stages subtract child
cost. It perturbs the measured code and uses a coarse page clock, so it identifies expensive stages;
it is not the final target measurement. Raw storefront bodies, console text and event lists were
not exported.

- [Before diagnostic](results/allbirds-stages-before.json): URL work about 34.7/35.3 ms per phase;
  cloning about 0.7/0.4 ms. URL work dominates the measured stages.
- [After diagnostic](results/allbirds-stages-after.json): URL work about 14.6/13.9 ms per phase.
  These are separate noisy runs, not matched CPU profiles or proof of a precise percentage gain.
- The old URL-bound `searchParams.set()` serializes the whole query for every parameter. The
  candidate constructs a detached sanitized query and assigns it once. Empty credentials/hash and
  unchanged path setters are skipped. Duplicate keys are preserved, and query names are masked too.
- Ordinary string query values bypass unnecessary WeakSet/object-budget allocation; nested JSON
  retains the full structured sanitization path. This additional allocation change does not have a
  separately established performance gain.
- Two added assertions cover duplicate query values and query-name/value privacy. All previous
  46 assertions still pass. [Normal](results/fixture-url-normal.json) and
  [isolated](results/fixture-url-isolated.json) runs each pass 48/48. Final isolated fetch p95 is
  195 µs; normal is 200 µs. The console sample remains too small for a general claim.

The archived [before source](capture.before-url.js) preserves the exact prior candidate. Final
source hashes and per-run provenance are in [metadata](results/url-run-metadata.json). Earlier
correctness and performance evidence remains unchanged and is linked through [PERFORMANCE.md](PERFORMANCE.md).

## Normal public-theme measurement

[Final Allbirds run](results/allbirds-url-fixed.json) uses the normal candidate without diagnostic
wrappers: two capture phases report 400/300 µs fetch p95, 68/64 fetch samples, no capture failures,
and unchanged cart line signatures. Read-only cart requests and native size selections completed.
The earlier [single-serialization run](results/allbirds-url-single-serialization.json) also reported
400/300 µs. Do not infer every request is faster or use the coarse summed timings as exact CPU cost.
The theme's substantial baseline work and network variation remain confounders.

## Actual client: Pastael

Umer supplied `https://pastael.co.uk/products/compressible-packing-cubes?variant=51117423788363`.
Shopify identifies the live theme as `Pastael/bfcm-2026-staging`, Dawn schema 16.0.0. The homepage
had 121 observed script resources. This is an actual client candidate with substantial script load;
it does not establish which theme is the heaviest across BlueNest's portfolio.

[Paired client probe](results/pastael-url-fixed.json): baseline/captured/captured/baseline, ten color
selections and five read-only locale-aware cart requests per phase, visible throughout. It requeries
current controls after theme markup replacement and clicks their visible labels. Selected radio
state was confirmed 10/10 in every phase; cart lines, attributes and note were unchanged. No add to
cart, checkout or purchase occurred.

| Observation | Baseline phases | Captured phases |
|---|---|---|
| Through-two-frame median, ms | 29.9 / 31.4 | 29.1 / 28.7 |
| Unhandled rejection signals | 8 / 9 | 10 / 7 |
| Cart reads successful | 5/5 / 5/5 | 5/5 / 5/5 |
| Capture fetch p95, µs | Not applicable | 1000 / 200 |
| Captured fetch samples | Not applicable | 14 / 26 |
| Capture observer failures | Not applicable | 0 / 0 |

With fourteen requests the first p95 is simply the maximum; these small samples do not establish a
stable client p95. Some cart wall times took seconds in both modes. Scripted two-frame values are
not trusted-input INP, and no no-slowdown or under-200-µs client gate is cleared. Rejections occurred
without capture too; they are not established capture regressions or confirmed human-facing bugs.

A [fresh-page real mouse smoke check](results/pastael-trusted-smoke.json), on the exact supplied
product link, changed one color with capture off and one with it on. In both modes a trusted label
and input click were observed, selected variant changed, Add to Cart stayed enabled, and no rejection
signal occurred. Capture reported zero observer failures and no pending work. This did not reproduce
the scripted sequence's rejection signals. It is two functional interactions, not a field INP study.

The [exploratory client run](results/pastael-exploratory.json) is retained with its limitation: old
radio references detached during theme updates, so it cannot establish control behavior. That
finding prompted requerying live controls rather than treating detached checkbox changes as success.

## Real extension lifecycle probe

[Probe source](lifecycle-probe.js), generated with [the builder](build-lifecycle-probe.py), was run
in the existing Chirp service-worker DevTools. The builder embeds a static `chrome.scripting`
MAIN-world function; no string eval, DOM script bridge, new extension, manifest edit, new permission,
auth read or production file change is required for the injection itself. Existing `activeTab`
access was granted through the real capture shortcut. Probe session state lives in
`chrome.storage.session`; runtime listeners and the temporary record were removed on stop.

- [Loopback evidence](results/extension-lifecycle.json): start injection succeeds; same-origin
  navigation changes document ID, restores capture, retains two sanitized pages and observes a
  new-page failed request without exporting its synthetic secret. On navigation from 127.0.0.1 to
  localhost, the controller refuses reinjection and a separate native scripting attempt is denied.
  Stop succeeds; checked worker console has zero errors.
- [Client evidence](results/pastael-lifecycle.json): a native homepage product link navigates to the
  Pastael product. Extension injection succeeds at both loading and complete on the same new
  document ID. Capture is installed, history reports two pages, and 43 events are present on the
  new page without pending readers/timing. The probe then stops successfully.

This is an extension API feasibility test, not the final v2 lifecycle implementation. A DevTools-
installed listener disappears when the worker restarts. Worker termination/restart, BFCache,
reliable earliest-request coverage and a complete consent/stop flow remain unverified. Do not
interpret the loading event as guaranteed document_start coverage.

Chrome's [activeTab documentation](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
describes same-origin access retention and revocation on a different origin; the
[scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting) documents MAIN
functions and temporary host access. Shopify's [Ajax API](https://shopify.dev/docs/api/ajax) describes
locale-aware cart reads. Those capabilities were checked against the browser observations above.

## Remaining work

1. Keep the performance gate open. Use representative stage-level profiling and a measurement
   method that accounts for coarse timer error; do not sample until a favorable p95 appears.
2. Implement the smallest durable extension lifecycle slice, then test worker restart, BFCache,
   consent/stop and earliest-request behavior. Existing API feasibility is now established.
3. Resolve whether scripted client rejection signals are test-sequence artifacts or a storefront
   issue before broad QA conclusions. Expand trusted interaction checks with an explicit budget.
4. Run the separate video/multipart-upload spike before Phase 0, as BUILD.md requires.

No signed-off SPEC, production version, deployment or permissions changed. New work remains
uncommitted and unpushed on `docs/notion-project-context`.
