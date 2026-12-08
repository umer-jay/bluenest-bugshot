# Bounded capture checks — 2026-12-08

Declared before running. Existing collector unchanged. Owned disposable Chrome profile, existing
permissions, public reference stores; no add-to-cart, writes, purchase or checkout.

1. Allbirds: settle native country confirmation/navigation, up to three initial cart reads
   (15-second abort each), then baseline/captured/captured/baseline. Two trusted size changes per
   phase; read via saved native fetch and current fetch once each. At most one retry for a failed
   phase read. Export only field equality/type/order booleans, response status and durations; keep
   snapshots in page memory. Compare both original JSON order and canonical object-key order.
   Save partial results on errors. Do not infer the earlier private snapshot from a new run.
2. Performance: one fixed four-phase run per store, twelve trusted variant clicks per phase,
   one read-only cart call per phase. Measure page clock step, visibility, native selections,
   two-frame timing, collector synchronous elapsed work and failures. No repeat to obtain a pass.
   Keep every completed phase and failed read. Test each store independently.
3. Decision: p95 >=200 µs does not clear the strict prototype target. Coarse clock/small samples
   cannot establish compliance, or causally assign UI slowdown. Record no-go/inconclusive rather
   than relaxing the target. No collector optimization is planned from this test alone.

A nonreproduction cannot explain the earlier cart mismatch. Canonical equality with raw-order
inequality identifies a signature-order artifact only for the measured snapshots. Full restart,
extension update, hostile-page/concurrency stress and video/upload remain separate.
