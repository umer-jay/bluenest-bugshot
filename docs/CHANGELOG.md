# Changelog

Format: newest first. One entry per version in `manifest.json`. Dates come from the release commit.

## Unreleased

- Save v2 per-report Slack preferences across editor reopen; posting remains unavailable.

- Add on-demand v2 Slack channel/mapping preference controls in Settings; live integration remains
  inactive and posting is not available yet.

- Overlap independent v2 pre-send metadata checks while preserving complete validation before
  reservation; concurrent rate-limit responses retain the longest saved backoff.

- Defer v2 database discovery until Change is opened; retain fresh selected-field/send validation.

- Remove the obsolete repeating-sticky warning from the v2 capture picker after the capture fix.

- Keep the saved editor loading until its fresh screenshot source is ready when discarding stale edits,
  avoiding a decoder reading the previous load’s released URL. Native regression and full checks pass.

- Fix v2 direct Retry after a lost successful receipt: explicitly read the existing card’s identity
  properties, preserving duplicate guards. Real same-card recovery and exact file downloads verified.

- Preserve fractional button paints through minification and align its fill/highlight; strict aligned
  diff16,913 remains failed. Both reference reports retained.

- Create the approved separate editable Figma reference; original preserved, both strict gates retained.

- Refine native editor shadow rendering; exact Figma diff improves to18,967 but remains failed.

- Prevent repeated sticky/fixed content in v2 full-page captures; verify exact native pixels,
  safe restoration and real Pastael delivery/downloads.238 checks pass.

- Verify all six Pastael screenshots byte-for-byte; bound/retry independent file-download checks.

- Fix v2 iframe sizing on stable-scrollbar pages; verify Pastael visible/region/full-page capture,
  annotations and native worker recovery/send. File download verification remains network-blocked.

- Refine PDF/remove icons and verify real capture/edit/date/member/files/reopen/Notion delivery,
  including4 exact original downloads.229 checks pass; raw Figma diff19,754 remains failed.

- Refine v2 editor date format, source-native icons/dense vectors and bounded thumbnails.229 checks
  pass; strict Figma comparison still fails at19,935 pixels and remains the priority.

- Add v2 staging region/full-page capture with exact pixel checks, cancellation/restoration and
  worker-stop watchdog. Verify both actual Notion receipts/downloads;229 checks pass. Figma open.

- Verify real in-page visible capture/destination/remember/edit/reopen/send and cloned-frame denial.
 218 checks valid; independently verify one card and both exact PNG downloads. Figma remains open.

- Prepare user-triggered in-page screenshot/composer and unmapped destination confirmation with
  optional shared mapping. Umer-approved staging scripting/notifications;217 local checks pass.

- Verify connected Settings→mapping→capture→existing-assignee loading→member assignment→Notion
  send with one independently verified card. Guest cases automated by request; Figma remains open.

- Support existing database guest assignees for direct reports, saved-person lookup and exact
  person validation before upload.209 checks valid; live guest acceptance explicitly deferred.

- Verify shared mapping save/read/restart/native capture in staging, pinned drafts after removal,
  unchanged reports and16 observed controls1–8ms CPU.202 checks valid; guests/Slack remain.

- Prepare shared workspace site mappings in Settings and fresh per-capture destination selection;
  revision guards, personal fallback and existing-report preservation.201 local checks pass.

- Verify Settings missing-column repair after approved staging-only Update content capability;
  independent full schema readback, saved choice after restart, unchanged reports and reused login.

- Verify actual Settings create/select/restart with retained login and unchanged saved reports;
  archive screenshots/readback. Repair remains blocked by Notion403 pending capability approval.

- Prepare Settings database discovery, full-schema inline creation, safe missing-column repair
  and personal defaults for new captures.194 local checks pass; actual staging proof pending.

- Verify direct saved-editor delivery in company staging: real fields, protected screenshot roles,
  image/TXT/22MB PDF/context byte matches, actual refresh and restart/repeat without provider calls.
  44 observed controls1–5ms CPU; broader Free/Figma/beta acceptance remains open.

- Keep reopening an already-sent editor local; avoid unnecessary database/member discovery.
  Actual retained-profile reload/repeat returns the same receipt with no provider requests.

- Prepare direct saved-editor delivery and metadata discovery with request-memory personal access,
  backend refresh/queue/global create claims, pinned legacy retries and local v3 upload progress.
  D28 records the Free-plan transport amendment; live activation/measurements pending.

- Deploy durable attachments with additive staging ledger migration; verify real image/TXT/>20MiB
  PDF multipart receipt and exact screenshot/file/context downloads.161 source checks valid. Large
  part CPU158/163ms leaves recorded10-ms budget open; extend diagnostic selection wait to60sec.

- Prepare durable extra image/file attachments: local blob storage, revisioned drop/paste/remove,
  exact manifests, resumable bounded multipart relay and card/context integration.161 local checks
  pass; additive staging table/deployment and actual multi-file receipt next.

- Deploy database/project selection and verify a real report in a second owned staging source,
  with exact fields/context/two-image downloads and retained login.145 source checks valid; send
  CPU29ms still exceeds recorded10ms. Routine verified staging deployments now pre-approved.

- Prepare saved database/project selection with paginated source/schema discovery, exact schema
  issues, explicit unsupported-field recovery and destination-locked retries. Add atomic prevention
  of cross-database Chirp-ID replay.145 local checks pass; staging verification pending.

- Deploy and independently verify Deadline/Assignee in one real staging report with exact two-file
  downloads. Reload the retained-profile test extension with a replacement worker listener ready;
  retain login across reload/restart. Send CPU19ms still exceeds recorded10ms.

- Prepare saved-editor Deadline/Assignee, authenticated paginated member options, durable choices,
  Worker membership validation and Notion properties/context.135 local checks pass; live staging
  verification pending. Preserve legacy payloads, reporter identity and immutable retries.

- Keep a dedicated private browser profile for routine live staging checks, verify retained sessions before reconnecting, and scope draft exports to the current fixture tab. Fresh OAuth mode remains explicit.

- Reduce fresh-send D1 round trips while preserving ledger/asset validation; add local workerd profiling. New live CPU verification pending.
- Focus native annotation checks, record pointer-capture failures and block diagnostic sends after failed annotation verification; preserve product cancellation behavior.

- Reuse decrypted Notion tokens within each upload/send request while rechecking live authorization before every provider attempt; preserve refresh/revocation/retry behavior. Staging CPU acceptance pending.

- Improve editor font smoothing after a fresh official Figma audit; archive strict native pixel evidence. Full-frame parity remains open (21,196 differing pixels).

- V2 prepared two-image output: annotated body plus original screenshot attachment with privacy
  pixelation in both, legacy draft upgrade and immutable paired retries.107 checks pass; staging
  deployment and exact two-file owned-fixture receipt now verified. Send CPU21ms leaves the project
  budget gate open. (2026-12-09)

- V2 owned-fixture editor: working color/drawing/move/text/pixelation/crop tools, persisted undo/redo
  and exact flattened PNG saves. Real annotated receipt verified; separate original attachment and
  general production capture remain open. (2026-12-09)

- **Renamed to Chirp** (was "Bluenest Bugshot"). Covers the extension name, page titles, the Settings
  header, the privacy page (live after the next Worker deploy), and console log prefixes. The folder
  and Worker names are unchanged. (2026-11-15)

- Docs: added `docs/` (context, handoff, onboarding, structure, requirements, features, changelog,
  dev log, decisions, research, workflow, preferences) and a root `AGENTS.md` for parallel agents.
  (2026-11-15)

## v1.6.0 (2026-11-04)

- **Create a QA database from Settings.** Open "Don't have a QA database yet? Create one" and pick a
  Notion page. Chirp creates a database inside that page with every column it needs and selects it.
- Databases created this way also get an optional **Assignee** (Person) column. Existing databases
  without it keep working.

## Unversioned (2026-11-01)

- Added a privacy policy for a Chrome Web Store submission. It's now served by the Worker at `/privacy`.

## v1.5.0 (2026-11-01)

- **Team OAuth.** Settings has a "Connect to Notion" button backed by a Cloudflare Worker (`worker/`),
  so teammates don't create their own integration or paste tokens. This is the project's first backend.
- **Database picker.** A dropdown of the databases your connection can see.
- The manual token path is still available as an Advanced fallback.

## v1.4.0 (2026-11-01)

- **Blur tool.** Pixelates sensitive areas. It uses real pixelation rather than a soft blur, so the
  detail is destroyed. Works with Move, Undo, and Crop.

## v1.3.0 (2026-11-01)

- **Crop tool** in the editor, and you can undo it. Useful after a visible-area or full-page capture.

## v1.2.0 (2026-11-01)

- **Capture visible area** and **Capture full page** (scroll and stitch), from the right-click menu or
  keyboard shortcuts.

## v1.1.1 (2026-11-01)

- Hardening from a best-practices audit: an explicit CSP, a 20s timeout on Notion calls, and message
  validation. No visible change.

## v1.1.0 (2026-10-30)

- **Move tool.** Undo is now a real history, so it reverts moves instead of deleting shapes.
- **Text size stepper** (10–48px).

## v1.0.1 (2026-10-30)

- Real app icon.
- Text annotation fixes: the committed size and position now match what you typed, and white text is
  visible while typing.

## v1.0.0 (2026-10-30)

- First release. Region capture, the annotation editor (text, arrow, rectangle), and Notion send.
