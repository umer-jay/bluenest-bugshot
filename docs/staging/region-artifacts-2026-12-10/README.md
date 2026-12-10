# Exact region failure artifacts — 2026-12-10

## Why

The earlier local DPR1/zoom1 exact crop failure lacked its raw baseline and actual crop. Later passes
cannot explain it. Capture-only native tests now save the raw viewport, independently cropped
expected PNG, actual stored PNG, dimensions, differing expected pixel count, and first differing
pixel’s crop coordinates and exact RGBA values when pixels or dimensions differ. No images are
changed, masked, rescaled or tolerated; existing exact dimension/row assertions remain in place.
Extra actual pixels are diagnosed by dimensionsMatch=false, separately from differingExpectedPixels.

Only owned synthetic fixture pixels are recorded. No real browser profile, page data, credentials
or Notion content is read. Files go to each test’s region-comparison directory under test-results;
existing failure-only CI upload already includes them with one-day retention, no workflow change.

![Actual current DPR1/zoom1 native fixture after capture and close.](native-fixture.png)

This is a passing fixture illustration, not a new reproduction or fabricated error screenshot.

## Verification

- [Workspace type checks](types.txt) pass.
- [Four native region cases](native.txt) pass in 10.1 s: DPR1/zoom1 and DPR2/zoom1.25,
  with and without a real stable scrollbar gutter. No comparison directory is created on success.
- [Controlled diagnostic probe](diagnostic-probe.txt): identical PNGs create no files; one modified
  red channel at crop (1,0) reports exactly one changed pixel and correct RGBA; all four lossless
  artifacts round-trip; a dimension-only mismatch is retained too. Probe uses generated 4x4/2x2
  PNGs and removes its temporary outputs. This verifies diagnostics, not the historic crop cause.
- [Native context record](native-diagnostics.json) confirms browser/server closure.
- [Previous fix hosted check](previous-hosted.json): 7604313 full check and staging template dry-run
  pass: https://github.com/umer-jay/bluenest-bugshot/actions/runs/48475349271 . No deployment occurred.

No new full 248-case run for this test-only diagnostic change; the prior runtime fix has full local
and hosted checks. Current total remains 248. The region intermittent cause remains unresolved,
as do strict Figma 16,913 pixels and full-flow speed. No repeated runs to fish for a green result,
assertion relaxation, retry, timeout increase, permission/reference/version/billing/Worker change.
Next inspect the next hosted result; diagnose raw PNGs if the original failure recurs.
