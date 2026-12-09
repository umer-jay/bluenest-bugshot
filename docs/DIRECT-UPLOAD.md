# Screenshot relay without R2 — 2026-12-09

Current follow-up: [separate annotated/original outputs](DUAL-OUTPUT.md) now pass107 local checks,
with two immutable relays and privacy masks in both images. [Approved staging deployment and real two-image receipt](staging/DUAL-OUTPUT-LIVE.md) now pass;
CPU10/7/21ms keeps the project reliability gate open. The original single-PNG research/activation history below is preserved.


The narrow Phase0 screenshot proof now sends bytes from Chrome → Worker → Notion’s native file
upload API. No R2 binding, bucket or lifecycle is needed. The Worker still protects OAuth credentials,
and D1 stores session/identity, immutable asset references and the send ledger. This replaces D26’s
R2 choice for this slice; it does not change the frozen SPEC or implement the final product uploader.

## Why this works

Notion supports single-part file uploads up to20 MB. Our proof retains its stricter5-MiB PNG limit.
The existing Worker already had a multipart-form forwarding helper; a separate media bucket was
not necessary. Uploading into Notion before attaching the file also removes the R2 retention gate.
Sources checked2026-12-09: [small uploads](https://developers.notion.com/docs/uploading-small-files),
[file lifecycle](https://developers.notion.com/reference/file-upload).

1. Chrome retains PNG bytes, fields, person and Chirp ID in IndexedDB before sending.
2. Authenticated PUT validates size/signature/dimensions/workspace, hashes bytes and atomically
   reserves the immutable asset/owner/Chirp ID/hash binding in D1. No caller-supplied Notion ID.
3. Worker forwards bounded bytes directly into Notion storage under the person’s OAuth connection.
   D1 stores the verified uploaded file ID and provider expiry with a one-minute safety margin.
   Repeated uploads reuse an unexpired reference; expired uploads resend the local original bytes.
4. POST validates destination/schema/reporter, checks for an existing card and acquires the create
   lease. It attaches the saved Notion image ID and uploads truthful context, then creates one card.
   The conservative create ledger and receipt reconciliation are unchanged.

The bounded image is buffered transiently in Worker memory; this is a relay, not a zero-copy stream.
No durable screenshot bytes live in D1 or Cloudflare storage. Successful/failed drafts keep existing
Chrome behavior. If Chrome closes before a request completes, retry relies on its saved draft;
there is no autonomous background upload job.

## Expiration and failure tradeoffs

An interrupted/concurrent upload can leave an extra unattached file in Notion until provider expiry.
Concurrent identical asset requests may forward twice, but immutable references and the card ledger
prevent a second card-create attempt. Context files can likewise be orphaned on pre-create failures.
Unknown page-create outcomes still query by Chirp ID; absent matches stay uncertain. Full automatic
S-8 recovery is not complete. Current Chrome retries upload before checking the card receipt, so an
upstream upload failure may delay receipt reconciliation; this remains a proof limitation.

Migration0003 renames the legacy R2-key column to notion_upload_id. It preserves existing metadata;
legacy non-UUID R2 references are unusable until the original local draft is re-uploaded. Old objects
would need separate cleanup if any existed; no staging R2 bucket was ever created in this project.
No remote migration ran in this slice; the old-account D1 still has migrations0001/0002 only.

## Verification

`pnpm check` passes82 tests plus type checks/builds:10 root,20 extension,50 actual workerd/D1,
and2 actual Chromium tests. Worker tests run with no R2 binding and mocked Notion responses.
Coverage includes byte preservation/reuse, expired references, rejected changed/foreign assets,
5-MiB overflow before upstream access, failed binary forward, malformed expiry, lost D1 persistence,
concurrent uploads/sends, known pre-create failure and uncertain-create reconciliation.

Native Chromium capture, trusted storage, IndexedDB draft retention, actual extension reload and
identical-byte/Chirp-ID retry pass in3.6s with no observed console/page errors. Those browser tests
still use synthetic staging HTTP/session responses; they do not prove live Notion consent or receipt.
The staging dry-run passes824.05 KiB/131.83 KiB gzip, is credential-free and contains D1 only. This does not establish10-ms free-plan
CPU compatibility; that requires a reviewed staging deployment and real runtime measurement.
No final frontend change applies to this slice, so no new UI screenshot is claimed.

## Next gate

Prepare isolated company-account D1, actual Workers hostname, callback and exact extension host
review. Existing private config still targets Umer’s account and keeps routing/sending disabled;
its R2 binding was removed. Do not reuse the old callback/host blindly for Axel’s account.
No deployment, billing change, account migration, new permission, commit or push occurred.
Then obtain the required deployment/host-permission approval, verify live sign-in/screenshot/card
and free-plan CPU behavior. After P0-D, begin the Phase1 Figma shell/composer and screenshot UI.
