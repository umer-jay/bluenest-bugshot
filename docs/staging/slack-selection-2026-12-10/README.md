# Fresh selected Slack channel verification — 2026-12-10

The internal mapping helper now verifies every non-null selected channel via fresh bot identity and
`conversations.info` before persisting. It stores the provider's current channel name, never a typed
client display name. Private/archived/non-channel, different ID, or mismatched context team are
refused. Fixed error/body/deadline/redirect policies are shared with directory pagination. Clearing
an existing selection needs no provider call, but still requires configured workspace/access.

Official [conversations.info reference](https://docs.slack.dev/reference/methods/conversations.info/)
supports public channel metadata with channels:read. No scope is activated by this code preparation;
no messages, history or member list are requested. Extra response metadata is discarded.

## Delayed verification and revoked access

Controlled D1 cases hold the channel-info reply and revoke the session or replace the connection
generation. [Before the atomic guard](revocation-before.txt), both wrongly resolve revision2. The
mapping UPDATE now checks active session/connection generation, expiry, workspace/person and the
expected mapping revision in that same SQL statement. The same two cases then reject; original
revision1/NULL metadata stay unchanged. This is an unrouted preparation defect found before rollout,
not evidence of an existing deployed incident. A concurrent destination edit during verification
also wins safely: stale channel save refuses409 without overwriting its project.

## Checks and limits

[Worker types](types.txt), [all133 Worker checks](worker-after.txt) and [build](build.txt) pass.
Eleven new cases:7 provider projection/refusal cases plus4 D1 name/refusal/concurrent-edit/revoked-
access cases (the latter covers session and generation separately). Existing directory timeout,
rate-limit, body bounds, legacy mapping preservation/delete/revive and route gates stay passing.
No full-suite/native/live-Slack/Free CPU proof is claimed. No source/editor/browser change means no
new screenshot; existing actual case-study screenshots stay preserved.

No live migration/config/token/grant/deploy or real provider call happened. Storage write/catalog
helpers still have no public route. Next wire the separate gated contract route, preserve primary
session/origin checks, then design-backed mapping/toggle UI. Approval is still needed before live
Slack scopes/configuration; actual posting remains Phase2. Strict Figma16,913 and full-flow speed
remain failed. Do not mark S-1.5/S-6.3 complete from mock checks.
