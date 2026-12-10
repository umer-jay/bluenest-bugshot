# Native Close input evidence — 2026-12-10

The [hosted recurrence](../slack-mapping-api-2026-12-10/README.md) has no DOM-click marker despite
popup-closed/source-front stages. No causal product fix is established. This test-only step records
source/frame focus, visibility, enabled state, button rect and shadow-root center hit, plus trusted
pointer/mouse/click/focus events in the owned synthetic documents. No text, input values, URLs,
query strings, nonce, credentials or key events enter the JSON probe. It is never used on the retained
staging/customer profile. Application, Close click, host-removal and saved-draft assertions unchanged.

[Workspace types](types.txt) and [affected native case](native.txt) pass (2.7s case/3.1s total).
[Actual local input](native-input.json): source/frame focused, enabled button, center hits BUTTON,
trusted pointerdown/mousedown/pointerup/mouseup/click reaches Close at626,112. [Stage record](native-diagnostics.json)
shows host/session removed, draft preserved, source restored and browser/server closed. This validates
the probe on a successful input; it does not reproduce or resolve the intermittent CI failure.
The first event-only probe passed too; the second run verifies added failure trace lifecycle,
not repeated attempts to erase a failing result. No full-suite or runtime fix claimed.

![Actual credential-free local warning before Close.](pending-draft-navigation.png)

## Failure trace and cleanup validation

A Playwright trace starts immediately before this native Close action, retaining DOM/action/input
metadata without screenshot recording or source archives only when the case fails. Existing CI
uploads test-results for one day on failure, so no new workflow/grant is required. Raw trace DOM
snapshots are permitted only for this credential-free synthetic fixture, not live client profiles.

A temporary test-only throw immediately after the real native click forces the export branch;
[expected controlled failure](controlled-export.txt) is explicitly not a product failure. The throw
was removed. [ZIP validation/input point extraction](controlled-trace-check.json) confirms a valid
trace with the actual native input coordinates; [controlled cleanup](controlled-cleanup.json)
confirms browser/server closure. Trace export is nested in finally so its own failure cannot skip
browser cleanup. A timeout snapshot failure cannot replace the original detachment assertion error.
Passing traces are discarded. The controlled ZIP stays in ignored test-results, not release files.

Next inspect this evidence on a real recurrence to distinguish a wrong hit, lost browser-widget
input, or application handling. No retries, arbitrary sleeps, programmatic Close or relaxed
assertions were added. If CI passes, keep historical failure open rather than adding blind probes.
Other independent Phase1 integration may proceed while awaiting new causal evidence. Strict
Figma16,913 and full-flow speed remain failed; Slack inactive, collector OFF, Workers Free unchanged.
