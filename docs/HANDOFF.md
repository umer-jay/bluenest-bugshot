# Handoff

_Last updated: 2026-12-08 by Codex (persistent worker/BFCache research verified)_

The "pick up where I left off" note. Read this first if you're taking over, joining mid-stream, or
starting a new session. **Rewrite it, don't append to it.** It should always describe *now*. History
belongs in [DEVLOG.md](DEVLOG.md).

## Where things stand

- **v1.6.0 is the latest release** (2026-11-04) and is used by the team as an unpacked extension.
- **Team OAuth:** verified end to end on 2026-12-08, including a real annotated screenshot sent
  after reloading the local build, Notion image/metadata checks, and a clean service-worker console.
  [Verified card](https://app.notion.com/p/42fd8c3ba7158122952bc0dc0fd56331). One send failed with "Failed to fetch"; retry preserved the draft
  and created one card. The original saved database is inaccessible; verification used a dedicated
  [test database](https://app.notion.com/p/42fd8c3ba715812f9b76c327e4d9fea3), and the original setting was restored.
- **Chirp v2:** researched and scoped (2026-11-15). Feasibility, requirements, stack, workflow and
  phases are all written down. **No v2 code yet.**

- **Notion context:** a private [project hub](https://app.notion.com/p/42fd8c3ba71581dd818ac4828602d80b) now holds a 2026-12-08
  snapshot of the project record, signed-off spec, decisions, setup and history. The build checklist and workflow were refreshed on the same date. It is not
  automatically synchronized; repository docs remain the maintained engineering record.
- **Capture lifecycle follow-up (2026-12-08):** isolated persistent research build passes 22/22
  lifecycle checks, including forced worker termination, actual BFCache restoration, consent/stop,
  origin revocation and cached-hook cleanup. Collector regression checks pass 54/54 in normal and
  isolated Chrome. [Latest evidence](../spikes/capture/LIFECYCLE.md). No production files or
  permissions changed; the research build uses a fresh profile and a subset of existing permissions.
- **Performance/client status:** prior Pastael functional checks and Allbirds 300–400 µs fetch p95
  observations are in [URL-FOLLOWUP.md](../spikes/capture/URL-FOLLOWUP.md). They precede the latest
  collector changes. The under-200-µs target, earliest requests and production integration remain
  open. Scripted Pastael rejection signals remain unclassified. Accumulated work is maintained
  on `docs/notion-project-context`; publication was authorized by Umer's go-ahead.

## In flight (active work claims)

Anyone (human or agent) starting a task adds a row here, and removes it when merged or abandoned.
See [AGENTS.md](../AGENTS.md).

| Task | Owner | Branch | Started | Notes |
|---|---|---|---|---|
| _none_ | | | | |

## Next steps

OAuth and the tested capture/lifecycle research paths are verified. Keep the overall capture gate
open. Next: a bounded performance/earliest-request validation slice for the changed collector, then
real-client integration checks. Run the separate video/upload spike before Phase 0. Full browser
restart, extension reload/update and concurrent lifecycle stress remain outside the verified scope.
Original QA-database and OAuth fetch-failure follow-ups also remain.

[SPEC.md](SPEC.md) v1.0 is signed off (2026-11-16) and frozen. D9–D21 settle the product and
codebase decisions; D22 consolidates the process. No Created by test or new spec sign-off is pending.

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
