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

## Verified local and actual staging result

All183 checks/types/builds pass:27root/53extension/100Worker/3Chromium. The completed-view follow-up
rechecks extension types/build and all3 native regressions, plus actual saved-profile reload/repeat.
Mock/workerd tests cover refresh races, logout, part/completion/create uncertainty,429, immutable
reservations and attempt-bound release. Live failure injection/logout is not claimed; the saved
login was deliberately retained. Native driver and independent verification scripts pass syntax checks.

Source0c7f12f and activationc216835 are deployed as **025ced5f-3a1d-48c7-a01b-090bcfd4ab96**.
Target/settings precheck matches; only binding change is `DIRECT_SEND_ENABLED=1`. Research token
export remains off. No migrations or paid/production change; rollbackdef1306f retained. Post-readback
confirms the target and unchanged other bindings. Client follow-up63fb250 stops unnecessary metadata
reads when reopening an already-sent editor; no Worker redeployment was needed for that client change.

The retained real login works without a prompt. A real server-side token rotation returns200 and
uses5ms CPU; refresh/application secrets are not returned. A new actual capture pins direct mode.
The editor directly discovers databases/members, chooses Destination B in the second owned source,
saves title/description/High/2026-12-31/self-assignee and survives close/reopen. Native annotation tools,
privacy pixelation and crop pass. Real PNG/TXT/22MB PDF attachments persist and send with both image
roles and context. Notion’s independent connector finds1 row there and0 in the old default; all fields,
Status Triage, reporter and Chirp ID match. This is owned synthetic content, not a client-site receipt.

![Actual direct editor before sending; selected destination/fields, annotations/privacy and saved files.](editor.png)

[Actual Notion card](https://app.notion.com/p/431d8c3ba715813b9e91c3929816767b).
Both screenshots, extra PNG, note, PDF and context independently download with exact saved bytes.
The PDF has3 confirmed parts; all6 upload IDs are distinct, complete and have no in-flight part.
Global D1 is done with the same immutable hash/page URL and no remaining lease.

| File | Bytes | Exact downloaded SHA256 |
|---|---:|---|
| annotated.png | 47,355 | 7d16bbe516f7b6f0175c1ce8e245dc2fa5b93c609d4736ee63553d671180c832 |
| screenshot.png | 29,244 | 9be2d441223b984f0c54f21730b88f49a0274f3103a51182d6fa13182d2ef347 |
| reference.png | 29,244 | 9be2d441223b984f0c54f21730b88f49a0274f3103a51182d6fa13182d2ef347 |
| notes.txt | 29 | a655a0fe620001fdfcb1251730bbaa5af6bd0fed6fcee603f064a3de11edefdf |
| large-fixture.pdf | 22,020,523 | 855aad71012178db3be314b3ef3727c2bc503aaa7179749f12b9395c73a26832 |
| chirp-context.json | 1,617 | 3bffc284414fede2b74b4c01fcbf0e9aadc93c842c1937c9b8ecea5b95bb1b9c |

The initial full-PDF verification read exceeded a90sec diagnostic timeout, after the successful send.
The verifier then downloaded all11 nonoverlapping2MiB ranges with206 and exact Content-Range/length,
reassembled every byte and compared the whole file. This affects only verification tooling. Five
smaller files were exact on the earlier read as well. No URL, credential or large PDF is committed.

After browser/extension restart, repeating the saved editor send returns that same receipt with
**0 provider requests and0 errors**. The first repeat check exposed source/user/search reads on an
already-sent view, rather than a duplicate create;63fb250 removes those unnecessary reads. The live
editor/send check and final restart have0 new browser console/page errors. Browser/server/tail stopped;
private saved profile and owned fixture retained. [Sent screen](sent.png).

## CPU and remaining acceptance

All44 observed successful feature/control requests have outcome`ok`, **1–5ms CPU**:

| Route | Samples | CPU ms |
|---|---:|---|
| direct/access | 38 | 1–4 |
| direct/refresh | 1 | 5 |
| direct/reserve | 1 | 2 |
| direct/claim | 1 | 2 |
| direct/receipt | 1 | 3 |
| proof/outputs | 2 | 1–4 |

No legacy media/card/destination relay routes appear in this trace. Hashing and multipart bytes run
in Chrome; this is a different workload, not a faster implementation of the old media relay. The
sample fits Workers Free10ms, including the actual refresh. It does not establish cold consent,
other regions/traffic, all OAuth endpoints, daily quotas or universal Free reliability. The run still
uses the documented isolated IPv4 override; normal IPv6 remains open. Actual401-expiry and disconnect
failure paths remain automated evidence; no forced consent/logout was added to this retained profile.

Strict Figma remains an existing failure; layout/assets were not changed and no new parity pass is
claimed. Settings/schema repair/mappings/guests, in-page capture, full automatic S-8 ambiguous-create
recovery, normal networking/CI/performance and beta remain. No release or team production activation.
[Sanitized evidence](evidence.json). [Independent verifier](../../../scripts/verify-direct-editor.mjs)
and [native repeat guard](../../../scripts/direct-editor-repeat.mjs).
