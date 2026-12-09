# Actual worker termination during direct upload — 2026-12-10

Native screenshot delivery survives losing the worker after an upload returns HTTP200but before
the client receives its response. The same report resumes to exactly1owned Notion card. No product
code change was needed; fault injection lives only in the native test driver.

[Actual card](https://app.notion.com/p/431d8c3ba715818096a0d6536b461ba6),
[live state/stop evidence](live-evidence.json), [independent query/files](verified.json).

![Actual interrupted-report Retry state after worker replacement.](upload-retry.png)

## Verified sequence

1. Native toolbar captures Pastael full-page1440×3972 using retained login/ordinary networking.
   Source scroll/styles restore. Selected destination/fields and both outputs persist.
2. Driver pauses the first real Notion file-send HTTP200response. It reads only the exact owned
   draft/progress and verifies state=sending, frozen request and matching upload marked inflight1,
   incomplete. No request/header/body rewriting or provider bearer export.
3. Actual ServiceWorker.stopWorker is observed stopped. Reopen wakes a different execution context;
   the same Chirp ID/fields/both image hashes remain, with Retry and an interrupted-send message.
4. Retry starts a new upload generation for the uncertain first upload. After success, local progress
   proves a different upload ID, complete=true and inflight=null. The unknown earlier upload is not
   treated as acknowledged. An unattached prior upload may remain until provider expiry.
5. Independent query finds exactly1card for the same ID, with expected title/source/project/priority/
   assignee/reporter. Both complete downloaded screenshots match saved3,339,768-byte files:
   SHA2566201a4b7c89ace46fa0a7d154b0d9d92b910b2f542c5257e91220c41e0504e0b.

All30prior local report summaries unchanged;0captured extension/0site errors. The test also stops/
reopens the worker once before sending, preserving that earlier recovery check. Source gallery
remains clickable after closing Chirp. No Shopify/theme/cart/order write or mapping edit.

![Actual same-report sent screen after the interrupted upload resumes.](sent.png)

## Validation and limits

Actual helper and independent verifier pass. Node syntax and Git whitespace checks pass. Existing
238full checks/types/builds remain valid: only diagnostic helper files changed, so product regressions
were not repeated. Current staging remains05f1c6f3; no deploy, grant, paid/production/main/version or
collector change in this step. Browser closed and login/drafts retained.

This is a single-file screenshot interruption after HTTP200; no multipart/video, whole-browser/OS
crash, broad network, CPU/quota/beta or strict Figma pass is claimed. Drawing/privacy and larger-file
checks retain their separate evidence. Native image dimension hashes and complete file lengths are
verified, not dynamic live-page equality. Strict aligned Figma still differs at16,913pixels.

Run one mode with CHIRP_STOP_UPLOAD=1 and CHIRP_NETWORK_MODE=ordinary in a fresh private output
folder. The helper rejects combining faults. Do not generate a replacement report if an interrupted
case fails; resume its saved ID. The next bounded check is actual rapid button/keyboard double-submit
safety with one independent provider card; avoid repeating a success-only send without a new assertion.
