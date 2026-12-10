# Disconnect while both screenshot requests are in flight — 2026-12-10

Controlled local integration test only; no actual account logout/reconnect or new provider card.
Both screenshot requests start with their normal access permits, then their replies are held. The
synthetic local connection is removed before releasing both successful replies. In-flight provider
calls may finish under the documented D28 boundary, but the next context upload must require a
connection and fail before any card claim/create. Draft request and both image bytes stay intact.

[All23 direct-send cases](direct-tests.txt) pass, including the new boundary: both roles complete,
no context provider upload/claim/page create; draft becomes failed with unchanged request/images.
Restoring the same person/workspace under a new synthetic credential lets Retry reuse both completed
roles (each sent once), upload context and create exactly1card. No image re-upload, report replacement,
identity weakening, sleeps or automatic reconnect. Existing implementation passes without runtime fix.
[Workspace typecheck](types.txt) recorded separately; no new whole-suite/native/live-auth claim.

This differs from the [actual both-upload worker-loss receipt](../parallel-upload-recovery-2026-12-10/README.md),
whose real Retry/screenshot/download evidence remains separate. That live screenshot is not proof of
this synthetic sign-out scenario. No new screenshot is fabricated for a unit-only boundary.
No production/deploy/grant/billing/version/collector/reference change; strict Figma16,913 and broader
speed/input-history/live Slack/beta/release gates remain open. Real provider bearer revocation
requires Notion-side action; local disconnect prevents future permits, not completion of calls
already sent. The test does not expand that documented security boundary.
