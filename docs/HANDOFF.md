# Handoff

_Last updated: 2026-12-08 by Codex (screenshot/auth path prepared; test grants and live P0-D open)_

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
  phases are written down. **P0-A local v2 foundation is now implemented**; product features remain Planned.
  [Scope and checks](FOUNDATION-RESULTS.md).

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
  tests pass. [Evidence/limits](../spikes/video-upload/README.md). Large live proof is recorded below. User approved research-only tabCapture/offscreen;
  real extension passes 14/14 lifecycle assertions and playback after local remux.
  [Extension evidence](../spikes/video-upload/EXTENSION-RESULTS.md). See the current large proof below.

- **Browser duration/live clip:** offscreen chunk-backed repair writes duration/seek indexes without
  ffmpeg; final extension 16/16 and 8 focused tests pass. Small real Notion native video attachment,
  hash round-trip, hosted playback and seeks pass. [Evidence](../spikes/video-upload/DURATION-RESULTS.md).
  That connected single-part route is limited to20 MiB; the separate Chirp-authenticated
  large proof below now verifies multipart. No production/deploy/permission change.

- **Large live recording/upload verified:** real200,645,289-byte VP9 clip, browser metadata repair,
  actual local Worker→Notion20-part upload, pre-forward503 recovery, process restart/resume,
  one native attachment and matching full-download SHA256. Notion-hosted playback and seeks1/18/35s
  pass after loading/driver adjustments; earlier timeouts retained.15 tests and8 large extension
  checks pass. [Result/limits](../spikes/video-upload/LIVE-RESULTS.md). Core research checkpoint complete;
  disk-based Node upload driver, not the product browser uploader. No production/deploy/grant change.

## In flight (active work claims)

Anyone (human or agent) starting a task adds a row here, and removes it when merged or abandoned.
See [AGENTS.md](../AGENTS.md).

| Task | Owner | Branch | Started | Notes |
|---|---|---|---|---|
| Commit checkpoint and activate approved isolated proof grants | Codex | docs/notion-project-context | 2026-12-08 | apps/extension/wxt.config.ts, proof browser tests/policy, fixture harness, docs; no deploy/push |

## Next steps

Local foundation/auth and the [narrow screenshot proof path](SCREENSHOT-PROOF.md) are prepared.
Extension auth, IndexedDB PNG drafts and transport, plus gated Worker R2 upload, destination/schema
checks, full proof-card formatter, Notion queue and durable create ledger are implemented. Root
check passes73 tests, types/builds; staging dry-run passes. Actual Chromium reload/proof-disabled UI
has no observed console/page errors. Capture/identity/IndexedDB and provider responses are mocked
in focused tests; real new-extension screenshot/consent/send are not verified.
**User approved the exact isolated test-build permission patch on 2026-12-08** ("commit and go ahead").
Next apply it and verify privileged browser APIs
and prepare concrete staging OAuth/resources/database configuration before deployment approval.
The patch is unapplied; default grants remain empty and the sender flag unset (valid sends501).
Unknown create outcomes with no visible match remain pending to prevent duplicate cards; full S-8
recovery remains open. GitHub execution/live staging/dedicated Bugs database/P0-D proof still open.
No production resource/grant/deploy/commit/push changes. Capture collector integration remains held.
[Three actual Figma previews](design/README.md) recovered; editor/prototype still stalled, so layer
metadata/measurements/interactions are not fully crawled. UI work remains deferred to Phase1. The [design implementation handoff](design/README.md#implementation-handoff-after-preview-review)
now maps a shared shell/composer, early visual review and screenshot/send states to Phase1, with
video controls in Phase3; SPEC/D20 field semantics remain unchanged.
Workspace/plan/docs are uncommitted; no commit/deploy/push/new grants. Last local checkpoint16aa3a9,
last pushed d02a9c3.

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
