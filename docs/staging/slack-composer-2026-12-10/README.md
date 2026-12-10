# Durable composer Slack toggle — 2026-12-10

Saved editor now initializes its existing conditional Post to #channel checkbox from the capture's
local preference. Changes go through revisioned EDITOR_SLACK, not a workspace mapping update or
Notion send field. Boolean-only edits do not add a redundant field save. Send waits for the queue
and confirms the last local choice before freezing. Old/no-channel drafts show no toggle; destination
changes clear the binding; existing locked-report guards remain. Visible text states posting is not
available yet and the choice is saved with the report. Actual Slack delivery remains Phase2.

## Verification and actual correction

[Workspace types](types.txt), [111 extension unit cases](unit.txt), [extension build](build.txt) and
[three affected native cases](native.txt) pass13.4s: actual capture→IDB→toggle, unchanged reference editor
smoke and legacy saved-editor Retry. [Raw native receipt](slack-capture.json) shows captured default
off, toggle on surviving native close/reopen, then toggle off; exactly2 local revisions; Notion request
unchanged, provider default still off, one mapping GET/no Slack setup call. [Diagnostics](native-diagnostics.json)
have zero console/page errors and browser/server closure. All APIs synthetic, no actual Slack/card/
CPU/latency acceptance receipt. No new full323-suite claim.

The [initial native failure](native-initial.txt) was a new test-driver mistake: it searched for pending-
destination Close Chirp instead of the composer's Close editor, then would have expected a nonexistent
Title heading. Correct labels/editor-ready checkbox and native popup/source readiness are used now,
without bypassing Close/removal or adding retries/sleeps. It is not the historical CI Close failure.

Screenshot inspection also found the saved-status panel obscured the new notice in the513px-high
fixture. [Before](notice-obscured.png). A rule only for Slack-configured saved reports at small desktop
heights keeps that status panel over the media area, outside the composer. Native geometry asserts
zero notice/status intersection. No baseline/no-channel selector or static asset is changed.

![Actual native checkbox on and unobscured posting-unavailable notice.](slack-toggle.png)

## Design/rollout limits

Official MCP sessiona6bb0942-125b-4aac-8d90-45ce60c0899b read high-fidelity aligned footer44:65
before editing. It has no configured-Slack variant. Original2:17532 and aligned44:14 remain intact;
no reference edit/mask/tolerance. Existing local assets remain; conditional checkbox/notice are a
functional state without a matching Figma frame, not an exact-match claim. Last strict baseline
16,913 remains failed; broader visual acceptance stays open.

Settings/capture/local editor integration is now mock-backed end to end. This preparation supports public channels only; private-channel support and any additional scopes
remain outside its acceptance evidence. Live public Slack setup still requires explicit channels:read
activation, company team binding and staging-only bot secret; do not
reuse the agent's Slack connector token. Migration0006/target/settings/rollback/live checks remain
before activation. No permissions/config/migration/deploy/version/main/collector/paid change here.
Next prepare the concrete staging-only activation proposal and routine disabled staging rollout
verification, while continuing independent reliability/performance work. Do not claim S-1.5/S-6.3
accepted from mocks or send Slack messages. Figma, speed, Close, broader beta/release remain open.
