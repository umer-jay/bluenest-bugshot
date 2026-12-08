# Document-start coverage and current performance — 2026-12-08

Latest: [PROFILE-FOLLOWUP.md](PROFILE-FOLLOWUP.md) completes the reference sequence and records
a narrow URL optimization. This report preserves the preceding run and its limitations.


**The research build now captures the controlled first-script fetch/XHR requests, masked failed
bodies and console messages, including after worker termination. Performance is not cleared.**
The current fixed local workload is below 200 µs p95 per class; Pastael's smaller real-site samples
are not. The overall capture spike remains open. No production files or permissions changed.

## Earliest requests: measured gap and fix

The [fixture](fixture-server.mjs) starts one failed fetch, one failed XHR and a console message in
its first inline script. Five navigations use a warm worker; five forcibly terminate the worker
before navigation. The browser action grants actual temporary access. No debugger permission or
all-sites host permission is declared.

| Ten navigation samples, 20 requests | Prior onUpdated approach | Document-start build |
|---|---|---|
| First-script requests intercepted | 0/20 | 20/20 |
| Failed response bodies available and masked | 0/20 | 20/20 |
| First-script console message observed | 0/10 | 10/10 |
| Resource Timing URL/status metadata available | 20/20 | 20/20 |

[Before](results/earliest-coverage-before.json) and [final evidence](results/earliest-coverage.json).
The six final assertions also check that an unconsented tab has no collector, Stop unregisters
session scripts, and a stopped document's first script has no collector. This is controlled Chrome
158 evidence, not a guarantee across all browser versions, frames or timing races.

The native API accepted `registerContentScripts` under the existing activeTab grant and ran a MAIN
marker at `document_start` before the first inline script. The marker did not run in an unconsented
tab. The worker now registers packaged MAIN/isolated entry scripts for the approved session origin;
they use that tab's existing page-session epoch. Registration finishes before initial capture is
reported active. Stop, origin revocation and tab close unregister those scripts. Registration does
not give a new tab consent. No permission was added to the production or research manifests.

The default build still allows only loopback. Explicit builder arguments can enable the previously
user-approved Pastael and Allbirds origins for these tests; no other origins are accepted. Browser
permission checks and per-tab consent still apply. Multi-tab/concurrent start-stop stress and
hostile-page mutation of the research lease remain outside the validated scope.

## Worker-message cancellation fix

The [intermediate run](results/earliest-coverage-dynamic-initial.json) missed two cold-worker pages.
A [diagnostic run](results/earliest-coverage-transport-race.json) proved that document-start scripts
ran, but a pending pageshow message cancelled by worker termination had cleared the page lease.
The bridge had treated a transport interruption as revoked consent.

The bridge now retries transport errors up to three attempts with short bounded delays. An explicit
denial still stops immediately; failed retries fail closed. Cached pages remain paused while consent
is checked. Epoch checks prevent an old stop response from stopping a new session. The unfavorable
runs are retained, rather than selecting only a favorable sample.

[Current lifecycle checks](results/lifecycle-coverage.json): **24/24 pass**, including worker death,
real BFCache restoration, origin/stop cleanup and removal of dynamic registrations on Stop and tab
close. Final worker console and worker error reports are clean. The same collector also passes
**54/54** in [normal](results/fixture-coverage-normal.json) and
[isolated](results/fixture-coverage-isolated.json) fixtures. Its source is unchanged from d02a9c3;
the changes are registration, bridge transport handling and research fixtures/runners.

## Fixed local performance workload

[Runner](durable/local-cost.mjs) and [evidence](results/current-local-cost.json). Two fixed rounds
per class; 300 native and 300 captured requests alternate order in each round: 2,400 calls per mode.
The 869-byte payload is synthetic. The isolated page was visible and the observed clock step 5 µs
in every block. All 300 captured calls are retained per class, including startup effects.

| Instrumented fetch p95, µs | Round 1 | Round 2 |
|---|---|---|
| Successful string POST | 20 | 20 |
| Failed string POST | 105 | 95 |
| Failed Request-object POST | 130 | 120 |
| Failed GET | 75 | 85 |

All blocks have zero observer failures, pending work and active readers at the snapshot. The timing
is a synchronous elapsed-time CPU proxy, sensitive to preemption; native I/O waits and timer/sample
bookkeeping are excluded. Captured wall times include waiting for capture flush, while native wall
times do not. This is not a claim about every client request or a whole-browser CPU budget.

## Current Pastael client check and incomplete reference run

[Client evidence](results/current-client-cost.json) contains a completed Pastael sequence. Its overall
`complete` flag is false because the planned Allbirds reference sequence did not complete. Pastael
used the user-provided packing-cubes product, a fresh profile, the actual research extension action,
and six trusted mouse color clicks plus three read-only cart calls per phase in baseline/captured/
captured/baseline order. All selections and cart reads succeeded; cart lines, attributes and note
were unchanged. No add-to-cart, purchase or checkout occurred.

| Pastael observation | Baseline phases | Captured phases |
|---|---|---|
| Through-two-frame median, ms | 27.9 / 27.7 | 26.6 / 25.0 |
| Trusted color selections | 6/6 / 6/6 | 6/6 / 6/6 |
| Unhandled rejection signals | 4 / 6 | 6 / 4 |
| Recorded fetch p95, µs | Not applicable | 400 / 1300 |
| Captured fetch samples | Not applicable | 12 / 18 |

These tiny p95 samples are maxima, with coarse 100-µs clock behavior and noisy page work. They do not
demonstrate the strict under-200-µs real-site target. Two-frame measurements are not INP and do not
prove capture makes the site faster. Rejections occur in both modes and are not attributed to the
collector. The current run does not establish a clean client error baseline.

The [first Pastael attempt](results/client-cost-aborted.json) was blocked by a timed popup in its
last baseline phase. The corrected runner resolves live controls and only dismisses a visible native
Close control, saving each completed phase. Allbirds additionally displayed a country prompt; its
native default-US confirmation was investigated, but a subsequent browser evaluation timed out
before any full phase was exported. No current-build Allbirds performance result is claimed, and
older Allbirds measurements are not substituted. These UI/network failures are not proof of capture
breakage. A second-store responsiveness comparison remains incomplete.

## Decision and next work

**Do not close the overall capture gate.** Controlled first-script coverage is now demonstrated
without broader permissions. Fixed local cost passes the prototype target, but current real-client
performance is not cleared and the reference sequence is incomplete. Use a bounded measurement/
profiling plan to distinguish timer noise, startup cost and URL/body work before another change.
Do not silently relax the target or sample until a passing p95 appears. The signed-off SPEC is
unchanged; this finding does not authorize production integration.

The separate video/multipart-upload spike is still pending. Source hashes and run provenance are
in [metadata](results/coverage-run-metadata.json). Historical lifecycle evidence remains in
[LIFECYCLE.md](LIFECYCLE.md). Reproduction: build with `durable/build.mjs`, launch an owned disposable
profile as described there, then run `durable/coverage.mjs`, `durable/local-cost.mjs` and
`durable/client-cost.mjs` sequentially. Do not run two test sessions against the same profile.

Chrome references: [dynamic content scripts and document_start](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)
and [scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting).
Shopify reference: [locale-aware Ajax cart reads](https://shopify.dev/docs/api/ajax).
