# Capture performance follow-up — 2026-12-08

**Latest follow-up:** [URL-FOLLOWUP.md](URL-FOLLOWUP.md) records 48/48 checks, the URL bottleneck
fix, real Pastael client checks and an extension navigation probe. This document preserves the
earlier performance run.

**Local cost improved; the overall capture gate remains open.** The final candidate passes 46/46
browser checks in normal and isolated Chrome pages. Public-theme probes completed, but Allbirds
recorded fetch p95 of 800–900 µs. These observations do not establish the under-200-µs or actual
client responsiveness gates. Nothing was promoted to the production extension.

## Changes and correctness

- Defer bounded immutable string request-body sanitization until a failed fetch/XHR needs it.
  Successful bodies remain absent from reports. Request-object streams still need an immediate
  bounded clone, so the caller cannot consume them before capture reads its own branch.
- Allocate one timeout per bounded clone read instead of a timer per chunk. Preserve the absolute
  deadline, 4 KiB byte limit, reader limit, caller stream and cancellation behavior.
- Correct the 192 KiB history cap to count UTF-8 bytes. The test exposed snapshots around 214 kB
  that fit the old character cap; the final fixture retained about 183 kB / six pages instead.
  This trades some history for the existing intended byte budget; it does not change the spec.
- Add three meaningful assertions: caller and masking behavior across response chunks, plus
  persistence bounded with multibyte text. All original 43 checks still pass.

Final evidence: [normal](results/fixture-performance-normal.json),
[isolated](results/fixture-performance-isolated.json), [source hashes](results/performance-run-metadata.json).
The isolated regression fetch/XHR p95 was 160/70 µs. Normal was 100/100 µs, at coarse timer resolution;
console has only five samples and is not a general performance claim.

## Workload comparison

[cost-benchmark.js](cost-benchmark.js) runs four separated request classes, 200 calls per class in
each before/after/after/before round: 3,200 calls total. Payload is 869 synthetic bytes. The archived
[before source](capture.before-performance.js) matches the pushed correctness-repaired version.
Each round gets fresh hooks/history. Native I/O waits are excluded from instrumented samples;
these are synchronous elapsed-time CPU proxies, so browser preemption can inflate them. Timer and
sampling bookkeeping remains excluded. Wall time includes I/O and flush. No arbitrary client claim
follows from this loopback workload.

| Instrumented fetch p95, µs | Before, two rounds | Candidate, two rounds |
|---|---|---|
| Successful string POST | 115 / 55 | 25 / 20 |
| Failed string POST | 160 / 100 | 105 / 85 |
| Failed Request-object POST | 135 / 135 | 140 / 110 |
| Failed GET | 60 / 60 | 60 / 50 |

[Final ABBA evidence](results/cost-abba.json) records visibility as visible throughout and an isolated
page. The local per-class p95 is below 200 µs in both candidate rounds. The strongest repeatable
improvement is the successful string POST; the other ranges overlap and do not prove every path
became faster. This is a local observation, not a cleared real-site gate.

Earlier observations are retained rather than discarded: [initial before](results/cost-before.json),
[initial after](results/cost-after-initial.json), [first ABBA with click-only history](results/cost-abba-click-history.json),
[body-history run in a background tab](results/cost-abba-background.json), and
[foreground body-history run before the byte-cap fix](results/cost-abba-foreground-before-byte-fix.json).
The background run recorded candidate failed-path p95 up to 855 µs. Its active tab was Dawn during
that run; final runs explicitly record visibility. Do not cherry-pick a favorable run or interpret
cross-run changes as pure code effects. Initial benchmark revisions did not record visibility.

## Report and storage cost

The final ABBA test also measures reporting with 300 events and synthetic pagehide serialization
with failed bodies in the most recent 60 events. Fifty report samples and twenty storage samples
are taken per round. Synthetic repeated pagehide calls measure growing history, not twenty actual
navigations. The byte budget eventually retains six candidate pages.

| Candidate operation | p95, two rounds |
|---|---|
| Current 300-event report | 0.510 / 0.560 ms |
| History serialization and sessionStorage write | 1.515 / 1.635 ms |
| Report with retained history | 1.145 / 1.180 ms |

These costs are separate from the per-request target. They cover this fixture, not maximum allowed
body/depth combinations or storage pressure on a client device. The background run took several
milliseconds. Future production export should avoid doing avoidable serialization in interaction
handlers and needs its own budget/checks.

## Paired public-theme probes

[Allbirds](results/allbirds-performance.json) and [Dawn](results/dawn-performance.json) were probed in
owned foreground Chrome tabs, using baseline/captured/captured/baseline order after page load.
Each phase used ten scripted native size/color control clicks and five read-only locale-aware
`cart.js` calls. These clicks exercised native handlers but were not trusted human input. Two
animation frames are a descriptive render proxy, **not INP**. No cart mutation, checkout or purchase
occurred; both initial cart line/quantity signatures were verified unchanged. Raw cart data,
request bodies, console text and event lists stayed in page memory and were not exported.

| Observation | Allbirds | Dawn |
|---|---|---|
| End-of-run observed scripts | 169 | 36 |
| Baseline two-frame medians, ms | 96.7 / 99.1 | 30.7 / 32.3 |
| Captured two-frame medians, ms | 92.6 / 99.8 | 32.4 / 32.1 |
| Captured fetch p95, µs | 900 / 800 | 200 / 100 |
| Capture observer failures | 0 / 0 | 0 / 0 |
| Cart reads successful; original cart unchanged | Yes | Yes |

Both paths completed; these small noisy samples neither establish no slowdown nor attribute theme
long tasks or network variability to capture. Allbirds already had long tasks in baseline phases.
Its 100-µs clock and summing several timed stages limit precision, but the higher recorded cost must
remain an open issue. Resource counts at the end include test activity and buffer limits; they are
not initial page-load totals. Neither store is a BlueNest client.

These probes and the real navigation probe used the candidate immediately before the one-line
UTF-8 storage-cap fix; metadata records that exact hash. The cap path is covered by the final
46-check suites and final ABBA run. No repeated public-store run was needed for that storage-only
change. Shopify reference: [locale-aware Ajax requests](https://shopify.dev/docs/api/ajax).

## Navigation and next work

A [real same-origin document navigation](results/navigation-performance.json) persisted one masked
page and no synthetic secret. The new document had no hook until manual reinjection, after which
history reported two pages. This validates actual pagehide persistence, **not automatic extension
injection**. The current research harness has no manifest or navigation wiring; the intended v2
injection/consent lifecycle still needs implementation and testing within existing permissions.
Do not add broad permissions just to make a spike pass.

Next: isolate Allbirds Request-clone/URL-masking cost with stage-level profiling, validate trusted
interaction behavior on the actual heavy client theme, and build the smallest extension lifecycle
probe. Keep the overall capture gate unchecked. Video/multipart upload remains a separate spike.
No production reload/service-worker validation applies to these disposable scripts; no production
extension files, permissions, Worker, version, signed-off SPEC, commit or push changed in this task.
