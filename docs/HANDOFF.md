# Handoff

_Last updated: 2026-11-15 by Umer (with Claude Code)_

The "pick up where I left off" note. Read this first if you're taking over, joining mid-stream, or
starting a new session. **Rewrite it, don't append to it.** It should always describe *now*. History
belongs in [DEVLOG.md](DEVLOG.md).

## Where things stand

- **v1.6.0 is the latest release** (2026-11-04) and is used by the team as an unpacked extension.
- **Team OAuth:** built, the Worker is deployed, and the consent flow reaches Settings.
  **Not yet verified:** sending a real capture with an OAuth token.
- **Chirp v2:** researched and scoped (2026-11-15). Feasibility, requirements, stack, workflow and
  phases are all written down. **No v2 code yet.**

## In flight (active work claims)

Anyone (human or agent) starting a task adds a row here, and removes it when merged or abandoned.
See [AGENTS.md](../AGENTS.md).

| Task | Owner | Branch | Started | Notes |
|---|---|---|---|---|
| _none_ | | | | |

## Next steps, in order

1. **Verify OAuth end to end:** send a real capture using an OAuth token, then update CLAUDE.md
   "Project status".
2. **Run the 1-hour "Created by" test.** When a page is created with a person's OAuth token, does
   Notion's Created by show that person or the integration? This decides whether Axel's "Reported by =
   Created by" works as is, or whether Chirp fills a People property instead. Token ownership itself
   is decided (D11).
3. **Write `SPEC.md` for Chirp** from Axel's spec, the Figma and D10. Axel signs off.
4. **Spikes:** video recording plus multi-part upload via the Worker, and network capture on a heavy
   Shopify theme.
5. **Phase 0 foundation:** WXT monorepo, CI, tests, staging Worker ([DECISIONS.md](DECISIONS.md)
   D7–D8).

## Watch out for

- **Worker deploys go live for everyone.** The extension calls the deployed URL directly; there is no
  staging Worker yet.
- **Don't create Notion databases from the sidebar** ("+ New page → Table"). They can come back with
  no data source. Use Settings → Create one, or an inline table inside a page.
- **Keep `manifest.json`'s `"key"`.** It pins the extension ID, and the OAuth redirect URI depends
  on it.
- **Full-page capture duplicates sticky headers.** This is a known limitation, not a bug.
- **Notion OAuth refresh tokens expire** after 30 days unused (180 days at most). Users who are away
  will need to reconnect.

## Access a new owner needs

Ask Umer for each of these. Never share them in chat or commit them.
- GitHub repo access.
- Cloudflare account (Worker `bluenest-bugshot-oauth`, its KV namespace, and its Wrangler secrets).
- The Notion public integration (client ID and secret, redirect URI settings).
- The Notion test workspace and QA database.
- The extension signing key in `secrets/` (keeps the extension ID stable).
- Slack #tools-and-ideas, Axel's spec doc, and the Figma file.
