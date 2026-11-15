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
2. **All product decisions are made** (D9–D20). "Reported by" is a People column Chirp fills (D20),
   so no "Created by" test is needed.
3. **Get Axel's sign-off on [SPEC.md](SPEC.md)** (draft 0.1 written 2026-11-15), including the six
   assumptions in its §7.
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
