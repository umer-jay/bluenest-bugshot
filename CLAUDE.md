# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

MVP complete (all 6 steps of `plan.md`) plus several post-MVP additions: a Move tool, a real undo
history, adjustable text size, an in-editor Crop tool, a Blur (pixelate) tool, a Chrome best-practices
hardening pass, and two more capture modes — visible-area and full-page — beyond the original
region-select-only scope. Note that full-page capture was explicitly listed as "out of scope for MVP" in
`plan.md` section 2; it's since been added anyway at the user's request, so treat `plan.md` as the
historical starting scope, not the current feature ceiling. This file documents the as-built state.

**Team OAuth is verified end to end (2026-12-08); see `plan.md` section 14.** Replaced the manual
internal-integration-token Settings flow with per-teammate Notion OAuth via a Cloudflare Worker backend
(`worker/`, deployed at the URL hardcoded in `oauth.js`'s `WORKER_BASE_URL`). This is the first time this
project has had any backend — previously a deliberate non-goal ("no backend needed," `plan.md` section
3). Settings also now has a database picker (dropdown, built on Notion's search API) instead of requiring
the database ID to be copied by hand. Since v1.6.0, it can also create a correctly-shaped QA database
inside a chosen Notion page. Both are described at the end of `plan.md` section 14. Read section 14 before
touching Settings/`notion.js`/`background.js`/`oauth.js` auth-related code, since
it changes where the Notion token and database ID come from without changing how `notion.js` itself calls
the Notion API. Status: built, Worker deployed and responding, OAuth consent flow reaches Settings
successfully. On 2026-12-08 a real annotated region capture was sent through the existing OAuth
connection after reloading the local build, and its image and metadata were checked in Notion.
Evidence and limitations are in `docs/DEVLOG.md`: the old configured database is inaccessible, and
one post-reload send returned "Failed to fetch" before succeeding on retry with its draft intact.

The project is named **Chirp** (Axel's name, adopted 2026-11-15; formerly "Bluenest Bugshot",
working title "QA Screenshot to Notion"). Use "Chirp" in all new UI text, docs, and log prefixes
(`[chirp]`). **Don't rename** the `bluenest-bugshot/` folder, the Worker `bluenest-bugshot-oauth`, or
its URL: those are technical identifiers, and renaming them breaks OAuth and teammates' installs (see
`docs/DECISIONS.md` D9).

## Project docs: keep them current

`docs/` is the living record (index: `docs/README.md`). At the start of a session read
`docs/HANDOFF.md`, `docs/PREFERENCES.md` and the latest `docs/DEVLOG.md` entry. If other agents may be
working in parallel, follow `AGENTS.md` (claim the task in HANDOFF's In flight table, use your own
branch or worktree). When the user states a new preference, add it to `docs/PREFERENCES.md`. **After any change that ships a feature, alters a requirement, makes a decision, or
bumps the version, update the matching file in the same commit.** At the end of each work session,
add a dated entry to `docs/DEVLOG.md`. Release notes live only in `docs/CHANGELOG.md`.

## What this is

A Manifest V3 Chrome extension for QA testers: select a region of a page, annotate the screenshot
(text/arrow/rectangle), and send it to a Notion database as a new page with auto-filled metadata
(URL, title, browser, OS, viewport, pixel ratio, timestamp). The current release is for internal team use with
per-user OAuth through the Worker, plus a manual-token fallback. There is no Chrome Web Store
listing yet. The original MVP scope in `plan.md` is historical.

## Development workflow

**v2 local foundation (P0-A) is implemented:** root pnpm workspace, `apps/extension` (WXT/Preact),
`apps/worker` (module skeleton) and `packages/shared` (foundation constants). Root type-check/build,
manifest policy tests and isolated Chromium reload smoke pass locally. P0-B now adds local shared validation, mock-tested draft recovery and actual workerd/KV boundary tests.
Credential-free CI and a closed staging dry-run template are prepared locally; GitHub execution,
[local OAuth/session lifecycle](docs/AUTH-RESULTS.md) is verified with D1 and mocked provider responses;
[extension auth/screenshot path](docs/SCREENSHOT-PROOF.md) passes83 tests with approved isolated-test
grants and real Chromium capture/storage/reload/retry. [Real native screenshot-to-Notion proof](docs/staging/LIVE-SUCCESS.md)
is independently verified through deployed company staging. It requires an isolated IPv4 diagnostic;
general IPv6 compatibility and the Free10-ms CPU budget remain open. No R2/paid upgrade.
[Staging/auth preparation](docs/STAGING-PREP.md). Setup and evidence:
[ONBOARDING](docs/ONBOARDING.md#v2-foundation-development), [workspace result](docs/FOUNDATION-RESULTS.md), [backend result](docs/BACKEND-FOUNDATION.md).
Current v2 local build: [in-page scope](docs/design/in-page-scope-2026-12-09/README.md). Umer approved
staging scripting/notifications; launch.html uses the native action grant to mount an extension
iframe on HTTP(S) pages. Destination confirmation gates unmapped sends. No research context collector
is enabled. [Region/full-page capture](docs/staging/capture-modes-2026-12-09/README.md) now uses a
pre-capture picker, trusted worker cropping/stitching, bounded size and source-page restoration.
Hide both host and iframe with visibility, retaining layout; hiding only the host is insufficient
because the frame resets inheritance. Cancel bypasses the long flow lock but serializes against
final draft persistence. The isolated source watchdog restores after worker loss; flow state stays
in storage.session, not worker globals. Developer proof.html remains for isolated legacy checks.
Editor matching evidence: [latest visual cleanup and real flow](docs/staging/visual-cleanup-2026-12-09/README.md).
Do not flatten UI/text or alter the source to force a pass. Native icon samples use SVG fallback
at high density. Thumbnail sampling changes display only, never the original attachment File;
keep bounded intermediate canvases, object-URL cleanup and stale-effect guards. Empty date text
is a visual wrapper around the real accessible date input. The raw gate remains failed.
The following proof/deployment details are historical checkpoints; HANDOFF has the current status.

The toolbar now opens the isolated Phase0 proof screen; the old readiness page remains at popup.html.
Neither is the final Figma in-page editor. v1 remains the team build below.
The query-free `editor.html` review renders `src/editor/Editor.tsx` in a shadow root, with local
Figma assets/fonts and demonstration props; it deliberately rejects submission. **Open saved editor**
from proof.html instead pins tabId/Chirp ID and connects the actual saved PNG/identity, durable edits
and existing staging send path. [Integration and limits](docs/EDITOR-INTEGRATION.md). It supports
title/description/priority with a staging database/project default and verified selection below. [Deadline/Assignee](docs/design/fields-review-2026-12-09/README.md)
are deployed behind authenticated field capability/options; the [real member/date receipt](docs/staging/fields-live-2026-12-09/README.md)
is independently verified. Member picker excludes guests. [Database/project selection](docs/design/destination-review-2026-12-09/README.md) is deployed
behind authenticated routes/capability; the [real selected-source receipt](docs/staging/destination-live-2026-12-09/README.md)
is independently verified. It retains the configured workspace and owned-fixture capture gate. Settings creation/repair,
shared mappings remain unavailable. [Durable extra attachments](docs/design/attachments-review-2026-12-09/README.md)
are deployed with the additive metadata migration; [real multi-file/multipart proof](docs/staging/attachments-live-2026-12-09/README.md)
is independently verified. Large part CPU158/163ms keeps the budget gate open. Local IndexedDB
v2 retains old drafts; new D1 table holds manifests/progress only, never file bytes. The
[annotation engine](docs/ANNOTATIONS.md) adds image-coordinate tools, crop/history and revisioned PNG saves.
Raw source/history stay local. [Two-image outputs](docs/DUAL-OUTPUT.md) are prepared and locally
verified: annotated body plus full original attachment with privacy masks retained. New version2
clients require /v1/proof/outputs; the [real owned two-file receipt](docs/staging/DUAL-OUTPUT-LIVE.md)
is verified under an IPv4 diagnostic. Send CPU21ms keeps the project budget gate open. General fields/
files and in-page entry remain. A [real saved-editor receipt](docs/staging/LIVE-EDITOR-RESULT.md)
is verified with independent image/field checks under the isolated IPv4 diagnostic condition.
[UI evidence and limits](docs/design/editor-review-2026-12-09/README.md); native test `tests/e2e/editor.spec.ts`.
No1:1 pass: latest [exact comparison](docs/design/annotation-review-2026-12-09/report.json) has21,339 differing pixels. Umer chose spec semantics over historical design fields.


- v1 has no build step. Vanilla JS with ES modules, loaded unpacked via `chrome://extensions` (enable Developer
  Mode → "Load unpacked").
- After any change, reload the extension in `chrome://extensions` and re-check the service worker
  console (the "service worker" link on the extension's card) for errors.
- Start with `docs/BUILD.md` and follow the single loop in `docs/WORKFLOW.md`. `docs/SPEC.md` v1.1
  includes the approved D28 transport amendment to the signed-off v2 scope; `plan.md`'s original six build steps are complete.
- Full v1 manual test checklist lives in `plan.md` section 8; run the relevant checks for a change
  and the full checklist before a release touching capture, crop math or sending.

The [request-scoped Notion client](docs/staging/CPU-OPTIMIZATION.md) is locally verified with118
checks. It reuses decrypted tokens only within an incoming upload/send; every provider attempt
still checks primary D1 after queuing. Never share that client across requests/sessions or bypass
those authorization reads. Staging73e90a8f and two real receipts are verified; send CPU34/23ms still exceeds the recorded10-ms budget. First live Rectangle automation failed; repeat tools/privacy/crop succeeded (see linked result).

[Profile-backed D1 reduction](docs/staging/send-profile-2026-12-09/README.md) is locally verified:
fresh send reservation uses RETURNING and both assets share one read, with per-reference validation
retained.121 checks pass; approved4e1ac6d is deployed as7fba9d17; real receipts and saved-profile session reuse pass, but send CPU34/24ms still exceeds the recorded budget. Lost pointer capture must keep cancelling
unfinished marks; driver focus checks/send guards do not justify removing that product protection.

## Direct saved-editor transport (D28)

[Direct editor migration](docs/staging/direct-editor-2026-12-09/README.md) restores only the narrow
Notion API host in v2. With `DIRECT_SEND_ENABLED=1`, new captures pin direct delivery; old/frozen
reports keep relay. `direct-notion.ts` is the trusted background API adapter; access tokens exist
only in request closures, never storage/UI/messages. OAuth refresh/application secrets stay Worker-
side. Every provider request obtains a fresh queued permit and rechecks local identity. One401
refresh is fingerprint-bound under the server lease; unknown rotation requires reconnect, with
files kept. Disconnect blocks future permits; in-flight calls may finish. A stolen/copied provider
bearer requires Notion-side revocation; Worker logout cannot invalidate it cryptographically.

Existing-card reconciliation must explicitly project `Reported by` and `Chirp ID`: the current
provider can return only `Name` by default. Keep receipt identity validation; do not accept missing
properties to work around this. [Real lost-receipt regression/fix](docs/staging/receipt-retry-2026-12-10/README.md).

D1 still owns global immutable reservations and one atomic create claim; attempt-bound release is
only for definite rejection. Lost create/claim/receipt results must never reopen a possible create.
Local IDBv3 retains old drafts/files and direct progress. Shared `notion-*` builders preserve schema,
card/context and receipt semantics for both paths. No media bytes travel through direct control
routes. Research `DIRECT_NOTION_PROOF_ENABLED` stays disabled; `spikes/direct-notion` remains isolated.
183 local checks/types/builds/native checks pass; actual saved-editor files/fields, refresh and
restart/repeat are verified.44successful controls1–5ms CPU fit10ms in that sample; no general Free
or Figma acceptance. The latest real direct research receipt is linked in the migration record.

## Architecture

```
icon click / keyboard shortcut
        -> background.js (service worker)
             injects content.js + content.css into the active tab
        -> content.js (overlay on the page)
             user drags a selection rectangle, Esc cancels
             sends {x, y, width, height, devicePixelRatio} back to background
        -> background.js
             chrome.tabs.captureVisibleTab (after overlay is removed + a frame delay)
             stores screenshot + rectangle + page metadata
             opens editor.html in a new tab
        -> editor.js (extension page)
             draws screenshot to canvas, crops to rectangle (coords * pixelRatio)
             annotation tools (text, arrow, rectangle) on a separate canvas layer
             flattens both layers on export (JPEG/WebP, max width ~1600px)
        -> notion.js
             creates a Notion file upload, uploads the image
             creates the database page with properties filled in
             attaches the image as a block in the page body
```

This diagram shows region-select (the icon click / `capture-region` shortcut). Two more trigger paths — the
`capture-visible`/`capture-fullpage` keyboard shortcuts and the toolbar icon's right-click menu
(`chrome.contextMenus`) — converge onto the *same* `handleRegionSelected()` → `chrome.storage.session` →
`editor.html` tail as region-select, just with a different `rect`:
- **Visible area** (`captureVisibleOnly`): measures the viewport via `chrome.scripting.executeScript`'s
  `func:` form (no content script injection needed for a one-off value read), then calls
  `handleRegionSelected` with a rect spanning the whole viewport — no new capture logic at all.
- **Full page** (`captureFullPage`): scrolls in viewport-height increments (`scrollTabTo`), capturing each
  screen 600ms apart with quota-retry (`captureVisibleTabWithRetry`, since `captureVisibleTab` is
  hard-capped at 2 calls/sec), stitches them with `OffscreenCanvas`/`createImageBitmap` — natively
  available in MV3 service workers, no DOM needed — into one JPEG, then calls `handleRegionSelected` with
  a `precomputedDataUrl` so it skips its own `captureVisibleTab` call. Capped at
  `FULL_PAGE_MAX_SHOTS` (25) and `FULL_PAGE_MAX_HEIGHT_PX` (30000, to stay under Chrome's canvas size
  limit), whichever is smaller, with a notification if a page gets truncated. **Known limitation, not a
  bug to fix casually:** fixed/sticky elements (headers, cookie banners) appear once per captured screen,
  so they're duplicated at each stitch seam — detecting and hiding them during capture would fix this but
  is real added complexity, and every basic scroll-and-stitch tool has this same limitation.

## Critical constraints

- **The service worker can be killed at any time.** Never hold flow state (screenshot, rectangle,
  metadata) in module-level/global variables in `background.js`. Pass it through `chrome.storage.session`
  between the capture step and `editor.html`.
- **Overlay must not appear in the screenshot.** `content.js` removes the overlay and waits two
  `requestAnimationFrame`s (to let the removal actually paint) before messaging the background to call
  `captureVisibleTab` — don't send that message synchronously with the DOM removal.
- **Crop math must account for both DPI and zoom.** Multiply selection coordinates by
  `rect.devicePixelRatio` (captured from `window.devicePixelRatio` at selection time) when cropping in
  `editor.js` — this single value already accounts for both retina displays and non-100% browser zoom,
  since Chrome folds zoom into `devicePixelRatio`.
- **A second, separate coordinate transform exists in `editor.js` for annotations.** The annotation
  canvas's internal pixel grid (set to the cropped image's native resolution) is often larger than its
  on-screen CSS size (`max-width: 100%` can shrink it), so pointer events must be rescaled via
  `getCanvasPoint()` before being stored as annotation coordinates — don't use `e.offsetX/offsetY`
  directly. This is independent of the capture-time DPI scaling above.
- **Anything sized in canvas-internal pixels that must visually match something sized in CSS pixels
  needs `getCanvasScale()`, not `devicePixelRatio`.** The text tool's annotation font size and position
  previously used `devicePixelRatio` directly and drifted badly from the `.annotation-text-input`
  overlay's actual CSS size/position — `devicePixelRatio` only accounts for retina scaling, not the
  *additional* shrink from `max-width: 100%` on a capture wider than the container. `getCanvasScale()`
  (`canvas.width / boundingClientRect.width`) is the real canvas-px-per-CSS-px ratio at render time;
  `TEXT_INPUT_INSET_X_CSS`/`_INSET_Y_CSS` must stay in sync with `.annotation-text-input`'s actual
  border/padding in `editor.css` if either changes.
- **Text size is adjustable (10–48px CSS, via `FONT_SIZE_MIN_CSS`/`_MAX_CSS`/`_STEP_CSS`), applied to
  the *next* text annotation created — same "current setting" pattern as `currentColor`, not a per-shape
  property editor.** `openTextInput` freezes `currentFontSizeCss` into a local `fontSizeAtOpen` at the
  moment the input is created, and uses that same frozen value for both the input's own `font-size` and
  the eventual committed annotation's `fontSize` — this is deliberate, so a user clicking the stepper
  again while an input is still open can't make the committed text silently different from what they saw
  while typing. `currentColor` doesn't have this same freeze and *can* drift in that scenario; don't
  treat that as a precedent to copy if touching color next — fix it the same way instead.
- **Annotations are data, not pixels, until export.** `editor.js` keeps a plain array of annotation
  objects (`{type, ...}`) redrawn in full on every change (`redraw()`), rather than drawing
  incrementally onto a persistent layer. Add new tools by adding a case to
  `drawAnnotation`/`buildShapeDraft`, not by drawing directly in the pointer handlers.
- **Undo is a snapshot history, not `annotations.pop()`.** An earlier version just popped the array,
  which "undid" a move by deleting the moved shape entirely instead of reverting its position — wrong.
  `pushHistory()` snapshots the *whole* `annotations` array immediately before any change (adding a
  shape, starting a move, clearing), and `undo()` restores the last snapshot wholesale. Every mutation
  site must call `pushHistory()` first — a move's snapshot is taken at `pointerdown` (before
  `translateAnnotation` touches anything) and discarded by `cancelMove()` if Esc cancels it, since
  nothing actually changed. If you add a new kind of mutation, give it the same treatment.
  Dragging itself (`hitTest()` finds the shape; `translateAnnotation()` recomputes position from the
  *original* snapshot plus total pointer delta each `pointermove`, not accumulated per-frame deltas,
  which would drift) doesn't call `pushHistory()` on every frame — only once, at drag start.
- **History snapshots `{annotations, cropRect}` together, not just `annotations`.** This is what lets
  Undo revert a Crop (restoring both the annotation positions *and* the previous view into the image) the
  same way it reverts anything else — don't add a parallel undo mechanism for crop specifically.
- **Cropping never mutates the originally-loaded image.** `originalImage` (the `Image` object from
  `init()`) is decoded once and kept around; `cropRect` is just "what part of `originalImage`, in its
  device-pixel space, is currently shown" — `renderBase()` redraws `baseCanvas`/`annotationCanvas` from
  it at any time, which is both how the initial load renders and how every crop/undo re-renders. Applying
  a new crop *composes* the dragged rect (in current-canvas-local space, i.e. the same space as
  annotation coordinates) onto `cropRect` (which is in `originalImage` space) — `newCropRect = {x:
  cropRect.x + rect.x, y: cropRect.y + rect.y, width: rect.width, height: rect.height}` — rather than
  replacing it, so nested crops (crop, then crop the result again) and undo both work without tracking a
  separate transform chain. Existing annotations are translated by `-rect.x, -rect.y` into the new crop's
  local space at the same time; any that no longer overlap the new bounds are dropped
  (`annotationOverlapsBounds`) rather than kept invisible forever.
- **The crop preview dims the four strips *around* the selection, not a clear+cutout.** Clearing the
  kept rectangle would also erase any annotations already drawn there earlier in the same `redraw()`
  call; four separate `fillRect` strips (top/bottom/left/right of the selection) never touch those pixels.
- **Blur is pixelation, not a Gaussian blur, specifically because pixelation at a large enough block size
  genuinely destroys the underlying detail — Gaussian blur is a well-documented weak form of redaction
  that can sometimes be partially reversed.** Don't swap the implementation for a CSS/canvas blur filter
  to "make it look smoother" without re-considering this.
- **Blur is just another annotation `type` (`{type: "blur", x, y, width, height}`), not a separate
  system.** It deliberately reuses the entire existing vector-annotation machinery — `buildShapeDraft`,
  `shapeIsEmpty`, `getAnnotationBounds` (treated identically to `"rect"` in all three), `hitTest`,
  `translateAnnotation`, `pushHistory`/`undo`, and `applyCrop`'s translate+filter — which is what makes it
  work correctly with Move, Undo, and Crop with zero special-casing in any of those functions.
  `getAnnotationBounds` in particular has no generic fallback case; forgetting to add `"blur"` there
  (easy to do, since the file falls through to the `"text"` branch) would silently call
  `measureText(undefined)` and produce a bounding box with the wrong dimensions, breaking hit-testing and
  crop-overlap filtering for every blur annotation.
- **`drawBlur` reads from `baseCanvas` fresh on every `redraw()`, not a one-time destructive edit.**
  Moving a blur re-samples the new position and leaves the old spot showing the original (never-altered)
  image again — this is correct, expected behavior for a non-destructive vector annotation, not a leak.
  The pixelation only becomes permanent when `redraw()`'s already-rendered `annotationCanvas` gets
  flattened at export time (`flattenToBlob`) — no special handling needed there either, since by then the
  blur is already baked into the canvas pixels like any other annotation.
- **Hit-test tolerance scales with the capture's resolution** (`annotationCanvas.width * 0.01`, same
  pattern as the relative stroke widths in `drawRect`/`drawArrow`), so grabbing a thin line feels
  consistent whether the screenshot is small or large — don't hardcode a fixed pixel tolerance.
- **Restricted pages (`chrome://`, etc.) are checked before injection**, not just caught as a thrown
  error — `background.js`'s `isRestrictedUrl` short-circuits and shows a `chrome.notifications` toast
  instead of attempting `chrome.scripting.executeScript`, since those pages can't run content scripts at
  all and a caught exception alone isn't a "friendly" user-facing message.
- **Notion property names are centralized.** Keep all Notion database property names/types in one config
  object in `notion.js` (see schema in `plan.md` section 6) so a rename in Notion only requires one
  code change. `NOTION_PROPERTIES` holds the *required* columns, checked before every send.
  `OPTIONAL_NOTION_PROPERTIES` (currently just `Assignee`) holds columns that only
  `buildQaDatabaseSchema()` adds when Settings creates a database. Sending neither requires nor fills
  them. Don't move an optional column into `NOTION_PROPERTIES` without a migration story: every existing
  database that lacks it would start refusing to send.
- **Token handling.** The Notion integration token lives only in `chrome.storage.local`, set via
  `options.html`. Never hardcode it, never commit it, mask it in the settings UI.
- **Permissions stay minimal.** `activeTab`, `storage`, `scripting`, `notifications`, `contextMenus`, plus
  the host permission `https://api.notion.com/*` (required for Notion API calls — the one explicit
  exception to avoiding host permissions). `notifications` was added in Step 3, beyond `plan.md` section
  3's original list, specifically so `background.js` can show a toast for "can't capture this page" — a
  page a content script can't be injected into also can't display an in-page error. `contextMenus` was
  added for the visible-area/full-page capture modes' right-click trigger. `identity` (for
  `chrome.identity.launchWebAuthFlow`) and the Worker's host permission were added for Team OAuth
  (`plan.md` section 14). Don't add further permissions
  without a similarly concrete reason.
- **`content.js` is a classic (non-module) script re-injected via `chrome.scripting.executeScript` on every
  trigger**, not loaded once. Its whole body must stay wrapped in an IIFE (top-level `let`/`const` would
  throw "already declared" on a second injection in the same page), and it guards against a second
  overlay stacking via a flag on `window`.
- **Manifest V3 only.** Reject any Manifest V2 patterns (e.g. persistent background pages,
  `chrome.extension.*` APIs).
- **Notion API uses the data-source model (API version `2026-03-11`, pinned in `notion.js`).** Since
  the 2025-09-03 breaking change, a database's schema and rows live under a `data_source_id`, not the
  `database_id` directly — `GET /v1/databases/{id}` only returns a `data_sources` array; fetching
  properties or creating pages requires resolving `data_sources[0].id` first via
  `GET /v1/data_sources/{id}`. Both `testConnection` and `sendCapture` share this resolution via
  `resolveDatabase()` — don't re-derive it elsewhere. Re-check `developers.notion.com` if the pinned
  version is bumped.
- **Notion page creation builds property values from the live schema's types, not hardcoded
  assumptions.** `sendCapture` reads each property's actual `type` (title/rich_text/url/number/date/
  select/status) from the resolved data source and dispatches through `buildPropertyValue` — this is
  specifically so a "Status" property can be either a Status-type or Select-type column (plan.md section
  6 allows either) without special-casing it. Add a new mapped field by adding it to `NOTION_PROPERTIES`
  and `buildPropertyValue`'s `fieldValues`, not by hand-building its JSON shape at the call site.
- **Sending refuses to run with missing properties rather than partially succeeding.** `sendCapture`
  checks for the same missing-properties condition `testConnection` reports, and throws before
  uploading anything if any are missing — this avoids creating a page with a blank title (or similar)
  when a property was silently skipped. Don't change this to skip-and-continue.
- **The file upload flow is two calls, not one.** `POST /v1/file_uploads` creates the upload object
  (JSON body: mode/filename/content_type); the actual bytes go to the *fixed* endpoint
  `POST /v1/file_uploads/{id}/send` as `multipart/form-data` with a `file` field — never the `upload_url`
  from the create response. The `Content-Type` header must be omitted (not set to anything) on that
  second call so `fetch` can generate the multipart boundary itself.
- **Send is guarded against double-submit.** `editor.js` disables `sendButton` synchronously inside the
  submit handler, before any `await`, and only re-enables it on failure — never in a `finally`. This is
  what makes "send twice quickly" not create duplicate Notion pages (see `plan.md` section 8's test
  checklist).
- **The clipboard-copy export is PNG, not the JPEG used for the Notion upload.** The Async Clipboard API
  only reliably supports `image/png` in a `ClipboardItem` — `image/jpeg` isn't broadly readable by other
  apps pasting from the clipboard. `editor.js`'s `exportForClipboard()` is a separate, uncompressed,
  non-resized flatten from `exportFlattenedImage()`; don't merge them to "avoid duplication."
- **Explicit CSP, request timeouts, and message validation are deliberate hardening, not defaults to
  relax.** Following a best-practices audit: `manifest.json` declares `content_security_policy` explicitly
  (`script-src 'self'; object-src 'self'`) rather than relying on MV3's implicit default, even though
  they're currently identical. `notion.js`'s `requestWithRetry` wraps every call in a 20s
  `AbortController` timeout (`fetchWithTimeout`) so a hung connection can't leave `editor.js`'s Send flow
  stuck on "Uploading…" forever. `background.js`'s `runtime.onMessage` listener checks
  `sender.id === chrome.runtime.id` before anything else (defense in depth — nothing external can reach
  it today, since there's no `externally_connectable`, but don't assume that stays true if the manifest
  changes), and `handleRegionSelected` validates `message.rect`'s shape (`isValidRect`) before trusting
  it, rather than passing a possibly-malformed rect through to `editor.js`'s crop math.

## File structure

```
bluenest-bugshot/
  manifest.json
  background.js       # service worker: commands, injection, capture, storage.session handoff
  content.js           # page overlay + drag-to-select
  content.css
  editor.html           # crop + annotate + form (title, severity, notes)
  editor.js
  editor.css
  notion.js             # the only file that talks to the Notion API
  options.html          # token, database ID, reporter name
  options.js
  options.css
  icons/
```

(`plan.md`, `CLAUDE.md`, and `README.md` live at the repo root, one level up from this folder.)

### v2 in-page viewport sizing trap

Use100vw/100vh for the extension iframe, as well as its host. A page’s stable scrollbar gutter
can shrink a fixed iframe sized100%, even when captureVisibleTab still captures the full viewport.
This shifts composer alignment and region coordinates. Native gutter crop tests must disable
Chrome’s hidden-scrollbar default and prove a real reserved gutter before asserting exact pixels.
See `docs/staging/pastael-live-2026-12-09/README.md`.

### v2 fixed/sticky full-page policy

The v1 stitch limitation above remains historical. V2 temporarily makes sticky elements relative
with auto insets, and hides viewport-fixed subtrees after tile one using opacity. Fixed elements
inside transformed/contained ancestors remain natural. Never delete page nodes or flatten screenshot
pixels to remove repetitions. Restore exact untouched inline attributes, preserve unrelated/new
site mutations and retain cancel/worker-loss watchdog recovery. See the sticky native fixture and
`docs/staging/sticky-full-page-2026-12-09/README.md`.
