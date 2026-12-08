# Bounded capture result — 2026-12-08

Latest: [REQUEST-COST.md](REQUEST-COST.md) records the next targeted optimization and verification.
This report preserves the preceding bounded checks.


**Capture readiness: no-go.** The fixed Allbirds run does not clear the strict prototype p95
<200 µs target. The cart mismatch was not reproduced; its historical cause remains unknown.
The authorized bounded checks are finished, rather than looping until a passing sample appears.
No production integration or change to the frozen SPEC is authorized by these results.

## What ran

[Predeclared plan](BOUNDED-PLAN.md). Same collector as PROFILE-FOLLOWUP.md, fresh owned Chrome
158 profile, existing permission subset, no declared hosts. Research harness additions only.
No cart writes, add-to-cart, checkout or purchases. Only aggregate timings and cart equality flags
leave the page. Native country confirmation settled before Allbirds measurements.

[Cart diagnostic](results/bounded-cart.json): the initial native cart read timed out at 15 seconds;
the allowed second attempt succeeded. Four phases, baseline/captured/captured/baseline, each with
two trusted size clicks. Eight subsequent reads (saved native fetch and current fetch per phase)
all succeeded without retry. Items (keys/quantities), attributes and note equal the initial and
previous snapshot on every read. Raw and canonical attribute equality, attribute key order and
note type equality all pass. This run shows neither cart mutation nor a JSON-order artifact.
It cannot reconstruct the earlier private snapshot, clear that earlier mismatch, or establish
absence of a rare collector effect. No cart values were exported.

[Allbirds performance](results/bounded-cost-allbirds.json): four phases with twelve trusted size
selections each, one read-only cart call per phase. Every click/selection and cart read succeeded;
final cart matches. Visible throughout; measured clock step **100 µs** in every phase. No observed
page error/rejection signals and zero collector failures in captured phases.

| Metric | Baseline 1 | Captured 1 | Captured 2 | Baseline 2 |
|---|---|---|---|---|
| Two-frame median, ms | 55.0 | 122.8 | 131.1 | 126.3 |
| Fetch samples | — | 66 | 62 | — |
| Fetch p95, µs | — | 300 | 300 | — |
| XHR samples | — | 11 | 12 | — |
| XHR p95, µs | — | 200 | 300 | — |

The collector metric is finalized instrumented synchronous elapsed work, a CPU proxy excluding
native I/O waits but including bounded body processing; timer and bookkeeping limitations apply.
The clock step is half the target, and sums of coarse elapsed intervals can distort small costs.
More samples improve on the previous 21/22 fetch observations but do not repair timer precision.
Recorded p95 >=200 µs does not pass the strict <200 target. This is evidence of failure to clear
the target, not a precise estimate of actual CPU work on all clients.

Two-frame timing is not INP. The last baseline remains near the captured phases and much slower
than the first baseline; time-dependent site/browser work is a confounder. Do not causally assign
that drift to capture or claim the site is unaffected. This controlled sequence also does not
verify every shopping action or SPEC S-11.2 on the heaviest client theme.

[Pastael performance attempt](results/bounded-cost-pastael.json) timed out at page readiness,
before any phase/cart baseline was measured. No current Pastael performance conclusion is added.
The failure is retained, not replaced by a convenient rerun or mislabeled as a collector failure.
Its prior measured results remain in [PROFILE-FOLLOWUP.md](PROFILE-FOLLOWUP.md).

## Decision and remaining work

The two scheduled checks have a recorded outcome: cart drift not reproduced, performance target
not cleared. Keep capture integration blocked. Further work should have an explicit engineering
hypothesis and fixed budget: improve cost/measurement precision or decide formally whether the
prototype target is appropriate. A target decision must preserve SPEC S-11.2's normal-behavior/no-
visible-slowdown requirement; no threshold was changed here. Do not repeat this workload unchanged
in search of a pass. Retain historical cart drift as an unresolved risk requiring diagnosis if it
recurs; use field-level equality in future checks.

Video/multipart upload is still an independent spike before Phase 0. Full browser restart,
extension reload/update, hostile-page and concurrency stress remain unverified. Previously passed
57/57 collector checks per fixture, 24 lifecycle checks and six earliest-request assertions were
not rerun because collector/worker/bridge sources did not change. Their source hashes match the
preceding report. A new final service-worker console inspection was not performed in these live
runs; the prior lifecycle run is the console evidence, not a claim about this run.

[Metadata](results/bounded-metadata.json) and [aggregate evidence](results/bounded-evidence.json)
include source/build hashes, raw aggregate outcomes and limits. Closed the owned browser and
removed its disposable profile/build; no team Chrome session or production extension was changed.
Docs/Notion updated. Work remains local/uncommitted on docs/notion-project-context; d02a9c3 is
still the last pushed commit.

Reproduce: build with durable/build.mjs for the two approved origins, launch an owned disposable
profile on port 18744 as in [RUN.md](RUN.md), run durable/bounded-cart.mjs, then sequential
CHIRP_MEASUREMENT_OUTPUT-selected durable/bounded-cost.mjs runs for pastael and allbirds. Preserve
failed attempts. Never run two research sessions in the same profile concurrently.
Shopify reference: [locale-aware Ajax cart reads](https://shopify.dev/docs/api/ajax/reference/cart).
