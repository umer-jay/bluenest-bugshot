# Project structure

_Last updated: 2026-12-08 (v1.6.0 and local v2 foundation)_

## Prepared v2 Slack extension client

`apps/extension/src/slack-setup.ts` is a typed client used by explicit authenticated Settings actions using the existing Worker API host,
with identity/credential checks through response decoding and strict shared channel/mapping schemas.
No Slack token, activation or UI control is added. [Evidence](staging/slack-client-2026-12-10/README.md).

## Prepared v2 Slack mapping metadata

`packages/shared/src/slack.ts` holds the separate version2 contracts.
`apps/worker/src/slack-mappings.ts` prepares internal CAS storage/catalog helpers behind
`slack-access.ts`; migration0006 adds metadata and a legacy-compatible delete trigger. Existing
mapping response shape stays unchanged. `slack-mapping-route.ts` now exposes a separate gated GET/POST endpoint. No live migration/config activation. [Evidence and next
provider verification](staging/slack-mappings-2026-12-10/README.md).

## Prepared v2 Slack discovery

`apps/worker/src/slack-directory.ts` is the readonly provider adapter;
`apps/worker/src/slack-route.ts` gates its GET route using the authenticated Notion workspace and
optional Slack bindings. No Slack config, scope or secret is activated. [Evidence and pending
mapping/UI integration](staging/slack-directory-2026-12-10/README.md). Posting remains Phase2.

## Latest v2 attachments

`packages/shared/src/attachments.ts` defines immutable file references/manifests and bounded parts.
`apps/extension/src/local-attachments.ts` owns IndexedDB v2 blob storage/upgrade. Editor background
messages attach/remove by revision; send reuses stored bytes. `apps/worker/src/attachment-assets.ts`
relays authenticated parts to Notion and validates completed references; migration0004 adds only
metadata/progress/leases. [Review](design/attachments-review-2026-12-09/README.md).

## Latest v2 destination slice

`packages/shared/src/destinations.ts` defines catalog/detail/selection contracts.
`apps/worker/src/destinations.ts` discovers and validates accessible sources/projects/schema; the
saved-editor contract/background handles revisioned selection. New send requests negotiate support,
and the existing ledger prevents replaying a Chirp ID into a second source without a new migration.
[Scope and evidence](design/destination-review-2026-12-09/README.md).

## Latest v2 field slice

`packages/shared/src/fields.ts` validates date/person choices, cursors and field options.
`apps/worker/src/composer-fields.ts` exposes safe paginated member/schema options and validates the
selected workspace person. Existing saved-editor contract/background/controller persist these values;
`screenshot-send.ts` writes properties/context. [Scope and evidence](design/fields-review-2026-12-09/README.md).

## Existing v1 layout

```
Bluenest Bugshot/          # repo folder (keeps its old name; renaming it is optional)
├── AGENTS.md              # Rules for AI agents (and humans) working in parallel
├── CLAUDE.md              # Architecture and implementation rules. Read before coding.
├── README.md              # Install and usage for teammates
├── plan.md                # Original MVP build plan (historical scope) + section 14 Team OAuth
├── docs/                  # Living project record. Index: docs/README.md
├── bluenest-bugshot/      # THE EXTENSION. Load this folder unpacked in Chrome.
│   ├── manifest.json      # MV3 manifest: permissions, shortcuts, CSP, fixed "key" (stable extension ID)
│   ├── background.js      # Service worker: shortcuts, context menu, injection, capture,
│   │                      #   full-page stitching, hands data to the editor via storage.session
│   ├── content.js         # Region-select overlay injected into the page (classic script, IIFE)
│   ├── content.css        # Overlay styles
│   ├── editor.html/.js/.css  # New-tab editor: crop, annotate, blur, undo, form, Send, Copy
│   ├── notion.js          # The ONLY file that calls the Notion API (upload, create page, schema)
│   ├── oauth.js           # Notion OAuth through the Worker (launchWebAuthFlow, token, refresh)
│   ├── options.html/.js/.css # Settings: connect, database picker, create database, reporter
│   └── icons/
├── worker/                # Cloudflare Worker "bluenest-bugshot-oauth"
│   ├── src/index.js       # Routes: / , /privacy, POST /exchange, GET /token, POST /refresh
│   ├── wrangler.toml      # Worker config and KV binding (token storage)
│   └── README.md          # Worker setup and deploy
├── secrets/               # GITIGNORED. Local keys (extension .pem). Never commit.
└── .claude/               # Claude Code local settings
```

## Data flow (v1)

```
icon / shortcut / right-click menu
  → background.js ── injects ──→ content.js (user drags a region)
  → background.js: captureVisibleTab (or scroll-and-stitch for full page)
  → chrome.storage.session  {screenshot, rect, page metadata}
  → editor.html opens in a new tab → editor.js crops and annotates
  → notion.js: upload the file → create the page → add the image block
       ↑ token comes from oauth.js (via the Worker) or the manual token in Settings
```

## Where to put v1 changes

| You want to… | Go to |
|---|---|
| Add a capture mode | `background.js`. End by calling `handleRegionSelected()` with a rect. |
| Add an editor tool | `editor.js`: add a case to `drawAnnotation`/`buildShapeDraft`, and `getAnnotationBounds`. See CLAUDE.md. |
| Add or rename a Notion column | `NOTION_PROPERTIES` / `buildPropertyValue` in `notion.js` |
| Change a Settings field | `options.html` + `options.js` |
| Change OAuth | `oauth.js` + `worker/src/index.js`. Read `plan.md` section 14 first. |
| Add a permission | `manifest.json`. Justify it in CLAUDE.md "Permissions stay minimal". |

## Implemented v2 foundation (P0-A)

- Root package/workspace/lockfile and TypeScript configs pin the local toolchain.
- `.github/workflows/ci.yml` runs credential-free checks and a staging dry-run, with no deployment.
- `apps/worker/wrangler.staging.example.jsonc` is a closed staging review template with dummy binding;
  `staging:dry-run` bundles only. Auth/resource preparation is in [STAGING-PREP](STAGING-PREP.md).
- `apps/extension/wxt.config.ts` reads v1's public key/version and emits no permissions/host access.
- `apps/extension/entrypoints/background.ts` answers the foundation readiness message; the Preact
  preview is in `entrypoints/popup/`. No product capture/composer or Notion client exists yet.
- `apps/worker/src/index.ts` exports a module Worker skeleton with a health response and501 fallback;
  `dist/` is a local build artifact. Local auth/validation/workerd tests exist; extension OAuth wiring, real sends and deployed staging remain pending.
- `apps/worker/src/auth.ts`, `auth-crypto.ts` and `session.ts` implement local OAuth/session/refresh
  lifecycle with encrypted tokens and D1; `migrations/0001_auth.sql` owns the local auth schema.
  [Evidence and live gaps](AUTH-RESULTS.md).
- `apps/extension/src/auth.ts`, `proof.ts` and `proof-store.ts` prepare background-owned login,
  owned-fixture capture, IndexedDB draft/bytes and transport; `entrypoints/proof/` is the approved isolated-test toolbar screen, enforced through the final
  WXT manifest hook. The applied review artifact is in `docs/approvals/`.
- `apps/worker/src/notion.ts` and `screenshot-send.ts`, plus `migrations/0002_screenshot.sql`,
  prepare gated authorized uploads, proof formatting, request queue and durable send recovery.
  `tests/fixtures/fixture.html` and `scripts/proof-fixture.mjs` provide only the owned local test page.
- `packages/shared/src/index.ts` exports foundation constants; `@chirp/shared/send` now provides P0-B screenshot send/draft/result schemas.
- `scripts/manifest-policy.test.ts` checks the built artifact. `tests/e2e/foundation.spec.ts` checks
  popup/worker/reload in isolated Chromium. Root Vitest/Playwright configs wire those local checks.

[Setup](ONBOARDING.md#v2-foundation-development), [verified scope](FOUNDATION-RESULTS.md).

## First editor review slice — 2026-12-09

- `apps/extension/src/editor/Editor.tsx`, `editor.css`, `assets.ts` and `assets/` contain the reusable
  live shell/composer and bundled design assets/fonts. It receives media/schema/reporter/draft/send
  callbacks; it does not call Notion or manage service-worker flow state.
- `apps/extension/entrypoints/editor/` mounts an isolated shadow-root preview with demonstration data
  and an intentionally rejected send for query-free review mode. Open saved editor from proof.html
  uses the saved tab/Chirp ID to mount `src/editor/SavedEditor.tsx` with the actual IndexedDB PNG.
  `editor-contract.ts`/`editor-background.ts` validate and serialize bounded revisioned edits/send
  under the existing background Web Lock. `proof-store.ts` retains optional fields/revision/freeze
  metadata without a DB migration. [Integration](EDITOR-INTEGRATION.md). The toolbar entry remains `proof.html`.
- `src/editor/AnnotatedEditor.tsx` owns pointer/text/tool interaction; `annotations.ts` validates bounded
  image-coordinate scene/history, paints and snapshots exact flattened pixels. `EDITOR_ANNOTATE`
  stores raw source/history, annotated PNG and protected original atomically under the shared revision lock.
  Transport2 and /v1/proof/outputs gate the two-image path; Worker formats distinct body/file references.
  [Deployment, live verification and scope](DUAL-OUTPUT.md). [Evidence/limits](ANNOTATIONS.md).
- `apps/extension/public/licenses/` distributes Inter Tight's OFL with the build.
- `tests/e2e/editor.spec.ts` verifies native behavior/reload; `scripts/pixel-diff.ts` compares exact
  decoded source/actual PNGs. [Review/evidence](design/editor-review-2026-12-09/README.md).
- The foundation section above describes earlier slices. Actual staging/auth/send are verified
  separately; the editor is now wired to the narrow owned-fixture proof, with storefront injection
  and general product adapters still pending.

## Target v2 product layout (D21; product features still Planned)

```
apps/
  extension/      # WXT + TypeScript + Preact (popup rendered in a shadow root)
    entrypoints/  # background, content (MAIN + isolated world), offscreen (video), options
    src/capture/  # console, network, actions, dom, shopify, video
    src/composer/ # popup UI (toolbar, panel, attachments)
  worker/         # sends cards, holds the token, de-duplicates by Chirp ID, multi-part upload
packages/
  shared/         # types: Chirp payload, Notion schema, message contracts
docs/
  adr/ (or DECISIONS.md)
```

v1 remains in `bluenest-bugshot/` until v2 replaces it.

- `scripts/editor-fidelity-probe.mjs`: disposable Chromium CSS experiments with strict full-frame pixel metrics; diagnostics only, not acceptance.

- `scripts/profile-send.mjs`: synthetic local workerd V8 send profiling using the pinned Wrangler runtime, with no live provider calls.
- `scripts/live-annotation-guard.ts`: diagnostic-only per-report safety gate after interrupted annotation verification; used by both live-helper send commands.

- `apps/extension/src/capture-{geometry,page,engine}.ts`: bounded pixel geometry, isolated source-page
  transaction/watchdog and trusted worker crop/stitch. `editor/CapturePicker.tsx` selects the mode.
- `tests/e2e/capture-modes.spec.ts`: native pixel/cancellation/limit/worker-stop regression.
  `scripts/capture-modes-live.mjs`: owned two-mode retained-login staging delivery check.

- `apps/extension/src/editor/thumbnail.ts`: bounded display-only square image downsampling; uploaded Files remain unchanged. `assets/figma-native/` supplies source PNG icons at DPR1 with SVG fallback for dense screens.

- `scripts/visual-cleanup-live.mjs`: retained-login native capture/date/PNG/PDF/reopen/send verification on owned staging. `verify-teammate-setup.mjs` optionally verifies exact expected title/deadline and each original attachment download.

- `scripts/pastael-live.mjs`: bounded real public storefront/native staging three-mode acceptance;
  explicit owned destination, no Shopify writes. `scripts/verified-download.ts` validates complete
  bodies or strict nonoverlapping ranges before caller SHA256 checks; its tests reject truncation
  and wrong ranges. `verify-teammate-setup.mjs` separates receipt-only from complete-file evidence.

- `capture-page.ts` now normalizes full-page sticky flow and viewport-fixed repeats transactionally,
  with exact attrs/ownership-aware restore. Native tests cover fixed descendants and site mutations.
  `pastael-live.mjs` accepts an explicitly bounded subset of capture modes for focused real retests.
