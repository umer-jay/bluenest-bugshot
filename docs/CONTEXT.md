# Context

_Last updated: 2026-12-08_

## What this is

**Chirp** is a Chrome extension (Manifest V3) for BlueNest Agency's QA work. A tester
captures part of a web page, annotates it, and sends it to a Notion database as a bug card. Page
metadata is filled in automatically: URL, title, browser, OS, viewport, pixel ratio, and timestamp.

**Name:** Chirp, as Axel suggested. Adopted 2026-11-15. It was previously called "Bluenest Bugshot",
and its working title was "QA Screenshot to Notion". Some technical names keep the old one on
purpose: the `bluenest-bugshot/` folder, the Worker `bluenest-bugshot-oauth`, and the repo folder.
Renaming them would break OAuth and existing installs. v1 (built, up to v1.6.0) and v2 (Axel's
redesign, below) are both Chirp.

## People

- **Umer Javed** builds the extension and the Worker. He owns the Cloudflare account and the Notion
  public integration.
- **Axel** is the agency lead. He wrote the Chirp v2 spec and the Figma designs.
- **QA testers and the team** are the users.

## Where things live

| Thing | Location |
|---|---|
| Extension source | `bluenest-bugshot/` (vanilla JS, no build step) |
| OAuth backend | `worker/` (Cloudflare Worker `bluenest-bugshot-oauth`, with KV for token storage) |
| Privacy policy | Served by the Worker at `/privacy` |
| v2 spec | "Chirp → Notion: data and agent spec" (Claude Doc by Axel), linked from Slack #tools-and-ideas, 2026-11-09 |
| v2 design | Figma "BlueNest Bug Reporter" (file key `wDPf3PQbym860jK1TwrA6s`). Screens 2:17532 (screenshot), 2:17667 (video and drop zone), 2:18903 (video and attachments) |
| Secrets | `secrets/` (gitignored), plus Wrangler secrets on the Worker. Never committed. |

## Current state (v1.6.0, 2026-11-04)

- **Built:**
  - Three capture modes: region, visible area, and full page.
  - Editor tools: text, arrow, rectangle, move, crop, blur, and undo.
  - Notion send.
  - Copy to clipboard.
  - Team OAuth through the Worker.
  - Database picker.
  - Create a QA database from Settings.
- **OAuth send verified 2026-12-08:** a real annotated capture from the reloaded local build
  reached Notion with correct metadata. One "Failed to fetch" recovered on retry with the draft
  intact. The original saved database is inaccessible; tests used a dedicated database, then
  restored the original setting. See [DEVLOG.md](DEVLOG.md) for evidence and follow-ups.
- **Distribution:** loaded unpacked by the team. A privacy policy exists for a possible Chrome Web
  Store submission, but the extension isn't listed.
- **Size:** about 3,200 lines of JS, HTML, and CSS across the extension and Worker. 18 commits between
  2026-10-30 and 2026-11-04.

## Where it's heading: Chirp v2

On 2026-11-09, Axel proposed a redesign that makes the tool behave like jam.dev:

- **An in-page popup** instead of a new-tab editor.
- **Captures more than a screenshot:** console errors, network requests, user actions, DOM, Shopify
  theme and cart data, a picked element, and tab video.
- **A richer Notion page** with a new schema: Project, Priority, Deadline, Assignee, Status, Chirp ID,
  and more. Context files are attached: `chirp-context.json`, `network.har.json`, `page.html`, and the
  original media.
- **Server-side send:** the Worker owns the Notion token and does the sending, with de-duplication by
  Chirp ID.
- **AI agents can fix bugs from cards** through Notion MCP, a `chirp-fix` skill, and a "Copy for agent"
  button.

The build contract is [SPEC.md](SPEC.md); feasibility history is in [RESEARCH.md](RESEARCH.md).
Use [BUILD.md](BUILD.md) for work order and [WORKFLOW.md](WORKFLOW.md) for the development loop.

**Out of scope:** a Shopify store alert system that Axel also floated. On 2026-11-15, Umer confirmed
this project is the bug tool only.

## Decided with Axel (2026-11-15, see D10 in [DECISIONS.md](DECISIONS.md))

- **Device emulation:** cut. Record the size of the window being reviewed instead.
- **Platform:** Chrome extension, not a desktop app.
- **Recording start:** the first release records from the click. An always-on buffer comes later, as
  an opt-in.
- **Deep capture:** the full network log and event listeners wait for a later opt-in "deep capture"
  mode.
- **Video format:** WebM is OK instead of MP4.
- **Real mobile devices:** not needed for now. Confirmed by Umer, 2026-11-15.
- **Notion access:** each person connects their own Notion account, and the Worker sends cards as
  that person (D11).
- **Theme snippet:** optional, off by default, in the later "always on" phase (D12). Mention it to
  Axel as an FYI before building.

- **Slack posting:** channel dropdown per project, on by default, toggle per chirp (D13).
- **Chrome Web Store listing:** private to the BlueNest domain for now; public maybe later (D14).

## Current reading path

Product decisions D9–D21 are settled. [SPEC.md](SPEC.md) v1.0 was signed off on 2026-11-16 and is
frozen. D21 chooses a fresh WXT + TypeScript codebase, carrying over proven v1 behavior and identity.
Read [BUILD.md](BUILD.md) for the ordered checklist, [WORKFLOW.md](WORKFLOW.md) for the development
loop, and [HANDOFF.md](HANDOFF.md) for live status. See [HANDOFF.md](HANDOFF.md) for current spike results and open validation; technical findings
do not change the frozen spec.
