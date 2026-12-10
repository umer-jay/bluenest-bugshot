# Hosted pending-navigation timeout — 2026-12-10

Latest [a2e783e hosted run](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48477330864)
fails the pending-destination same-tab navigation case at 30 seconds. Types/build/all 231 units
and the other 16 native cases pass, including exact region cases and the saved-editor URL regression.
[Exact status](hosted.json), [failed log](hosted-failure.txt), [original context](hosted-error-context.md).
This is a failed full check; the earlier cfa5859 full pass remains historical, not a current pass.

![Actual failed hosted warning screen before the subsequent timeout.](hosted-warning.png)

The screenshot is saved after reopening the draft, verifying exact stored state and the source
warning. Thus the second action dispatch/frame open succeeded; the last old toolbar marker alone
could not establish that. The timeout occurs later: close click, host removal, retained-draft read,
or navigation back. [Old stage record](hosted-diagnostics.json) cannot distinguish those boundaries.
No resource/console error is recorded in this sample; this is separate from the fixed blob race.

Added safe fixed-string markers before/after those steps and toolbar dispatch/frame/heading readiness.
No URLs/queries/DOM/customer content are logged. Existing native requests/assertions, test timeout,
zero retries and application code remain unchanged. No guessed runtime fix or automatic rerun.

[Workspace types](types.txt) and [one affected native case](native.txt) pass (3.2 seconds runner total).
[Local markers](local-diagnostics.json) prove the complete path and browser/server closure. This is
instrumentation validation, not a historical root-cause fix or a new full 248-case pass. Mocked
provider only, no real Notion card/profile/deploy/grant/reference/billing/version/collector change.
Next inspect the next hosted record if this intermittent failure recurs, then fix the proven boundary.
Region reliability, strict Figma 16,913 pixels, speed and other acceptance gates remain open.
