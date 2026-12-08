# Measurement review — 2026-12-08

Latest: [REDESIGN-RESULTS.md](REDESIGN-RESULTS.md) records the implemented redesign and fixed run.
This review remains historical evidence.


**Recommendation: redesign the acceptance measurement; hold capture integration.** Stop using the
current segmented/coarse-clock p95 as the sole pass/fail signal. Do not relax the target or treat
this synthetic result as real-client acceptance. The collector is not rejected solely because of
previous coarse samples. Proceed with the independent video/upload spike while this remains open.

The review and fixed experiment are complete. Collector, production, manifest permissions/version,
deployed Worker and frozen SPEC are unchanged. Local/uncommitted on docs/notion-project-context,
based on d02a9c3. [Predeclared plan](MEASUREMENT-PLAN.md).

## What the previous metric means

`measure()` sums several separate performance.now intervals per invocation. It excludes native I/O
waits, but elapsed intervals can include preemption. Some wrapper bookkeeping, native call/Promise
attachment, timing-array/report/storage work and sensitive-page checks sit outside those intervals.
Nested measures avoid double counting, while failed-body work adds more separate segments.
It is neither complete wrapper overhead nor actual CPU time. Fine clocks do not fix those coverage
gaps. Native-vs-captured end-to-end wall time also includes scheduling and clone/stream costs and
cannot be relabeled CPU time.

[W3C High Resolution Time](https://www.w3.org/TR/hr-time/) specifies 100-µs resolution or coarser
without isolation, 5 µs or coarser with isolation, and permits implementation-defined coarsening and
jitter. The recorded live pages had 100-µs steps. Adding several quantized differences can change
p95 classifications near 200 µs; the error is not limited to a single endpoint pair's resolution.
The old prototype target is p95 <200 µs plus no visible slowdown. Frozen SPEC S-11.2 requires normal
site behavior/no visible slowdown, without specifying that numeric threshold. Neither is waived.

## Fixed calibration

Owned Chrome 158, isolated synthetic loopback page, measured clock step 5 µs. No external storefront
or actual fetch traffic. A diagnostic source generated from the unchanged collector measures each
interval once, then also floors those same endpoints to 100 µs at offsets 0/25/50/75 µs. Two rounds
of 200 successful GET and 200 failed string POST calls each: 800 captured calls total.

- Successful GET: four segments/request, fine p95 35/35 µs; coarse p95 100 µs at all four offsets.
- Failed string POST: twelve segments/request, fine p95 125/130 µs; coarse p95 200 µs at every offset.
  Between 30 and 46 of 200 calls per round/offset moved from fine <200 to coarse >=200 µs.
- All phases visible, zero caller errors, collector failures, pending work or active readers.

This demonstrates sensitivity, not that every previous 300–600 µs live sample was an artifact.
The fine reference is still elapsed time; diagnostic bookkeeping perturbs execution, and fixed
flooring does not reproduce the browser's actual jitter/coarsening. No corrected live p95 is inferred.

## Stronger complete-work experiment

A second test uses the **unmodified collector** with a synthetic fetch stub returning native
Response objects or rejecting. Request-object bodies are consumed by the stub. Payload is 823-byte
synthetic JSON with masking fields and 20 ordinary items; URLs have 20 ordinary query fields.
Four classes, 24 blocks/class, 100 calls/block = 9,600 calls, half native and half captured.
Each class has 12 pairs with six native/captured and six captured/native orders, deterministic.
Every block is retained. No discarded warmup or repeat-to-pass.

The complete block is timed with two endpoints. Caller responses are consumed, captured work is
flushed before the endpoint, and native calls bypass the wrapper. This amortizes endpoint precision
for **mean elapsed cost**, not per-request p95. Separate two-endpoint per-call measurements capture
time until fetch returns its Promise. Source/runtime args/report work and allocation boundaries
are described in the harness; the block includes workload setup while synchronous samples do not.

| Synthetic request class | Captured synchronous return p95, µs | Mean paired block-mean elapsed delta, µs/call | Range of paired deltas, µs/call |
|---|---|---|---|
| Successful GET |30|25.16|21.90–30.80|
| Failed string POST |35|137.25|115.80–193.45|
| Failed Request POST |60|216.40|198.35–248.20|
| Rejected string POST |30|41.82|36.85–54.35|

Native synchronous p95 was 5 µs for each class. Expected rejection counts match (100 per rejected
block in both modes, zero other caller errors). All blocks visible/isolated with 5-µs clock, no
collector failures, pending work or readers. Synchronous p95 includes the stub's native work and
is not a paired p95 delta. Block-mean deltas are not total per-request p95 or CPU estimates.
Failed Request body cloning/observation merits its own completion budget; low synchronous blocking
does not make that work free. No hardware/browser/client-general guarantee is inferred.

[All whole-work synchronous interval samples and blocks](results/measurement-review.json) remain local.
[Compact aggregate evidence](results/measurement-evidence.json) preserves every block with a sync
summary; [metadata](results/measurement-metadata.json) records hashes/provenance. A formatting-only
schema correction renamed segment-count fields that had inherited a microsecond suffix; values
were unchanged. No measured data or failed attempts were omitted.

## Review-ready next acceptance protocol

1. Lock the measurement contract before another live run: synchronous interception, completed
   asynchronous observation, reporting/persistence, and user-visible responsiveness are separate
   outputs. Specify whether the prototype 200-µs threshold covers synchronous or complete work;
   this clarification is a proposal, not an approved target change. S-11.2 remains mandatory.
2. Keep this balanced synthetic test as the reproducible control; include success, failure,
   Request streams and rejection, all blocks, sources, visibility, clock precision and error counts.
   Report full block means and synchronous distributions with their correct units. Do not certify
   a total per-request p95 from them. Add real body sizes/reader concurrency for the completion budget.
3. For client acceptance, predeclare balanced independent sessions/controls and a concrete latency
   margin before collecting data. Use the same verified user actions and cart field comparisons;
   record report/persistence and steady-state/startup work too. Compare paired sessions rather than
   one monotonically slower baseline/capture/capture/baseline sequence. If cart/error baseline or
   required phases fail, retain them and mark acceptance inconclusive. No approved latency margin
   or new live result is claimed in this review.
4. Use browser CPU sampling to diagnose hotspots in separate runs, not as a precise per-request p95.
   [CDP Profiler](https://chromedevtools.github.io/devtools-protocol/tot/Profiler/) accepts a sampling
   interval in microseconds; profiling adds its own effects. No extension debugger permission is
   requested. Production acceptance still requires normal client behavior under S-11.2.

This is a measurement-design recommendation, not product sign-off or a feature redesign. Prior
real-site results and historical cart uncertainty remain in [REQUEST-COST.md](REQUEST-COST.md) and
[BOUNDED-RESULTS.md](BOUNDED-RESULTS.md). Full restart/update/hostile-page/concurrency checks remain
outside this experiment. No collector correctness suite or service-worker inspection was rerun:
collector/worker/bridge hashes match preceding evidence. Owned browser closed, server stopped,
temporary profile removed. No commit or push requested.

Reproduce: start fixture-server.mjs and an owned disposable Chrome on port 18744 as in
[RUN.md](RUN.md), then run durable/measurement-review.mjs sequentially. It creates/closes only its
own fixture targets and exports synthetic timings/counts. It installs no extension or permissions.
