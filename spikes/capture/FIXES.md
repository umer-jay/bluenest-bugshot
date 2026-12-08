# Capture fixes and verification — 2026-12-08

**Latest follow-up:** [LIFECYCLE.md](LIFECYCLE.md) records the persistent worker/BFCache checks;
[URL-FOLLOWUP.md](URL-FOLLOWUP.md) records 48/48 checks, URL cost reductions,
Pastael client checks and basic extension navigation. [PERFORMANCE.md](PERFORMANCE.md) preserves the
intermediate performance work. The report below preserves the earlier 43-check repair run; the
overall gate remains open.

**Correctness repairs are verified: 43/43 browser checks pass in both normal and cross-origin-isolated
Chrome pages.** The original thirteen assertions now all pass. The overall capture gate stays open:
the isolated fetch p95 is 200 µs, which does not beat the under-200-µs target, and no BlueNest client
responsiveness or intended extension-injection lifecycle was validated in this repair run.

The [original no-go report](RESULTS.md) and [original capture script](capture.original.js) remain as
baseline evidence. The repaired working copy is [capture.js](capture.js). Nothing in the production
extension, manifest permissions, Worker deployment or frozen SPEC changed.

## Repairs

- Structured redaction handles nested JSON strings without damaging escaping. It masks sensitive
  keys, email/phone/card patterns, credentials, bearer/JWT strings, URL query values and nested URL
  JSON. Console objects are read without invoking accessors or toJSON. Unknown, malformed, oversized
  or unsupported body data is omitted with a reason instead of exporting an unsafe prefix.
- Capture exceptions are contained. HTTP errors remain resolved Responses; caller response bodies
  and original rejection reasons are preserved. Failed Request-object POSTs and aborted requests
  retain masked request bodies without consuming the caller's stream.
- Request/response clones are read with a 4 KiB limit, a configured 1-second deadline and a 16-reader
  concurrency limit. Reads include a deadline check after resuming, since background timers can be
  delayed. The original response stays readable; cancelling capture does not await/cancel the caller.
- Sensitive-page status is checked at request start, completion and body assignment. SPA navigation
  into account/checkout paths suppresses bodies.
- XHR metadata uses a WeakMap. DONE is observed before load/loadend callbacks can reuse an XHR; a
  successful reopen explicitly closes an old request if Chrome silently resets it. Invalid sends
  and synchronous/binary XHR behavior are preserved, without duplicate completion records.
- Bounded, versioned history contains sanitized records. Legacy unredacted history is discarded;
  reports return copies. `stop()` removes listeners and restores only this harness's own hooks.
  Retained wrapper references bypass capture after stop, and in-flight caller streams still finish.
- Timing now records one finalized sample per observed invocation, summing instrumented capture CPU
  across sync and async stages without nested double counting. It includes clone/read/decode/mask
  work and scheduling, excludes native network waits, and reports pending work. Timer/sampling
  bookkeeping and report/storage work are separate. Redaction regexes/codecs are reused; plain JSON
  avoids console-object descriptor copies.

These checks establish behavior for the fixtures, not universal PII detection, arbitrary hostile
page objects, every locale's address formats or production readiness. Omission/truncation policy and
remaining v2 privacy acceptance checks need review before rollout.

## Browser regression evidence

| Run | Result | Evidence |
|---|---|---|
| Original prototype, original 13 checks | 4 pass, 9 fail | [Original report](results/fixture-original.json) |
| Repaired prototype, same 13 checks | 13 pass, 0 fail | First 13 assertions in each fixed report |
| Expanded suite, normal Chrome page | 43 pass, 0 fail | [Fixed report](results/fixture-fixed.json) |
| Expanded suite, isolated local page | 43 pass, 0 fail | [Isolated report](results/fixture-fixed-isolated.json) |

The expanded suite adds caller body/error identity, nested URL secrets, console getters/cycles,
error messages/sources, binary/synchronous/reopened/overlapping XHR, oversized and slow bodies,
checkout navigation, idempotent injection, redacted persistence, legacy history, finalized timing
samples, teardown and cached wrappers. Both saved reports have no pending timing work or active
readers at the measurement snapshot. The later teardown phase also verifies reader drainage.

Reproduce with [RUN.md](RUN.md). Source hashes are in [run metadata](results/fixed-run-metadata.json).
The original checkout's untracked spike remains untouched; only this branch's research copy changed.

## Timing observations and limits

| Instrumented CPU p95 | Normal page | Isolated local page |
|---|---|---|
| Observed smallest clock step | 100 µs | 5 µs |
| fetch, mixed regression workload | 500 µs | 200 µs |
| XHR, mixed regression workload | 200 µs | 100 µs |
| console, five invocations | 100 µs | 205 µs |

The normal page's 100-µs clock is coarse relative to this target. Summing multiple stages magnifies
quantization noise. The isolated fixture supplies a finer reference, but does not reproduce a client
page's environment. The console sample is too small for a general p95 claim. Averages/maxima and
sample counts are preserved in the JSON; none of these observations clears the client gate.

The [paired local run](results/paired-fixed.json) alternates 100 native and 100 captured success
requests. Native/captured median wall time was 0.6/0.7 ms; p95 was 2.2/1.8 ms; median paired difference
was +0.1 ms. This contains loopback/network/scheduling noise and does not prove capture is faster
from the lower captured p95. Failed-body and teardown paths are exercised by the regression runs.

## Remaining work

1. Profile and reduce failed-body fetch capture cost; demonstrate p95 strictly below the target with
   sufficient resolution and a representative workload. Do not relabel 200 µs as under 200 µs.
2. Measure report/storage work and paired native/captured responsiveness on the actual heavy client
   theme and a second theme. The earlier public-store smoke evidence applies to the original copy;
   it is not a validation of this repaired build on client storefronts.
3. Validate the intended extension MAIN-world injection/navigation lifecycle without broad new
   permissions, and finish the remaining SPEC capture/privacy checks. A manual bridge is not that test.
4. Run the separate video/upload spike, then proceed according to BUILD.md. No production feature
   or permission change is approved by these local research results.
