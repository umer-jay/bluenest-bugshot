# Handoff

_Last updated: 2026-12-09 by Codex (D1 reduction deployed; persistent test profile prepared; live CPU verification in flight; general product gates remain open)_

The "pick up where I left off" note. Read this first if you're taking over, joining mid-stream, or
starting a new session. **Rewrite it, don't append to it.** It should always describe *now*. History
belongs in [DEVLOG.md](DEVLOG.md).

## Where things stand

- **Latest local debugging checkpoint:** [profile, gesture trace and staging review](staging/send-profile-2026-12-09/README.md).
  Fresh dual-image send uses19 D1 statements instead of21, retaining6 provider calls and all
  authorization/ownership/retry checks.121 checks/types/builds and dry-run pass. Umer approved;
  source4e1ac6d now active as7fba9d17, unchanged settings/readback and rollback73e90a8f.
  Native health200, Umer signed in; retained real connection accepted after browser restart. No new send CPU measurement/budget acceptance yet.
  At Umer’s request normal live checks now use a private saved Chrome profile, not repeated fresh
  profiles. Restart retains the marker and real connection; authenticated proof capability200 and connect skips OAuth.
  Owned helper/fixture/tail remain in flight for actual sends. Fresh mode stays explicit for OAuth tests.
  Headed repeat reproduced lost pointer capture mid-drag; editor cancellation was correct. Driver
  now confirms focus, blocks failed annotation verification from sending and records bounded traces.
  Three focused headed repeats pass, plus a controlled capture-loss regression headed/headless.
  OS/browser cause of capture loss remains unconfirmed. No editor UI/permissions changed.

- **CPU optimization deployed and live-measured:** [real result](staging/cpu-live-2026-12-09/README.md).
  Source3c113d7 active as73e90a8f; settings unchanged, rollbacke3255be8 retained.118 source
  checks/types/builds pass. Exactly1 real card per run; both files/reporter/context independently
  verified. Send CPU34/23ms still exceeds10-ms budget; no demonstrated CPU improvement.
  First Rectangle automation failed and sent an unannotated pair; repeat all-tools/privacy/crop
  succeeds. Cause of first gesture failure unresolved. Owned browser/profile/server/tail cleaned.

- **Latest fidelity audit:** [fresh official Figma review](design/fidelity-review-2026-12-09/README.md)
  confirms source geometry and adds grayscale font smoothing.107 checks/types/builds pass.
  Strict full-frame diff21,196 pixels (1.437446%), error3,245,240; **no1:1 acceptance**.
  Approved semantic differences and unrelated renderer/shadow/image/control differences remain.
  Current screenshot/report supersede earlier visual counts below, which remain historical.

- **Real two-image output verified (2026-12-09):** [implementation/evidence](DUAL-OUTPUT.md) passes107
  checks/types/builds. Body uses annotated/cropped PNG; full original attachment omits drawings and
  retains privacy pixelation. Legacy drafts/retries and both-byte/role preservation are verified.
  Company dry-run passes825.62 KiB/132.33 KiB gzip. **Deployed as e3255be8; [real two-image receipt](staging/DUAL-OUTPUT-LIVE.md) verified.**
  [Concrete staging review](staging/DUAL-OUTPUT-DEPLOYMENT.md). New clients require the new capability
  route before forwarding. Annotated115,613 bytes/1584×1124 and original91,442 bytes/2200×1560
  match downloaded bytes exactly, with privacy masks in both and no drawings in the original.
  Live all-tools/pixelation/crop/undo verified; CPU10/7/21ms keeps the budget gate open. Earlier
  live cards below prove the prior single-PNG path only.

- **Real v2 screenshot receipt verified (2026-12-09):** native OAuth/action/capture→company Worker→Notion,
  independently checked properties/reporter and downloaded image hash; [live result](staging/LIVE-SUCCESS.md).
  The annotation checkpoint passed101 local checks; the follow-up above passes107. [UI review and actual
  pixel result](design/annotation-review-2026-12-09/README.md):21,339 differing pixels, no1:1 pass.
  [Owned capture/editor integration](EDITOR-INTEGRATION.md) now persists edits and retries the same
  payload through the background; its automated native session/HTTP test is synthetic. A separate [real saved-editor receipt](staging/LIVE-EDITOR-RESULT.md)
  verifies actual OAuth, edited/reopened fields and exact downloaded image bytes. The [annotation engine](ANNOTATIONS.md)
  now supports all tools, crop/history and durable flattened PNGs. [Real annotated card](https://app.notion.com/p/431d8c3ba71581478611ca0add01d767)
  has exact downloaded bytes; live shapes/text verified, pixelation/crop synthetic-native only. Separate
  original attachment (S-3.3), general fields/files/destinations and in-page integration remain next. IPv4 diagnostic,
  native IPv6/free-plan CPU (12/22 ms first,9/16 warm) and infra/recovery/CI beta gates remain open.

- **Living case study:** [repository story and screenshot archive](CASE-STUDY.md) and
  [Notion edition](https://app.notion.com/p/430d8c3ba7158135bb89cc4bf905d3b0). Umer requests an update
  after every step. Follow WORKFLOW; include real screenshots for visual milestones and explicit limits.
  Axel account access is verified (2026-12-09), with R2 already enabled. Direct Notion relay
  now removes the screenshot R2 requirement. Company staging Worker/D1 are active; old-account
  resources remain untouched.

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
| D1 reduction staging deployment and real CPU | Codex | docs/notion-project-context | 2026-12-09 | Umer approved4e1ac6d. Own deployment/readback/tail, persistent native helper/profile requested by Umer, and deployment/live/case-study docs. Preserve settings/rollback; no permissions or paid plan. |

## Next steps

1. Continue from [the verified two-image receipt](staging/DUAL-OUTPUT-LIVE.md): resolve remaining
   Figma fidelity and general destination/schema/field/file support, then in-page/client capture.
   General product acceptance remains open. Copy for agent stays Phase2. Keep
   [remaining pixel differences](design/annotation-review-2026-12-09/README.md).
2. Complete actual sends/independent downloads and CPU measurements with the verified saved-profile connection on the [deployed D1 reduction](staging/send-profile-2026-12-09/README.md). Latest live34/23ms send still exceeds10-ms budget. Do not guarantee Workers Free. Latest two-image PUT/PUT/POST used10/7/21ms. Upload/send used12/22 ms first and9/16 ms
   warm against the documented10-ms budget. No upgrade authorized or made. Native IPv6 TLS remains
   unresolved; the successful owned test browser had an IPv4-only diagnostic resolver override.
3. Keep GitHub CI execution, full S-8 uncertain-create recovery, final capture/DPI/performance and beta
   acceptance open. Capture collector integration remains held by its separate Inconclusive result.

Latest two-image run: actual native OAuth/Notion, revision17 and both exact PNG/context checks.
9 auth/provider errors, no new capture/editor/send errors. All tools/pixelation/crop now live-verified
on the owned fixture. Browser/profile/server/tail cleaned. Details are linked above.

Earlier single-image annotation run (historical): one card, revision13,213,300-byte PNG/context checks.
6 provider/auth errors before capture, no new editor/send errors. Live diagnostic stopped after text;
pixelation/crop remain separately synthetic-native verified. Owned browser/profile/server cleaned.
See linked result for conditions; earlier Phase0 metrics below remain historical.

Earlier company version0d04837d-c140-42da-aeca-f3c8673321c1 (now rollback reference) includes4c0baa1 redirect compatibility
fix.83 tests/types/builds pass,2 native checks2.7s. All actual live provider responses were real;
Umer completed native consent and no session was seeded. Local sent-state repeat kept one card;
this does not claim live ambiguous-failure recovery. Provider login had6 console/network errors;
no new capture/send errors. Owned profile/browser/fixture/tail cleanup completed.

Standing instruction: commit and push each completed step to the current project feature branch.
No separate push request needed. Verify upstream sync before reporting GitHub is up to date.
Main, force-push and shared-history changes still require explicit approval.
Use the linked live result and living case study for current evidence; earlier failed checks remain
historical. No R2, paid-plan activation, production Worker edit, new permission or version change.

[SPEC.md](SPEC.md) v1.0 is signed off (2026-11-16) and frozen. D9–D21 settle the product and
codebase decisions; D22 consolidates the process. No Created by test or new spec sign-off is pending.

## Watch out for

- **Worker deploys go live for everyone.** Company staging is deployed at the approved host;
  production is separate. New deployments and new permissions still need explicit approval.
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
