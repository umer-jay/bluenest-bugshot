# Request-cost follow-up — 2026-12-08

Latest: [MEASUREMENT-REVIEW.md](MEASUREMENT-REVIEW.md) audits this metric and proposes stronger
acceptance measurement. This report preserves the preceding optimization and raw outcomes.


**One narrow optimization verified; capture readiness remains no-go.** Fixed verification does
not demonstrate a broad request-cost reduction or strict real-site target compliance. Local,
uncommitted research on docs/notion-project-context, based on d02a9c3. Production, permissions,
version, deployed Worker and signed-off SPEC unchanged.

## Profile and chosen change

[Plan declared before changes](REQUEST-COST-PLAN.md). A fresh owned Chrome158 profile ran the
unchanged collector with nested diagnostic wrappers on Allbirds, twelve trusted size clicks per
phase, baseline/captured/captured/baseline. The [diagnostic run](results/request-profile-allbirds.json)
completed with unchanged cart and zero observer failures. It is not the final performance run.

The first captured diagnostic snapshot records requestInfo inclusive time about 9.5 ms over 58 calls,
URL inclusive 10.4 ms/exclusive 5.7 ms over 123 calls, text exclusive 3.3 ms and queryValue exclusive 0.9 ms.
Body/clone work is smaller. URL processing is the largest measured exclusive helper contributor.
These counters include report/Resource Timing sanitization, not only intercepted requests; later
snapshots can accumulate on the same document. Nested wrappers and coarse 100-µs clocks perturb the
measurement. Do not sum inclusive stages or treat them as precise per-request costs.

Two query-rebuild alternatives were rejected: array construction and manual encoding were slower
than existing URLSearchParams.append in a seven-batch synthetic experiment. Duplicate/punctuation
parity passed, but neither alternative entered the collector. [Recorded experiment](results/query-rebuild-experiment.json).

The retained change skips reading/parsing location.href as a redundant base for absolute HTTP URLs
with an explicit nonempty authority. Relative, ambiguous, whitespace/backslash authority and other
scheme inputs keep the existing base path. All sanitization still runs: credential/fragment removal,
path masking and query name/value masking, including duplicates. No URL cache or extra retention.
A constructor-only synthetic probe records median about 0.94 µs with base versus 0.36 µs without it;
it excludes the new classification regex and full sanitizer, uses ordered versions, and does not
establish a request-level benefit. [Probe](results/url-construction-experiment.json).

## Fixed verification

- Collector fixtures: **59/59 normal and 59/59 isolated**, including absolute-query masking/duplicates
  and protocol-relative resolution. [Normal](results/fixture-request-cost-normal.json),
  [isolated](results/fixture-request-cost-isolated.json).
- [Parser parity](results/request-url-parity.json):185 synthetic inputs,120 selected by the fast
  path, two bases each, zero mismatches. Finite corpus, not a universal proof.
- [Lifecycle](results/request-lifecycle.json):24/24, no worker error reports or final console errors.
- [Earliest requests](results/request-earliest.json):six assertions pass,20/20 failed requests
  masked and10/10 first console messages; stop/unconsented boundaries pass.

Local before/after uses absolute URLs with 20 extra synthetic query fields, two rounds of 300 native
and 300 captured calls per class/round, isolated visible page, 5-µs clock. Versions ran before then
after; order was not reversed. Every sample retained, zero observer failures/pending/readers.

| Request class | Before p95 µs, rounds1/2 | After p95 µs, rounds1/2 |
|---|---|---|
| Successful string POST |45/45|50/45|
| Failed string POST |120/115|125/115|
| Failed Request POST |150/155|140/140|
| Failed GET |75/75|75/75|

[Before](results/request-local-before.json),[after](results/request-local-after.json). Results are
mixed; no broad speedup or causal percentage claimed. The metric is finalized instrumented
synchronous elapsed work excluding native I/O waits, with timer/preemption/bookkeeping limits.
An initial benchmark-expression syntax error occurred before measured calls; it was corrected and
[retained as setup evidence](results/request-local-setup-error.json), not discarded performance data.

## Final live attempts

[Pastael](results/request-live-pastael.json) completed all four 12-click phases, 48 trusted selections,
with unchanged cart and zero observer failures. Visible throughout, 100-µs clock step. Captured fetch
p95 is 600/400 µs from 13/16 samples; this does not clear the strict prototype p95 <200 µs target.
Two-frame medians are 28.6/28.5 ms baseline and 28.8/28.6 ms captured. Small samples and two-frame
measurements are not INP or a universal no-harm guarantee. Rejection signals occur in both modes
(baseline 10/12, captured 12/11); their cause is not established here.

[Allbirds final attempt](results/request-live-allbirds.json) timed out in Runtime.evaluate before
any phase was exported. Its cart baseline had been read, but no completed phase or final cart
check is available. Do not substitute the instrumented pre-change diagnostic or prior-turn run for
current optimized-build Allbirds performance. The fixed budget is exhausted; no selective rerun.
The preceding cart nonreproduction and historical unexplained mismatch remain in
[BOUNDED-RESULTS.md](BOUNDED-RESULTS.md).

## Decision

The narrow redundant-base change is safe in the recorded checks and improves construction in
isolation, but its full-workload benefit is limited/mixed. It does not solve the live timing gate.
Keep capture integration blocked; no target or signed-off SPEC requirement was relaxed. Further
work needs a materially different cost/measurement hypothesis or explicit prototype-target decision
while preserving SPEC S-11.2. Do not repeat unchanged sequences until a passing result appears.
Video/multipart upload is a separate remaining spike before Phase 0. Full restart, extension update,
hostile-page and concurrency stress remain unverified.

[Metadata](results/request-cost-metadata.json) records exact sources/builds and retained variants;
[aggregate evidence](results/request-cost-evidence.json) contains only timing/count/equality data,
not raw client bodies, logs or cart contents. Prior collector, fixture and profiler sources are
archived. Owned Chrome closed, fixture server stopped, temporary profile/builds removed.
No commit or push requested this turn; work remains local/uncommitted.

Reproduce using durable/build.mjs in an owned disposable Chrome as in [RUN.md](RUN.md). Diagnostic
source is emitted by profile-source.py. Local measurements use CHIRP_LOCAL_ABSOLUTE=1 and
CHIRP_LOCAL_QUERY=20; CHIRP_MEASUREMENT_OUTPUT selects distinct result files. Run suites and live
sessions sequentially; do not benchmark during other fixtures.
Shopify reference: [locale-aware Ajax reads](https://shopify.dev/docs/api/ajax).
