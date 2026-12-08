# Capture profile and reference follow-up

Latest: [BOUNDED-RESULTS.md](BOUNDED-RESULTS.md) records the completed fixed follow-up and no-go.
This report preserves the preceding optimization/reference run.


Recorded 2026-12-08. Local, uncommitted research on `docs/notion-project-context`, based on
`d02a9c3`. **Overall capture gate stays open.** The reference sequence now completes, but real-site
performance is not cleared and Allbirds has unexplained cart-signature drift. No production,
permission, manifest version, Worker deployment or signed-off SPEC change.

## Profile and narrow optimization

The diagnostic [Pastael run](results/pastael-profile-before.json) completed four trusted-input
phases. Its two captured phases recorded 8/11 fetch samples. URL work accounted for about
1000/300 µs total across 15/17 calls, requestInfo exclusive time 200/200 µs, and safeMessage
700/500 µs. No measured body/clone stages ran. These instrumented aggregates suggest URL and
error handling are worth examining; they do not explain every live-page outlier. Instrumentation
itself changes timings and coarse clocks/preemption limit attribution.

`capture.js` now directly resolves short, unambiguous ASCII root paths such as `/cart.js`.
The shortcut excludes query strings, percent encodings, credentials, digits, protocol-relative
paths, dot segments and secret-like prefixes. All other values keep the existing URL sanitizer.
There is no cache or extra retention of page data. Added regressions cover the normal path,
dot-segment normalization and JWT-like path masking. The prior collector/harness are preserved as
`capture.before-root-path.js` and `fixture-checks.before-root-path.js`.

A fixed two-round isolated fixture ran 300 native and 300 captured calls per request class per
round. Each call was retained; versions ran before then after, without reversing version order.
The metric below is instrumented synchronous elapsed work, a CPU proxy affected by preemption;
it excludes native waits and is not total request wall time.

| Request class | Before p95, µs (rounds 1/2) | After p95, µs (rounds 1/2) |
|---|---|---|
| Successful string POST | 15 / 15 | 10 / 10 |
| Failed string POST | 90 / 90 | 90 / 95 |
| Failed Request POST | 125 / 115 | 120 / 115 |
| Failed GET | 65 / 45 | 45 / 45 |

[Before](results/root-local-before.json), [after](results/root-local-after.json). All captured
blocks have zero observer failures, pending samples and active readers. The small successful-path
improvement does not establish that this change fixes millisecond real-site outliers. Absolute
Request URLs do not use the shortcut. No causal percentage or universal speedup is claimed.

## Reference setup and completed comparison

The Allbirds country dialog's actual native Confirm control replaces the incorrect marketing-text
selector. Confirmation navigates: the driver now waits for a new time origin, Shopify readiness,
and the actual navigation loader. A CDP command timeout longer than the page AbortSignal allows
network timeouts to be reported honestly. The final fixed comparison makes one read-only cart
request per six-click phase (`CHIRP_CART_EVERY=6`) and exports only cart equality booleans.

[Final comparison](results/root-reference-comparison.json): baseline/captured/captured/baseline,
six trusted native variant selections per phase on each store, visible tabs, no cart writes,
purchases or checkout. The supplied Pastael variant URL and the public Allbirds Tree Runner page
were used. All requested selections and phase cart reads succeeded. `complete` means the planned
sequence and final cart check ran; it does not mean the store passed.

| Observation | Pastael | Allbirds |
|---|---|---|
| Baseline two-frame medians, ms | 27.9 / 28.1 | 50.2 / 53.8 |
| Captured two-frame medians, ms | 28.4 / 28.6 | 63.8 / 58.2 |
| Captured fetch p95, µs | 500 / 300 (n=9/6) | 200 / 300 (n=22/21) |
| Captured XHR p95, µs | No samples | 400 / 300 (n=19/6) |
| Observer failures | 0 | 0 |
| Cart signature vs initial | All phases/final match | First baseline matches; later phases/final differ |

These are small, coarse-clock samples; the p95 can be the maximum. Two-frame timing is not INP,
and Allbirds captured medians are higher. Neither result proves a general responsiveness effect.
Pastael unhandled rejection signals occur in both modes (baseline 4/6, captured 6/6); Allbirds has
none in these phases. These signals are not confirmed user-visible bugs.

**Allbirds cart drift remains unexplained.** It begins in the captured sequence and persists in
the final baseline. That does not establish its cause or exclude a collector effect. The signature
compares line keys/quantities, attributes and note; no cart values were exported. A separate
[field diagnostic](results/allbirds-cart-state.json) timed out on its initial cart read, before
any diagnostic phase. It cannot classify the earlier difference. Do not claim unchanged cart,
automatic attribution drift, or a clean no-harm pass for Allbirds.

The earlier [post-change attempt](results/root-client-after.json) retains its Pastael final-cart
TimeoutError and incomplete comparison. It is not replaced or silently excluded by the completed
lower-traffic run. The diagnostic and historical runs remain separate evidence.

## Correctness, provenance and next decision

- [Normal](results/fixture-root-path-normal.json) and [isolated](results/fixture-root-path-isolated.json)
  collector fixtures: **57/57 each**.
- [Lifecycle](results/lifecycle-root-path.json): **24/24**, no final worker console/errors reported.
- [Earliest requests](results/earliest-root-path.json): **6/6 assertions**, 20/20 requests with masked
  failed bodies and 10/10 first console messages, including terminated workers. Stop/unconsented
  boundaries pass. Controlled coverage is not a universal guarantee.

[Metadata](results/profile-run-metadata.json) records hashes, variants and limits.
[Evidence bundle](results/profile-evidence.json) contains the aggregate JSON; no raw client bodies,
logs or cart contents. The owned browser/profile/builds and fixture server were cleaned up.
Preceding [COVERAGE.md](COVERAGE.md) and its metadata remain historical evidence.

The prototype's strict p95 <200 µs target is not met by the live-site measurements. SPEC S-11.2
also requires normal behavior/no visible slowdown; neither condition is waived. Do not close the
gate or repeat until a convenient sample passes. The next bounded task is a no-write Allbirds cart
field-equality reproduction with reliable reads and a predeclared, timer-aware performance plan.
If measurement cannot resolve the target, record a no-go or seek an explicit target decision;
do not quietly relax it. Full restart, extension update, hostile-page and concurrency stress also
remain unverified. Video/multipart upload remains a separate prerequisite before Phase 0.

Reproduce using `durable/build.mjs`, then sequential `durable/regression.mjs`, `durable/check.mjs`,
`durable/coverage.mjs`, `durable/local-cost.mjs` and `durable/client-cost.mjs` in an owned disposable
Chrome profile (see [RUN.md](RUN.md)). `CHIRP_MEASUREMENT_OUTPUT` preserves distinct result files;
`CHIRP_LOCAL_PLAIN=1` selects root-path workloads. `CHIRP_RESEARCH_CAPTURE_SOURCE` selects the archived
collector or generated diagnostic source. Never run two sessions in the same profile concurrently.
Shopify uses [locale-aware Ajax cart reads](https://shopify.dev/docs/api/ajax).
