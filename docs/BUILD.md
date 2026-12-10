# Build checklist

_Last updated: 2026-12-10. Aligned Figma frame created; exact aligned diff16,913 remains failed.238 checks valid._

This is the short route through the work. [SPEC.md](SPEC.md) v1.1 keeps the signed-off product scope with D28’s approved transport amendment;
its acceptance checks, schema, limits and exclusions still apply. This checklist changes no requirement.
Use [WORKFLOW.md](WORKFLOW.md) for the development loop and [HANDOFF.md](HANDOFF.md) for live status.

## Immediate priority: stay on Free

Axel’s dashboard confirms Workers Free; Umer requires staying on it. The
[direct saved editor](staging/direct-editor-2026-12-09/README.md) is now deployed and real-provider
verified: selected fields/destination, both screenshots, image/TXT/22MB PDF and exact context downloads,
real refresh, and restart/repeat with no provider requests.44 controls measured1–5ms CPU, fitting10ms
in this sample. Old frozen drafts retain relay; no general Free/cold-OAuth/quota guarantee. Continue
strict Figma parity and remaining context acceptance, while keeping broader
networking/recovery/beta acceptance open. Hosted foundation checks are now [verified](staging/phase1-acceptance-2026-12-10/README.md); live provider CI is separate. No paid upgrade or feature/safety waiver.

## Work in this order

Current checkpoint: [aligned reference and native button paint](design/aligned-button-2026-12-10/README.md).
Downloads and once-only full-page captures are verified. User-approved editable frame44:14 exists;
original tree/export preserved exactly. RGB precision survives bundling. Full238 checks valid;
follow-up build/native editor+proof2 pass. Strict aligned16,913/error357,843 and original18,702
comparisons still fail. No masks/tolerance/reference waiver; remaining native rendering comes next.
The 2026-12-10 [overnight run](overnight-run-2026-12-10.md) is now explicitly authorized to time-box
remaining visual investigation and continue screenshot-to-Notion checks with failures recorded.
Pixel requirements remain unchanged. Do not ask for the same semantic/reference approval again.
Current [Phase1 evidence matrix](staging/phase1-acceptance-2026-12-10/README.md) reconciles actual results
and remaining gates. [Native lost-receipt Retry](staging/receipt-retry-2026-12-10/README.md) found and fixed an identity-projection
bug; same-card recovery/file proof passes. [Relay counterpart rollout](staging/relay-projection-2026-12-10/README.md)
is verified; a live legacy fault case remains unverified. [Direct upload worker-stop recovery](staging/upload-recovery-2026-12-10/README.md) now passes with one
card/exact files. [Rapid native submit](staging/rapid-submit-2026-12-10/README.md) also produces exactly1card for3form
events. [Restricted-page native API/guard checks](staging/restricted-pages-2026-12-10/README.md) pass; visible
OS toast remains a manual beta check. [Hosted readiness correction](staging/image-readiness-2026-12-10/README.md) is green at e14fe6c.
[Healthy latency sample](staging/healthy-latency-2026-12-10/README.md): frame104ms, submit13.93s, full
automated path23.70s. Full-path15s gate remains open. Profile metadata/send before changing guards. Do not
repeat successful sends blindly.
Older phase/CPU results below remain historical checkpoints, not waivers of the spec.

- [x] **1. Verify the existing OAuth send.** Verified on 2026-12-08 after reloading the local build:
  annotated region capture, OAuth-only send, Notion image/metadata, and service-worker console.
  [Evidence card](https://app.notion.com/p/42fd8c3ba7158122952bc0dc0fd56331). Retry after one "Failed to fetch" kept the draft and created one card.
  The intended saved database remains inaccessible; tests used a dedicated database, then restored
  the original setting. Follow-ups and complete evidence are in [DEVLOG.md](DEVLOG.md).
- [ ] **2. Complete the capture spike.** Measurement redesign is implemented and its fixed round
  finished: 9 tests, 6 browser controls, 168 blocks and 96 reporting probes pass. Pilot 16 attempts,
  10 complete; invalid baselines/incomplete pairs and unresolved original-target scope yield
  Inconclusive. No integration pass. [Result](../spikes/capture/REDESIGN-RESULTS.md).
- [x] **3. Run the core video/upload feasibility spike.** Real200.645-MB tabCapture/offscreen clip,
  browser duration repair, actual local Worker→Notion multipart, known pre-forward503 recovery,
  process restart/resume, native video attachment, full hash round-trip and hosted playback/seeking
  verified.15 tests and8 large extension checks pass. [Result/limits](../spikes/video-upload/LIVE-RESULTS.md).
  Research uses a disk-based Node uploader; product browser/auth, total memory, microphone/trim,
  wider lifecycle and Notion editor acceptance stay in their implementation phases. No SPEC waiver.
- [ ] **4. Phase 0 — foundation (1 week).** [Implementation plan](PHASE-0-PLAN.md):
  P0-A local workspace/type-check/build/manifest tests/Chromium reload smoke verified
  ([results](FOUNDATION-RESULTS.md)). P0-B local contracts/draft recovery/workerd boundary tests also pass
  ([scope](BACKEND-FOUNDATION.md)). [P0-C CI/staging preparation](STAGING-PREP.md) is ready locally:
  workflow lint and staging dry-run pass. [Hosted GitHub foundation checks and dry-run](staging/phase1-acceptance-2026-12-10/README.md) now pass at6d29c14; deployment and real provider evidence remain separate.
  [Local OAuth/session lifecycle](AUTH-RESULTS.md) and [screenshot proof preparation](SCREENSHOT-PROOF.md)
  now pass83 tests. Isolated test grants approved; native capture/storage/reload/retry verified.
  The [direct Notion relay](DIRECT-UPLOAD.md) removes the R2 gate. Axel account/R2 access is verified;
  company D1/schema/callback are prepared and the approved staging Worker/host are deployed.
  The [real screenshot card](staging/LIVE-SUCCESS.md) is independently verified under an isolated
  IPv4 diagnostic condition; general IPv6 and free-plan CPU reliability remain open. Original D1 remains in Umer’s account. See [staging inventory](STAGING-SETUP.md). Live
  P0-D narrow live receipt and hosted foundation CI are verified; general free-plan CPU and broader acceptance remain open.
  Continue the WXT + TypeScript monorepo from D21, shared
  contracts, CI, Vitest/Playwright and Worker tests, a staging Worker and test database. Establish the
  real end-to-end chirp test required by SPEC §6. CI/staging/live-send infrastructure remains Planned.
- [ ] **5. Phase 1 — screenshot to card (2 weeks).** Follow the [Figma implementation handoff](design/README.md#implementation-handoff-after-preview-review):
  first isolated shell/composer and native behavior review is implemented; [actual UI and strict pixel differences](design/editor-review-2026-12-09/README.md) are recorded, without a1:1 pass.
  The [owned capture/draft/send integration](EDITOR-INTEGRATION.md) now works with durable edits and immutable retries; its automated native HTTP/session responses are synthetic. A separate [real saved-editor receipt](staging/LIVE-EDITOR-RESULT.md)
  verifies actual OAuth, close/reopen, edited fields and exact uploaded image bytes under an IPv4 diagnostic.
  [Annotation tools/crop/history](ANNOTATIONS.md) now persist and export exact pixels, with a real
  annotated receipt. [Separate image outputs](DUAL-OUTPUT.md) pass107 local checks and the
  [real two-file owned-fixture receipt](staging/DUAL-OUTPUT-LIVE.md); CPU/fidelity/general beta gates remain. Next general schema/fields/files
  and reviewed in-page entry, then integrate all screenshot modes
  and annotation tools, composer, Settings, per-person OAuth and shared destination mapping. Send via
  the Worker into the complete Bugs schema with safe retries, saved drafts and the sent screen.
  Check S-1, S-2, S-3, S-6.1–3 and S-6.5, S-7.1–3, and S-8; Slack setup/toggle belongs here,
  actual notification delivery follows in Phase 2. Include empty/filled attachment states and
  sending/error/Retry/restored-draft/sent states. Use automatic Reported by and Assignee (D20). Start beta with Umer and 1–2 QA teammates.
- [ ] **6. Phase 2 — captured context (2 weeks).** Add console, fetch/XHR, actions, environment,
  Shopify, element and DOM capture; one event clock; JSON/HAR files; summary/fact sheet; masking;
  Slack delivery and Copy for agent. Check S-5, S-6.4, S-7.3–4, S-8's Slack behavior, S-9.1 and S-10.
- [ ] **7. Phase 3 — video and agent skill (2 weeks).** Add tab video, optional microphone, trim,
  seekable WebM, multi-part upload and the shared `chirp-fix` skill. Check S-4, the recording parts of
  S-7.4/S-8, and S-9.2. Agents finish at In review, never Done.
- [ ] **8. Release.** Verify all SPEC acceptance checks, including S-11 performance, permissions and
  private distribution. Umer owns the version and release approval. Preserve the extension identity;
  retain old v1 databases as archives (D19). v1 stays available until v2 is ready (D21).

## Apply to every slice

- Pick one observable result and the relevant SPEC IDs; claim its files before editing.
- Build the smallest complete slice, test it, review the diff against those checks, and demo it.
- Privacy (S-10), draft preservation and retry safety (S-6.5/S-8), and quality (S-11) apply as the
  affected functionality is introduced. They are not postponed until release.
- Mark an item complete only with recorded evidence. Passing a mock is not a real-site verification.
- The budgets above come from SPEC §6. If one is exceeded, show the result and propose a cut or a new
  budget; do not silently drop a signed-off requirement. Scope changes need Axel's approval and a
  SPEC change-log entry.

## Keep out of the current build

No device-emulation detection, real-mobile support, desktop app, Shopify alert system, always-on
buffer, debugger-based deep capture or theme snippet. Later opt-ins and ideas live in
[FEATURES.md](FEATURES.md), outside this checklist. Product decisions D9–D21 are settled; the spike
results are technical unknowns, not a reason to reopen those decisions.

Latest diagnostic: [request timing](staging/request-timing-2026-12-10/README.md), full flow 22.17 s.
Next review repeated metadata with scoped invalidation tests; retain fresh send authorization/ledger.

Current product verification: [same-person send lookup](staging/same-person-2026-12-10/README.md),
full243 checks and rebuilt native/provider receipt pass; full22.19s remains above15s target.

[Metadata invalidation](staging/metadata-invalidation-2026-12-10/README.md):84 extension tests/types
pass, hosted036f78c full243 green. Runtime unchanged. Next audit ordinary large direct attachment evidence.

[Ordinary native multipart](staging/ordinary-multipart-2026-12-10/README.md):22MB PDF/three parts,
restart-before-send, one card/all whole files exact; hosted7a305d2 full246 green. No speed/CPU pass.

[Multipart worker-loss recovery](staging/multipart-recovery-2026-12-10/README.md): actual stop during
PDF part1, same-ID Retry/new upload/all3parts, one card/all whole files exact. Hosted79dff46 full246 green.
