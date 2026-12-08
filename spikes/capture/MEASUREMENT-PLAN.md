# Measurement review plan — 2026-12-08

No collector optimization or threshold change. No live-store repeat. Owned Chrome and synthetic
loopback fixture only. Current collector source stays unchanged.

1. Audit what the existing segmented elapsed metric includes/excludes. Verify web clock rules
   against W3C and distinguish prototype p95 target from frozen SPEC S-11.2.
2. One calibration: same measured intervals on an isolated page (observed5-µs step), additionally
   floor-quantized to100 µs at four offsets (0/25/50/75 µs). Two rounds of200 calls for successful
   GET and failed string POST, with synthetic response stub/no network. Export aggregate fine/coarse
   p95, segment counts and per-call threshold crossing counts. Model sensitivity only: actual
   browser coarsening/jitter and diagnostic overhead differ.
3. Stronger complete-work test: unmodified collector, synthetic native-fetch stub,24 balanced
   blocks/class,100 calls/block, alternating native/captured then captured/native. Measure an entire
   block with two timestamps; consume caller responses and flush capture work before ending captured
   blocks. Collect per-call synchronous wrapper-return intervals too. Fixed four request classes:
   successful GET, failed string POST, failed Request POST, rejected string POST. Native class error
   counts must match captured; captured failures/pending/readers must be zero. Retain every block.
   Report batch mean deltas/distribution and synchronous p95 separately. Batch means are not a
   per-request total p95; end-to-end elapsed is not CPU time. Stub excludes real network/theme work.
4. Make a proceed-or-redesign recommendation for measurement with explicit acceptance limits.
   Do not clear the200-µs p95 or S-11.2 merely because a fixture/batch mean passes. No re-run to pass.
   Preserve prior real-site failures and historical cart uncertainty. Video/upload is independent.
