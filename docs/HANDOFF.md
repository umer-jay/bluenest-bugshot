# Handoff

_Last updated: 2026-12-08 by Codex (staging Notion/D1 prepared; R2 activation and live P0-D open)_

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
| Concrete isolated staging setup | Codex | docs/notion-project-context | 2026-12-08 | R2 activation approved; checkout requires user card/billing address. Shared browser left open. Resume private bucket/lifecycle after activation; no Worker deployment/push |

## Next steps

Prepared foundation/auth/screenshot checkpoint committed as6576f08. Umer approved the exact isolated
v2 test grants ("commit and go ahead"): activeTab/storage/identity and the proposed staging host.
The generated toolbar action now opens proof.html; WXT's late manifest hook preserves that action.
[Native screenshot proof](SCREENSHOT-PROOF.md) passes: real activeTab refusal before action, capture
with fixture pixels, native trusted storage/identity redirect getter, real IndexedDB PNG retention,
actual extension reload and exact-byte/Chirp-ID retry. Root check passes75 tests, types/builds;
no observed console/page errors. Owned profile/browser/server cleaned up. Fixed captured-height
metadata from PNG pixels after Chrome reported a different Tab.height. Production v1/SPEC unchanged.
The native test seeds a synthetic session and mocks staging HTTP; it is not live OAuth or a deployed
Worker/Notion send. **Next: prepare concrete staging OAuth integration, workspace/Bugs database,
D1/R2 IDs and lifecycle configuration, then request deployment approval on that reviewed diff.**
Concrete staging setup now has a separate Notion OAuth connection and verified12-property Bugs
schema, plus new D1 database and both remote migrations. Ignored private config dry-run passes;
secrets remain only in ignored local files. R2 API rejects access until dashboard activation
(code10042); Umer approved R2 activation. Subscription button led to mandatory card/billing-address checkout,
left open for Umer in the shared browser. R2 is not activated; no bucket/lifecycle yet.
[Actual inventory and resume steps](STAGING-SETUP.md). No deployment/push. Worker sender flag remains unset (default501).
Unknown creates with no visible match stay pending; full S-8 recovery and live P0-D remain open.
Capture collector integration remains held.
[Three actual Figma previews](design/README.md) recovered; editor/prototype still stalled, so layer
metadata/measurements/interactions are not fully crawled. UI work remains deferred to Phase1. The [design implementation handoff](design/README.md#implementation-handoff-after-preview-review)
now maps a shared shell/composer, early visual review and screenshot/send states to Phase1, with
video controls in Phase3; SPEC/D20 field semantics remain unchanged.
Prepared work is committed as6576f08; this handoff accompanies the approved activation/native-proof
commit. No push/deploy; last pushed d02a9c3.

[SPEC.md](SPEC.md) v1.0 is signed off (2026-11-16) and frozen. D9–D21 settle the product and
codebase decisions; D22 consolidates the process. No Created by test or new spec sign-off is pending.

## Watch out for

- **Worker deploys go live for everyone.** The extension calls the deployed URL directly; there is no
  staging Worker yet. D1 and Notion staging objects now exist; R2 activation remains pending.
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
