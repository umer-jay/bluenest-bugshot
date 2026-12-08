# Measurement redesign implemented — 2026-12-08

**Implementation and the fixed verification attempt are finished. Acceptance: Inconclusive.**
The new runner refuses a pass because required client sessions/baselines are incomplete and the
original 200-µs target's scope remains unresolved. No target, SPEC requirement or production behavior
was changed. This completes the authorized measurement-redesign slice, not capture acceptance.
Local/uncommitted on docs/notion-project-context, based on d02a9c3.

## What changed

- [Metric contract](durable/measurement-contract.json) freezes separate synchronous return,
  completed-block elapsed, residual observer flush, report, persistence and page-update outputs.
  It explicitly keeps the legacy 200-µs mapping unresolved. Batch means cannot certify request p95.
- [Result schema](durable/measurement-result.schema.json) plus [semantic validator](durable/measurement-decision.mjs)
  reject missing/timeout blocks, wrong counts, caller-data changes, leaked masking fields, undrained
  readers, incomplete sessions and invalid cart baselines. Repeated captured caller corruption with
  matched native controls yields Redesign; unsupported/incomplete evidence yields Inconclusive.
- [Matrix runner](durable/redesign-matrix.mjs),[isolated browser helper](durable/redesign-browser.mjs)
  and[client pilot](durable/redesign-pilot.mjs) collect data before separate [report generation](durable/measurement-report.mjs).
  Collector/worker/bridge sources match the prior verified build. No extension was installed:
  fixture and client measurement directly injects the collector in owned isolated contexts.
  Extension-worker/grant/startup behavior is therefore not reverified by this pilot.

The final structural/semantic validator was strengthened while raw collection ran, without changing
contract thresholds or collector code. The collection-time decision helper is archived; the separate
final assessment is canonical. Cached assessments in raw files remain historical. One initial
control-expression syntax error was saved before any matrix block; correction preceded the fixed
run. No measured matrix block or failed client session was replaced.

## Runner validation and fixed matrix

**9/9 automated decision/schema tests and 6/6 browser fault controls pass.** Controls cover delayed
observation, delayed reporting, native rejection identity, unreadable clone bodies, missing blocks
and timeout blocks. Delayed observers raise completion/flush cost while caller data remains intact;
report delay appears in its own metric. A failed clone read produces a bounded omission and drains.

Seven prescribed cases × 24 balanced blocks × 100 calls = **16,800 synthetic calls**. Each case has
12 pairs in balanced order; all 168 blocks are retained. All caller bodies/error identities match,
synthetic masking checks pass, observer failures are zero and readers/pending work drain to zero.
Isolated visible fixture pages have measured 5-µs clock steps. The stream getReader/cancel peak probe
adds harness overhead; these elapsed results are synthetic and not CPU or per-request total p95.

| Case | Mean paired completed-block delta, µs/call | Peak readers |
|---|---|---|
| Successful GET |25.65|0|
| Failed string POST |129.44|1|
| Failed Request POST |197.74|2|
| Rejected string POST |40.96|0|
| Over-cap body |93.89|1|
| Eight concurrent failed Requests |173.82|13|
| Reader saturation |122.65|16|

Every captured over-cap block records body-limit omission. Every captured saturation block records
reader-limit omission; observed peak stays at the existing 16-reader cap. Caller payloads are
unchanged. Concurrent blocks include caller/stream waits and cannot be compared as CPU estimates.

Report and real snapshot persistence each have 24 samples at empty/full retained-event buffers,
**96 separate probes**. Persistence invokes actual collector pagehide handling on the synthetic
fixture. Report and persistence costs are not folded into request timing. Their p95 elapsed costs
are 760/420 µs for empty report/persistence and 475/625 µs for full report/persistence. These small
samples include allocation/warmup effects, and do not establish that empty is intrinsically slower.
Per-probe next-frame timing and byte sizes are retained. Persisted byte sizes stay below the cap.

## Balanced client pilot

**All 16 planned attempts ran; 10 completed and 6 remained incomplete.** Each uses a new isolated
browser context, requested 1280×900 viewport, fixed native/captured pair order, 24 trusted selections,
initial/final read-only cart checks, an explicit report probe and actual navigation persistence.
No authored cart writes, add-to-cart, purchases or checkout. No raw cart values, bodies or logs are
exported. Browser contexts isolate session storage/cookies, not machine/process scheduling.

- Pastael: 7/8 sessions complete, each with 24 verified selections and unchanged cart fields. One
  native session times out during DOM readiness, retained with no replacement. Rejection counts
  vary across modes, so the error baseline is not clean. No field-INP or causal speedup claim.
- Allbirds: 3/8 sessions complete, each with 24 verified selections. Five sessions are blocked by
  occluded controls in both modes; no DOM edits or repeated sessions were used to bypass them.
  Preflight freezes two available sizes, 8.5/9, rather than the older 9/10 workload, whose second size
  was unavailable. Older timings are not directly compared.
- **All completed Allbirds sessions retain identical item keys/quantities, but note equality fails
  in all three; attributes also differ in both completed native sessions.** Captured attributes
  match in its completed session. This classifies non-item drift in this run and demonstrates that
  it occurs without the collector too. It does not establish the site's internal cause or retroactively
  explain the earlier private snapshot. None of these Allbirds sessions supplies an unchanged-cart
  baseline for acceptance.

Total 240 verified selections. Only 7 sessions satisfy all structural/behavior checks (the completed
Pastael sessions); no store has all four valid pairs. The predeclared seeded, pair-level bootstrap
screen therefore returns Inconclusive for both stores without calculating a convenient partial
confidence bound. The 8-ms screen remains an engineering pilot screen, not product sign-off.

Live reporting measures an actual collector report in captured sessions and a labeled no-report
baseline natively. Persistence brackets actual pagehide during navigation to robots.txt, then
reads timing metadata at the same origin. The bracket may include other site listeners and uses
coarse page clocks; it is not pure collector CPU. No fake pagehide was dispatched into a storefront.
The legacy segmented statistic is retained in earlier evidence, not exported anew by these runners.

## Decision and next work

[Final machine assessment](results/redesign-assessment.json): **Inconclusive, integrationAllowed=false**.
There is no matrix evidence requiring a collector redesign. Do not call the collector accepted,
claim that coarse samples were corrected, or certify S-11.2 from this limited pilot.

The redesigned measurement infrastructure is usable. To close capture acceptance, explicitly settle
what the original 200-µs target covers, and establish reliable page controls/cart/error baselines
under a new bounded setup-fix plan. Do not rerun the unchanged pilot until it happens to pass.
Video/upload may now proceed as the next independent research task; production integration remains
held. Full restart, extension update, hostile-page and concurrency lifecycle stress remain separate.

## Evidence and reproduction

[Raw matrix](results/redesign-matrix.json),[raw combined pilot](results/redesign-result.json),
[final assessment](results/redesign-assessment.json),[metadata](results/redesign-metadata.json) and
[compact all-block evidence](results/redesign-evidence.json). Raw synchronous intervals remain local;
compact evidence preserves every block with a timing summary. Metadata records source/data hashes,
source variants, preserved setup error and collection/reporting differences.

Start an owned disposable Chrome on port 18744 and fixture-server.mjs as in [RUN.md](RUN.md), then run
sequentially:

```sh
node --test spikes/capture/durable/measurement-decision.test.mjs
node spikes/capture/durable/redesign-matrix.mjs
node spikes/capture/durable/redesign-pilot.mjs
node spikes/capture/durable/measurement-report.mjs
```

The pilot requires the matrix artifact and matching collector hash. Keep data artifacts before
report generation. Do not benchmark concurrently. Operators own/close only their Chrome profile;
never pass a team debugger port. The owned browser/server/profile were cleaned up for this run.
Prior 59/59 collector, 24 lifecycle and six earliest assertions were not rerun because those sources
are unchanged. There is no new service-worker console claim. No commit/push requested.

Shopify reference: [locale-aware Ajax cart reads](https://shopify.dev/docs/api/ajax/reference/cart).
