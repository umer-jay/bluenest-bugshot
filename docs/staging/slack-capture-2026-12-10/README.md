# Pin mapped Slack preference during capture — 2026-12-10

New capture requests negotiate version2 with X-Chirp-Mapping-Version on the existing site-mapping
GET. A complete enabled Slack configuration for the authenticated Notion workspace returns the
separate catalog; legacy clients without the header retain their exact strict response. Inactive
or unrelated valid configurations return legacy format. Unsupported versions/negotiated writes
refuse400. Enabled incomplete/invalid config fails503 rather than silently losing a preference.
The exact trusted CORS policy permits this protocol header; no browser/OAuth permission is added.

The capture client accepts strict legacy or version2 responses, pins workspace/credential before and
after fresh Notion schema validation, rejects mixed Slack teams, matches the longest site prefix,
and stores its destination-bound channel/default snapshot locally. No extra Slack lookup is added.
Unmapped/personal fallback behavior and old drafts remain. Malformed/wrong-workspace data refuses
before pixels/local write. The Notion send request/ledger/media remain unchanged.

## Verification

[Workspace types](types.txt), [unit run](unit.txt) and [workspace build](build.txt) pass. Final Worker
config hardening also passes [all142 Worker cases](worker-final.txt)/[build](worker-build-final.txt).
Current unit checks:47root/111extension/142Worker. Five new unit cases cover optional/legacy active
response, inactive/foreign fallback, bad config/CORS/version/write refusal, captured snapshot with
one lookup/no Slack request, and wrong-workspace refusal before capture. Existing legacy mapping
capture tests remain passing. Initial [mock overload](types-initial.txt) and [E2E alias](types-native-initial.txt)
type failures were fixed (async mock implementations and project-relative tools import); no waiver.

[Three targeted native cases](native.txt) pass14.5s: actual negotiated capture→IDB, legacy-format
region capture, and saved-editor Retry. [Native receipt](slack-capture.json) shows1mapping GET,
no /v1/slack calls, default off persisted, correct destination and no preference in the outbound
request. [Diagnostics](native-diagnostics.json) show0console/page errors and browser/server closure.
All APIs are synthetic mocks; this is not a live provider/staging migration/CPU or15s latency proof.
No new full323-suite claim; prior full317 is historical. No live config/token/scope/deploy occurred.

![Actual synthetic capture; local snapshot exists but composer checkbox is not wired yet.](capture.png)

## Rollout and remaining work

Composer checkbox is still pending. Wire it to the revisioned local preference without implying
posting works; posting remains Phase2. Before live use, apply/verify additive migration0006 and
routine staging target/settings/rollback checks. Current deployment remains unchanged and Slack
inactive. Older-backend compatibility is exercised with mocked native legacy responses, not a new
real deployed receipt. No collector, production/main/version/paid or design-reference change.
Strict Figma16,913, full-flow speed, intermittent Close and beta/release checks remain open.
