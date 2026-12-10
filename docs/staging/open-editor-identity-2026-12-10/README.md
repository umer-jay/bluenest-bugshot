# Open saved editor identity boundary — 2026-12-10

The earlier native identity test refused toolbar opening for another person/workspace. This extends
the existing saved-editor native proof at a different boundary: after fields, annotations, redacted
outputs and three attachments are already loaded, change the connected person, workspace or remove
the connection, then attempt submission through the real form/background handler.

![Actual wrong-person refusal in the native editor; all content is synthetic.](open-editor-person-refused.png)

[Wrong workspace](open-editor-workspace-refused.png) and
[disconnected](open-editor-disconnected-refused.png) each show the same required reconnect guidance.
For each variant the saved-state snapshot remains equal (request/report ID, revision,
annotations, fields, attachments, source/annotated/protected-original hashes and source bytes).
No staging/Notion request occurs during refusal; upload and card-creation counters remain zero.
The original synthetic connection is restored and the editor reloaded; the same saved record and
fields return with Create enabled. The existing upload failure, preview-lifetime, uncertain receipt,
retry, privacy, exact upload bytes and single-card assertions then continue and pass.

This is a disposable mocked-provider native proof, not a real account switch, real OAuth test or
new actual Notion card. It exercises the legacy fixture delivery path and common owned-editor
message boundary; actual direct-delivery evidence remains separate. Connection writes only affect
this disposable profile, not the retained staging login or unsent field-test draft.

[Workspace type checks](types.txt) and [one extended native proof](native.txt) pass in 10.3 seconds
runner total (case 9.8 s). [Safe diagnostics](native-diagnostics.json) record no console/request/page
error and confirm browser closure. No new full 248-case run; count stays 248 because assertions extend
an existing case. No application, grant, version, reference, deployment, billing or collector change.

Latest earlier [5be6bc4 hosted full check/dry-run](previous-hosted.json) passes:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48478730871 . This does not resolve the
intermittent pending-navigation timeout/region/cancel issues. Next inspect hosted precise markers
on recurrence; keep speed, strict Figma 16,913 pixels, broader beta and remaining scope gates open.
