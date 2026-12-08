# Handoff

_Last updated: 2026-12-08 by Codex (capture work committed; video local feasibility verified, permission step pending)_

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
- **Measurement redesign implemented (2026-12-08):** contract/schema, failure-aware validator,
  separate collector/report runners and isolated client pilot. Nine automated tests and six browser
  controls pass. All 168 matrix blocks/16,800 calls and 96 reporting/persistence probes complete;
  masking/caller/reader checks pass. Collector/worker/bridge unchanged.
- **Acceptance Inconclusive:** all 16 client attempts ran, 10 completed. Pastael 7/8 retained cart;
  one setup timeout and variable rejection baseline. Allbirds 3/8 completed; five occlusion failures.
  Items unchanged, note/attribute drift also occurs natively. No valid full store pairing; target
  scope unresolved. No capture integration pass. [Result](../spikes/capture/REDESIGN-RESULTS.md).
  Capture/measurement checkpoint committed locally as 6106856; d02a9c3 remains last pushed.

- **Video/upload local phase:** owned Web API recording survives source navigation; duration/seeking
  verified after local ffmpeg remux. 200-MiB fixture uploads through actual local Wrangler Worker
  in 10-MiB parts with matching hash, 503 retry and worker-restart/controller-reload resume. 3 relay
  tests pass. [Evidence/limits](../spikes/video-upload/README.md). No live Notion or real extension
  path claimed. Overall spike remains open; tabCapture/offscreen approval is the next boundary.

## In flight (active work claims)

Anyone (human or agent) starting a task adds a row here, and removes it when merged or abandoned.
See [AGENTS.md](../AGENTS.md).

| Task | Owner | Branch | Started | Notes |
|---|---|---|---|---|
| Video/upload local feasibility | Codex | docs/notion-project-context | 2026-12-08 | Local phase complete; awaiting explicit tabCapture/offscreen grants for disposable extension; live Notion still unverified |

## Next steps

Capture/measurement research is committed; its acceptance remains Inconclusive. Video/upload local
feasibility is verified and the extension source/permission proposal is ready. Obtain explicit
approval under AGENTS before generating/loading the disposable extension's tabCapture/offscreen
manifest, then test real offscreen recording and worker death. Live Notion upload/attachment/playback
and a browser/Worker duration solution remain unverified. [Scope/evidence](../spikes/video-upload/README.md).
No production deployment or push is authorized by the commit request. Broader capture acceptance
and original QA-database/OAuth follow-ups remain open.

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
