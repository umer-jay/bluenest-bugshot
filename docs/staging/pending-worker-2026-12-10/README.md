# Pending destination after worker restart — 2026-12-10

This covers a lifecycle point not established by the earlier during-capture watchdog or
already-configured editor send checks. Capture on an unmapped synthetic page, leave destination
unselected, close Chirp, stop the real extension service worker using CDP, then reopen on the same tab.

![Actual pending destination screen after the worker restarts.](pending-destination-recovered.png)

CDP reports activated/running, then stopped after stopWorker, then activated/running after toolbar
reopening. The exact saved snapshot before/after is equal: report ID/request, full PNG base64 and
requiresDestination=true. The native pending heading appears with no source-mismatch warning.
The harness refuses all Notion calls; no provider write/card occurs. Capture bytes are kept, not
replaced by a new report. Same-tab worker recovery only, not browser-crash/restart or tab-ID recovery.

## Driver correction and validation

[Initial driver attempt](initial-driver-assumption.txt) times out after the UI already reopened.
[Its diagnostics](initial-driver-diagnostics.json) prove stopped and pending heading ready.
The driver wrongly required a distinct Playwright Worker wrapper; Chrome can restart execution
behind the same wrapper. Replaced that assumption with actual CDP stopped/running observations,
then read the saved data from the current extension worker. No application/timeout/retry change.

[Final workspace types](types.txt) and [one new native case](native.txt) pass, 2.6 seconds total
(case 2.3 s). [Final diagnostics](native-diagnostics.json) record stop/restart/same-capture recovery,
zero errors and browser/server closure. One case added: total 249 (44 root / 84 extension /
103 Worker / 18 native); no new full 249-case run claimed. Latest earlier
[c98222f full 248/dry-run](previous-hosted.json) passes:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48479993044 .

No real retained profile/draft/account/Notion card touched, no new permissions, paid upgrade,
reference/version change, deploy or collector. Earlier intermittent region/cancel/navigation failures
remain unresolved despite later passes. Figma 16,913 pixels and speed/beta/release gates remain open.
Next inspect hosted validation of this new case; do not rerun existing actual successful receipts.
