# Features

_Last updated: 2026-12-08. For release notes, see [CHANGELOG.md](CHANGELOG.md)._

## Shipped (v1.6.0)

### Capture

| Feature | How | Since |
|---|---|---|
| Region select | Toolbar icon or Cmd/Ctrl+Shift+U. Drag on the page; Esc cancels. | v1.0.0 |
| Visible area | Right-click the toolbar icon, or Cmd/Ctrl+Shift+Y | v1.2.0 |
| Full page | Right-click the toolbar icon, or Cmd/Ctrl+Shift+F. Scrolls and stitches up to 25 screens or 30,000px. | v1.2.0 |
| Restricted-page notice | A system notification on `chrome://` and Web Store pages | v1.0.0 |

**Known limitation:** fixed or sticky headers appear again at each stitch seam in full-page captures.

### Editor (opens in a new tab)

| Feature | Notes | Since |
|---|---|---|
| Text | Click to place. Size is adjustable from 10 to 48px. | v1.0.0 (size control in v1.1.0) |
| Arrow and rectangle | Preset colors, default red | v1.0.0 |
| Move | Drag an existing annotation. Esc cancels. | v1.1.0 |
| Undo | A snapshot history that covers add, move, clear, and crop | v1.1.0 |
| Crop | Can be nested and undone, and doesn't change the original image | v1.3.0 |
| Blur | Real pixelation, so it can't be reversed | v1.4.0 |
| Copy image | Copies a PNG to the clipboard | v1.0.0 |

### Notion

| Feature | Notes | Since |
|---|---|---|
| Send to Notion | Uploads the image, then creates the page with properties and the image block | v1.0.0 |
| Schema-aware properties | Status can be a Status or a Select column. Missing columns block the send. | v1.0.0 |
| Connect with OAuth | Through the Cloudflare Worker. The manual token stays available as an Advanced fallback. | v1.5.0 |
| Database picker | A dropdown built on Notion search | v1.5.0 |
| Create QA database | Created inside a chosen page, including an Assignee column | v1.6.0 |

### Reliability and security

| Feature | Since |
|---|---|
| Explicit CSP | v1.1.1 |
| 20s request timeout | v1.1.1 |
| Sender and message validation | v1.1.1 |
| Double-submit guard | v1.0.0 |
| Retry on rate limit (429) | v1.0.0 |

## Planned (Chirp v2)

[SPEC.md](SPEC.md) §6 defines phase order; [BUILD.md](BUILD.md) is the working checklist.
Later opt-ins and ideas below are outside the signed-off release.

| Feature | Phase | Status |
|---|---|---|
| Foundation: WXT + TypeScript, tests, CI, staging and production | 0 | In progress: P0-A workspace and P0-B local contracts/draft/Worker checks verified; CI/staging/live send remain Planned ([evidence](FOUNDATION-RESULTS.md)) |
| In-page popup, new composer, new schema, send through the Worker | 1 | In progress: owned-fixture capture/editor/durable edit/send integration verified locally; annotations/general fields/in-page entry/live editor receipt remain ([scope](EDITOR-INTEGRATION.md)) |
| Console, network, actions, DOM, and Shopify capture (from the click) | 2 | Planned |
| Tab video with trim | 3 | Planned |
| Opt-in always-on buffer, and deep capture through `debugger` | After v2; no budget set | Planned |
| Copy for agent | 2 | Planned; Umer reaffirmed it is required (2026-12-09). Copies the report link/summary/diagnostics for an AI coding tool. |
| Shared `chirp-fix` skill | 3 | Planned |
| Destination picker (database and project) with per-site defaults; Settings can create a database or connect an existing one, with "Add the missing columns" (D17) | 1 | Planned |
| Slack channel setup and composer toggle (D13) | 1 | Planned |
| Slack notification delivery (D13) | 2 | Planned |

## Ideas (seen in Jam, not in Axel's spec)

Outside the current release. The optional snippet is a later decision (D12); other ideas are
uncommitted and need Axel's agreement before entering the build checklist. None blocks v2.

| Idea | How Jam does it | How Chirp could do it | Limit | Status |
|---|---|---|---|---|
| **Desktop recording** | In the extension popup: "Record Desktop", with a Tab / Desktop area choice and a microphone toggle | Chrome's screen-share picker (`desktopCapture` / `getDisplayMedia`), in the same extension | Console and network data come only from the browser tab | Open question |
| **Recording links** for people without the extension (e.g. clients) | "Create recording link". Optional name (e.g. "Ticket #4215"). Recording happens on Jam's hosted page (`recorder.jam.dev`), with a choice of destination folder. | The Worker hosts a recorder page per link, carrying project and name. It records via `getDisplayMedia` and files the result as a Chirp card in Notion. | Video and voice only. No console or network data unless the site has a Chirp snippet (e.g. a Shopify theme snippet). | Open question |
| **Site snippet** (like the Jam SDK) | A few lines in the site's `<head>`, with domain verification. Gives logs and auto-blurring for links from that domain. | A Chirp script in BlueNest-managed Shopify themes. It keeps a rolling buffer of console, network and actions; the extension or a recording link reads it when a chirp is filed. Masks personal data at the source. | Only on sites we control; must be installed and maintained per theme. In return, it gives before-the-click data with no extension permissions. | **Planned (optional), phase 4** (D12) |
| **Agent proof of work** | Jam's CLI agent skills "record proof of their work" | `chirp-fix` attaches a screenshot or test output to the Notion card when moving it to In review | Depends on the agent's environment | Open question |
| **Optional AI summary and repro steps** | A workspace toggle | An extra AI section, alongside Axel's deterministic summary line | Axel chose a non-AI summary (A5.4), so it needs his OK | Open question |

## V2 annotation development checkpoint — 2026-12-09

[Owned saved editor](ANNOTATIONS.md): color, Move, Pencil, Rectangle, Circle, Arrow, Line, Text/size,
Pixelate, Crop and bounded persistent Undo/Redo are implemented in the narrow staging path. Exact
flattened pixels survive failed-send retry/reload in the native synthetic test. A real shapes/text
report has an independently matched Notion PNG; live pixelation/crop were not reached. Original/history
remain local; separate original attachment S-3.3, all screenshot modes/client/DPI/performance, general
fields/files and in-page capture remain open. This is not a v1 release or full Phase1 acceptance.

## V2 two-image development checkpoint — 2026-12-09

[Separate outputs](DUAL-OUTPUT.md) are implemented and locally verified: annotated/cropped PNG in
body, full unannotated original attachment with privacy pixelation retained.107 checks pass. Exact
byte/role preservation, legacy draft upgrade and failure/reload/retry are verified with synthetic
provider/session responses. The new capability route, Worker deployment and real dual-file receipt
remain pending approval; this does not mark S-3.3 or Phase1 accepted live.

## V2 live two-image checkpoint — 2026-12-09

[Real owned-fixture receipt](staging/DUAL-OUTPUT-LIVE.md) now verifies both downloaded files exactly,
with pixelation preserved in the full original and all drawing/crop tools exercised live. Approved
staging versione3255be8 is active. Source gate107 checks; live PUT/PUT/POST CPU10/7/21ms keeps the
project budget gate open. General client/DPI/performance, Figma, CI/recovery and beta remain pending.
