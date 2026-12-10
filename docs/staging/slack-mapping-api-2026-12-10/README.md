# Gated Slack mapping API preparation — 2026-12-10

`GET/POST /v1/slack/mappings` exposes the separate version2 catalog without altering the strict
legacy endpoint. Existing primary D1 session/origin policy and optional Slack workspace gate run
before access. POST requires the exact extension Origin, JSON, a4096-byte body bound and strict
schema. It saves through fresh bot/channel verification and atomic access/revision guards, then
returns the catalog. GET may omit Origin for native extension requests. Safe provider failures and
429/Retry-After use the same sanitizer as channel discovery. No new permission is activated.

[Types](types.txt)/[all139 Worker checks](worker.txt)/[build](build.txt) pass. Six new real-D1/mocked-
provider route cases cover unauthenticated/revoked/disabled/different workspace, canonical provider
name/version2/legacy response, missing origin/method/query/JSON/media/UTF8/body/schema denial,
rate-limit/inaccessible-channel no-mutation, stale write/clear without network and CORS. Existing
133 cases stay passing. No native/live provider/Free CPU/full-suite claim for this step.

No staging migration/config/grant/secret/deployment or UI changed. No new product screenshot is
claimed for a backend-only step. Apply migration0006 before any live use; config remains absent,
Slack inactive and delivery Phase2. UI/dropdown/per-report toggle and activation review remain.
Strict aligned Figma16,913 and full-flow15s acceptance remain failed.

## Hosted Close recurrence changes the next priority

During this step, [earlier adc3cb0 hosted run48495867735](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48495867735)
was inspected: native pending-destination Close still times out. Popup-closed/source-front markers
occur before the screenshot and Close; no DOM-click marker, page session still present at5s.
[Raw diagnostic](hosted-close-diagnostics.json)/[failed log](hosted-close.txt) and actual screenshot
are retained. This shows the popup readiness correction has not universally resolved Close input.
The next commit505657d hosted run48496303045 passes, without closing this intermittent failure.
Latest3d79600 hosted run48496742482 was in progress when inspected; no result inferred.

![Actual hosted failed frame; no successful Close inferred from returned click.](hosted-close.png)

Next investigate this preserved failure's native input/hit target before UI changes. Keep exact
Close/removal assertions and no retry/sleep/false closure. Owned artifact bundle remains ignored
under secrets/chirp-staging/hosted-48495867735. No browser process was started for this inspection.
