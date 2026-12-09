# Direct saved-editor delivery

2026-12-09. Umer approved integrating the successful direct proof, including secure token handling,
refresh/disconnect, saved fields/files and retries, while keeping Workers Free (D28).

## Boundary and compatibility

- Only trusted background code calls the fixed Notion API host. Access tokens live in request
  closures, never IDB/local/session storage, editor replies, content scripts, logs or drafts. The
  refresh token and application secret remain encrypted/server-side. One narrow Notion host grant
  is restored in the v2 manifest; no permission/key/version change to the released v1 manifest.
- A fresh `/v1/direct/access` permit uses the existing integration queue and primary authorization
  after waiting. The extension rechecks local connection/identity before its provider call. Logout
  revokes its Worker session before local auth removal; later permits fail and saved drafts survive.
  A request already in flight may finish. An already copied/stolen provider bearer is not revoked by
  Worker logout: users must disconnect that integration in Notion if it was compromised. This is
  an accepted credential-placement tradeoff, not an upload-only cryptographic capability.
- A definitive provider401 triggers one fingerprint-bound backend refresh and one retry. The
  refresh lease compares the failed fingerprint under lock so late401s cannot rotate a newer pair.
  Unknown refresh outcomes mark reconnect, preserving drafts and preventing old refresh replay.
- Only new captures with negotiated `directSendVersion=1` use direct sending. Their transport is
  pinned in the durable draft. Old/frozen drafts keep relay delivery. A disabled/missing broker
  fails safely; it never silently downgrades a frozen direct send into another create path.
- IndexedDB v3 preserves v1/v2 drafts and attachments and adds a progress-only store. Screenshot
  roles, attachment descriptors/part hashes, report fields, context bytes and receipt validation
  use the existing contracts. Pure Notion schema/card builders are shared with the legacy Worker.
- D1 remains the global owner/hash/destination and create-state ledger. One atomic create claim
  covers both delivery paths; attempt-bound release is allowed only after a definitive rejection.
  Unknown create/claim results query by Chirp ID and hold if absent. A failed receipt write never
  reopens a possible create. This remains conservative recovery, not full automatic S-8 acceptance.
- Media bytes/hash/multipart encoding run in Chrome. The Worker sees bounded control JSON only.
  Confirmed parts resume; unknown in-flight parts start a new upload generation. Lost completion
  replies reconcile by retrieval. Retry-After is durable locally and extends the shared queue.

## Scope

Actual saved editor sending and database/field discovery use direct Notion calls for new direct
captures. Existing owned-workspace/local-fixture gates remain. General Settings/schema repair,
guests, in-page capture, normal IPv6, Slack/context capture/video and strict Figma remain separate.
No new UI layout or visual baseline change. File limits in the product are unchanged; Notion plan,
file type, local disk and lifecycle limits still apply. No autonomous upload after Chrome closes.

## Validation / rollout

Local checks and actual live results will be recorded below. Do not infer a live pass from unit
or Chromium tests. Before staging: check exact company target/settings/rollback, enable only
`DIRECT_SEND_ENABLED=1`, retain the disabled research flag, then verify actual refresh and the full
saved-editor annotations/fields/files/card/download round trip and CPU. No paid upgrade or production
activation. All remaining route CPU must be measured; the earlier2–8ms proof covered access only.
