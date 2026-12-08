# Project structure

_Last updated: 2026-11-15 (v1.6.0)_

## Repo layout today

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

## Where to put things

| You want to… | Go to |
|---|---|
| Add a capture mode | `background.js`. End by calling `handleRegionSelected()` with a rect. |
| Add an editor tool | `editor.js`: add a case to `drawAnnotation`/`buildShapeDraft`, and `getAnnotationBounds`. See CLAUDE.md. |
| Add or rename a Notion column | `NOTION_PROPERTIES` / `buildPropertyValue` in `notion.js` |
| Change a Settings field | `options.html` + `options.js` |
| Change OAuth | `oauth.js` + `worker/src/index.js`. Read `plan.md` section 14 first. |
| Add a permission | `manifest.json`. Justify it in CLAUDE.md "Permissions stay minimal". |

## Planned layout for Chirp v2 (decided, D21; not built yet)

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
