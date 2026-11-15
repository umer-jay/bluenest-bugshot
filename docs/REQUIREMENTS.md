# Requirements

_Last updated: 2026-11-15. Status values: `Done`, `In progress`, `Planned`, `Open question`, `Cut`._

## Part A: v1 Chirp (as built)

### Functional

| ID | Requirement | Status |
|---|---|---|
| R1 | Start a capture from the toolbar icon or a keyboard shortcut | Done |
| R2 | Drag to select a region. Esc cancels. Selections under about 10px are ignored. | Done |
| R3 | The capture matches the selection exactly on retina screens and at any browser zoom | Done |
| R4 | Annotate with text, arrow, and rectangle, using preset colors | Done |
| R5 | Undo every kind of change, including move, clear, and crop | Done |
| R6 | Send to a Notion database: one page per bug, with the screenshot in the body | Done |
| R7 | Fill page metadata automatically: URL, title, browser, OS, viewport, pixel ratio, time | Done |
| R8 | The tester enters title (required), severity, and notes | Done |
| R9 | Settings: connect to Notion, pick the database, set the reporter name | Done |
| R10 | Clear error messages: bad token, database not shared, missing property, rate limit, offline | Done |
| R11 | Copy the annotated image to the clipboard as a fallback | Done |
| R12 | Capture the visible area and the full page (added after the MVP) | Done |
| R13 | Redact sensitive data in a way that can't be reversed (pixelation) | Done |
| R14 | Each teammate signs in to Notion with their own account (OAuth), with no shared token | In progress. Built and deployed; end-to-end send not yet confirmed. |
| R15 | Create a correctly shaped QA database from Settings | Done |

### Non-functional

| ID | Requirement | Status |
|---|---|---|
| N1 | Manifest V3 only, with minimal permissions | Done |
| N2 | Works when Chrome kills the service worker: no flow state held in globals | Done |
| N3 | No duplicate pages when Send is clicked twice | Done |
| N4 | Upload is under about 1 MB for a typical shot (JPEG, max width 1600px) | Done |
| N5 | A hung network call can't freeze the UI (20s timeout) | Done |
| N6 | The Notion client secret never ships in the extension | Done |
| N7 | Restricted pages (`chrome://`, Web Store) show a friendly notification | Done |
| N8 | From spotting a bug to a finished card in under 30 seconds | Done (MVP target) |

## Part B: Chirp v2 (planned; source: Axel's spec and Figma, 2026-11-09)

This is a summary. **The full, itemized record of Axel's asks (A1–A9), with our questions, is
[AXEL_REQUIREMENTS.md](AXEL_REQUIREMENTS.md).** Where the two differ, that file wins. Re-read the live
spec before building, since it may have changed.

### UI

| ID | Requirement | Status |
|---|---|---|
| C1 | Show capture as an in-page popup (jam.dev style), not a new tab | Planned |
| C2 | Screenshot toolbar: color, select, pencil, rectangle, circle, arrow, line, text, blur, undo, redo | Planned |
| C3 | Tab video recording with a trim filmstrip | Planned |
| C4 | Right panel with title, description, attachments, and a drop zone | Planned |
| C5 | Right panel fields: Project (required), Priority, Deadline, Owner, and For (Assignee) | Planned |
| C6 | "Copy for agent" button, and "Create card" with ⌘↵ | Planned |

### Data captured

| ID | Requirement | Status |
|---|---|---|
| C7 | Console logs and errors | Planned |
| C8 | Network requests (fetch/XHR with bodies), failed requests, and a HAR file | Planned |
| C9 | User actions timeline, with sensitive input masked | Planned |
| C10 | DOM snapshot (`page.html`) and the picked element with computed styles | Planned |
| C11 | Shopify theme and cart context (`window.Shopify`, `/cart.js`) | Planned |
| C12 | Environment details | Planned |

### Notion card and sending

| ID | Requirement | Status |
|---|---|---|
| C13 | New schema. Properties: Name, Project (select), Priority (default Medium), Deadline, Assignee, Reported by, Status (Triage), Page URL, Environment, Console errors, Failed requests, Chirp ID. | Planned |
| C14 | Page body: media, description, agent callout, summary, fact sheet, toggles (errors, requests, timeline, element), then files | Planned |
| C15 | Attachments: `chirp-context.json`, `network.har.json`, `page.html`, and the original media | Planned |
| C16 | The Worker owns the Notion token, sends the card, de-duplicates by Chirp ID, and uploads large files in parts | Open question (decision 3) |

### Agents

| ID | Requirement | Status |
|---|---|---|
| C17 | Agents read cards through Notion MCP and a `chirp-fix` skill | Planned |

### Feasibility in a Chrome extension (researched 2026-11-15)

- **Feasible:**
  - The popup (shadow root or iframe).
  - Screenshots.
  - Tab video (`tabCapture` plus an offscreen document and MediaRecorder; Notion accepts `.webm`).
  - Console capture (MAIN-world script at `document_start`).
  - fetch/XHR patching with bodies.
  - Actions timeline with masking.
  - Computed styles.
  - Shopify context.
  - Building the HAR file ourselves.
  - **Recording the whole desktop or another window**, not just the tab. This uses Chrome's
    screen-share picker (the `desktopCapture` permission, or `getDisplayMedia`). Jam's extension
    offers a Tab / Desktop choice. Console and network data still come only from the browser tab.
  - **Microphone narration** while recording, after a permission prompt. This enables Axel's later
    voice-transcript item.
- **Partial:**
  - **Capture from before the click:** needs `<all_urls>`, which can be an optional permission.
    There's no video from before the click. Jam keeps a 2-minute DOM buffer (rrweb) instead.
  - **Documents, images, and service-worker requests:** `webRequest` gives these without bodies.
    Full coverage needs the `debugger` permission.
  - **DOM snapshot:** cross-origin iframes need stitching, and closed shadow roots need CDP.
  - **Event listeners:** need CDP or patching `addEventListener`.
  - **Network speed:** only a coarse reading is available.
  - **Video size:** large videos need multi-part upload.
  - **Video format:** MP4 support varies, WebM needs a duration fix, and trimming needs a re-encode.
- **Not feasible:**
  - Detecting DevTools device emulation.
  - Capturing restricted pages (`chrome://`, Web Store).
- **Platform limits to design around:**
  - **Notion uploads:** single-part up to 20 MB. Max file size is 5 GiB on paid workspaces and
    5 MiB on free ones.
  - **Cloudflare Workers:** request body up to 100 MB on Free and Pro. 128 MB memory. 50 subrequests
    on Free.
  - **Chrome Web Store:** `debugger` and `<all_urls>` trigger in-depth review (third parties report
    1–3 weeks).

### Out of scope

- Shopify store alert system. Cut on 2026-11-15.
