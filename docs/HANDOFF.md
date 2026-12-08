# Handoff

_Last updated: 2026-12-09 by Codex (direct Notion relay verified locally; company staging/live P0-D open)_

The "pick up where I left off" note. Read this first if you're taking over, joining mid-stream, or
starting a new session. **Rewrite it, don't append to it.** It should always describe *now*. History
belongs in [DEVLOG.md](DEVLOG.md).

## Where things stand

- **Living case study:** [repository story and screenshot archive](CASE-STUDY.md) and
  [Notion edition](https://app.notion.com/p/430d8c3ba7158135bb89cc4bf905d3b0). Umer requests an update
  after every step. Follow WORKFLOW; include real screenshots for visual milestones and explicit limits.
  Axel account access is verified (2026-12-09), with R2 already enabled. Direct Notion relay
  now removes the screenshot R2 requirement; existing staging D1 remains in the old account.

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
| Concrete isolated staging setup | Codex | docs/notion-project-context | 2026-12-08 | Approved activation: extension config/proof URL, e2e and scripts/manifest-policy.test.ts, company Worker deploy/auth/live proof and docs. Preparation committed50c5487. Review: docs/staging/COMPANY-DEPLOYMENT-REVIEW.md; Tracing native transport reset: scripts/live-proof.mjs, private net diagnostics, staging/worker fix only if evidence requires, docs/case-study. Staging deployed; See docs/staging/LIVE-RESULT.md. No push |

## Next steps

The Phase0 screenshot proof now relays PNG bytes from Chrome through the Worker directly to
Notion, with no R2 binding. D1 retains only immutable ownership/hash/file-ID/expiry and the send
ledger; Chrome retains draft bytes. D27 supersedes D26’s temporary-R2 choice for this narrow proof.
[Result and tradeoffs](DIRECT-UPLOAD.md). Full check passes82 tests/types/builds (10 root,20 extension,
50 actual no-R2 workerd/D1 and2 native Chromium). Native capture/reload/exact-byte retry passes;
Notion responses/session remain synthetic in those tests. No live v2 card or free-plan CPU proof.

**Next:** concrete company-account staging D1/Workers hostname/callback and extension host review,
then required deployment/host approval, followed by real OAuth/capture/send and independent receipt
verification. Axel account5ece423fd08e9afa3c6641223740cd57 is accessible, Workers Free/R2 enabled.
Company D1 f6a863d2-65ce-4968-9515-0a23e8b9fd77 now has all3 migrations; old D1 remains untouched.
Company hostname/callback are verified. [Deployment review](staging/COMPANY-DEPLOYMENT-REVIEW.md)
contains the proposed live config and unapplied new-host patch. Private default config has no R2,
company Worker is now deployed with the approved host/secrets/proof gate (version726bb56e-4696-4566-9505-37537c3ced8e).
HTTP/1.1 health/auth-start pass; native Chrome auth/start fails ERR_CONNECTION_RESET before consent.
[Live attempt and screenshot](staging/LIVE-RESULT.md). No live session/card/CPU acceptance.
Owned browser/profile/server cleanup complete; IPv4-only disposable-browser diagnostic unblocks the native path; general IPv6 compatibility remains open.
Redirect compatibility flag fix4c0baa1 is deployed as0d04837d-c140-42da-aeca-f3c8673321c1 (83 checks pass).
Umer signed in inside the current native test window; waiting for staging-only page consent, then capture/send. No production or push change.
No bucket/lifecycle is needed for the screenshot gate. Unknown creates with no visible match stay
pending; full S-8 recovery remains open. Preparation50c5487, host activationc09c9bb and deployment1e2dc81 are committed. The live diagnostic
checkpoint is committedfa07868 under Umer’s new every-step preference. Last pushedd02a9c3; no push requested.

**Frontend redesign starts after the live P0-D screenshot gate.** The recovered Figma references
map Phase1 to the shared in-page shell/composer, screenshot tools and send/error/restored states.
Video is Phase3, and the context collector remains held by its separate Inconclusive result.
[Design handoff](design/README.md#implementation-handoff-after-preview-review).

[SPEC.md](SPEC.md) v1.0 is signed off (2026-11-16) and frozen. D9–D21 settle the product and
codebase decisions; D22 consolidates the process. No Created by test or new spec sign-off is pending.

## Watch out for

- **Worker deploys go live for everyone.** The extension calls the deployed URL directly; there is no
  staging Worker yet. Company D1 and Notion staging objects exist; deployment/new-host approval is pending.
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
