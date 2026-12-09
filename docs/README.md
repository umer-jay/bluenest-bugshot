# Project docs

This folder is the living record of the project. Start here.

A [Notion project context hub](https://app.notion.com/p/42fd8c3ba71581dd818ac4828602d80b)
was created on 2026-12-08. Its pages are manual copies; this repository remains the engineering
record. Latest capture evidence is in [COVERAGE.md](../spikes/capture/COVERAGE.md), with the original
no-go run preserved in [RESULTS.md](../spikes/capture/RESULTS.md). Refresh affected Notion pages
deliberately when the repository record changes; there is no automatic synchronization.

Publication branch: [docs/notion-project-context](https://github.com/umer-jay/bluenest-bugshot/tree/docs/notion-project-context).

**Start work:** [HANDOFF.md](HANDOFF.md) → [BUILD.md](BUILD.md) → [WORKFLOW.md](WORKFLOW.md).
Read the relevant [SPEC.md](SPEC.md) checks when implementing a slice.
**New here?** Setup is in [ONBOARDING.md](ONBOARDING.md).
**AI agent, or one of several people working at once?** Read [../AGENTS.md](../AGENTS.md).

| File | What it holds | Update when |
|---|---|---|
| [design/fields-review-2026-12-09/README.md](design/fields-review-2026-12-09/README.md) | Saved Deadline/Assignee behavior,135 local checks, native screenshots, strict diff and prepared staging deployment | Field support or live verification changes |
| [staging/fields-live-2026-12-09/README.md](staging/fields-live-2026-12-09/README.md) | Actual Deadline/Assignee receipt, image hashes, retained-login reload fix and remaining CPU limits | Live field/deployment verification changes |
| [design/destination-review-2026-12-09/README.md](design/destination-review-2026-12-09/README.md) | Saved database/project selection, schema checks,145 local checks, screenshots and prepared staging deployment | Destination support or live verification changes |
| [staging/destination-live-2026-12-09/README.md](staging/destination-live-2026-12-09/README.md) | Actual selected-source receipt, fields/image hashes, unchanged deployment settings and remaining CPU limits | Live destination/deployment verification changes |
| [design/attachments-review-2026-12-09/README.md](design/attachments-review-2026-12-09/README.md) | Durable files,161 local checks, native screenshot, multipart recovery and staging migration/rollout | Attachment support or verification changes |
| [staging/attachments-live-2026-12-09/README.md](staging/attachments-live-2026-12-09/README.md) | Actual extra image/TXT/large-PDF receipt, exact hashes/progress, additive migration and CPU limits | Live attachment/deployment verification changes |
| [CASE-STUDY.md](CASE-STUDY.md) | Living project story, screenshots, verified results, setbacks and next steps; linked Notion edition | Every project step, including blockers and visual milestones |
| [CONTEXT.md](CONTEXT.md) | What the project is, who's involved, where things live, current state | The project's direction, owners, or status changes |
| [HANDOFF.md](HANDOFF.md) | Where things stand *now*, who's working on what, next steps, gotchas | Every time work starts, stops, or changes hands (rewrite, don't append) |
| [ONBOARDING.md](ONBOARDING.md) | New-developer guide: what to read, access, setup, first change | Setup steps or access change |
| [STRUCTURE.md](STRUCTURE.md) | Repo layout, what each file does, data flow, where to put things | Files are added, moved, or change role |
| [DIRECT-UPLOAD.md](DIRECT-UPLOAD.md) | Screenshot relay without R2, expiration/retry tradeoffs, current checks and live gates | Upload architecture or verification changes |
| [staging/LIVE-EDITOR-RESULT.md](staging/LIVE-EDITOR-RESULT.md) | Real saved-editor OAuth/send receipt, independent image/context/field checks and diagnostic limits | Live editor verification changes |
| [staging/d1-live-2026-12-09/README.md](staging/d1-live-2026-12-09/README.md) | Deployed D1 receipts, retained-login/fresh-profile controls and remaining CPU/gesture limits | Live D1 or browser-profile verification changes |
| [staging/send-profile-2026-12-09/README.md](staging/send-profile-2026-12-09/README.md) | Local D1 profiling, first-gesture diagnosis, safety checks and prepared staging action | Send profiling/gesture reliability changes |
| [staging/cpu-live-2026-12-09/README.md](staging/cpu-live-2026-12-09/README.md) | Real CPU optimization receipts, exact downloads, measured CPU failure and gesture limitation | Live CPU/receipt evidence changes |
| [staging/CPU-OPTIMIZATION.md](staging/CPU-OPTIMIZATION.md) | Request-scoped token reuse, security/operation-count checks and concrete staging deployment review | CPU optimization or runtime evidence changes |
| [staging/DUAL-OUTPUT-LIVE.md](staging/DUAL-OUTPUT-LIVE.md) | Real two-image receipt, exact file/privacy checks and live CPU limits | Live output verification changes |
| [DUAL-OUTPUT.md](DUAL-OUTPUT.md) | Separate annotated/protected original images, legacy/capability/retry checks and staging approval | Two-image behavior or activation changes |
| [ANNOTATIONS.md](ANNOTATIONS.md) | Saved annotation tools, crop/history/export, native/live verification and S-3.3 output limits | Annotation behavior or verification changes |
| [EDITOR-INTEGRATION.md](EDITOR-INTEGRATION.md) | Saved capture/editor/durable edit/send integration, native evidence and general-product limits | Editor controller, persistence or send integration changes |
| [SCREENSHOT-PROOF.md](SCREENSHOT-PROOF.md) | Local extension/Worker screenshot path, test evidence, exact pending grants and live gates | Screenshot proof or activation changes |
| [AUTH-RESULTS.md](AUTH-RESULTS.md) | Local transactional OAuth/session implementation, replay/refresh/expiry evidence and live gaps | Auth lifecycle or verification changes |
| [STAGING-SETUP.md](STAGING-SETUP.md) | Actual staging resource IDs, OAuth/schema setup, verification and remaining R2/deploy gates | Staging provisioning or live readiness changes |
| [STAGING-PREP.md](STAGING-PREP.md) | P0-C credential-free CI, closed staging template, local evidence and proposed OAuth/session lifecycle | CI/staging/auth preparation changes |
| [BACKEND-FOUNDATION.md](BACKEND-FOUNDATION.md) | P0-B contracts, draft preservation, local auth/Worker validation tests and open live-send gates | Backend boundary changes |
| [design/fidelity-review-2026-12-09/README.md](design/fidelity-review-2026-12-09/README.md) | Latest official Figma refresh, rebuilt render and strict remaining differences | Editor rendering or fidelity evidence changes |
| [design/editor-review-2026-12-09/README.md](design/editor-review-2026-12-09/README.md) | First native editor UI, exact pixel reports, asset audit and remaining integration/fidelity work | Editor implementation or verification changes |
| [design/README.md](design/README.md) | Recovered actual Figma frame previews, sources and crawl limitations | Design access or reference changes |
| [FOUNDATION-RESULTS.md](FOUNDATION-RESULTS.md) | P0-A local workspace/build/manifest/Chromium reload evidence and remaining Phase0 gates | Foundation implementation or verification changes |
| [PHASE-0-PLAN.md](PHASE-0-PLAN.md) | Foundation slices, dependencies and evidence for the one-week Phase0 budget | Foundation planning or implementation gates change |
| [design/settings-setup-2026-12-09/README.md](design/settings-setup-2026-12-09/README.md) | Settings database creation/inspection/additive repair, personal defaults, design provenance and checks | Settings setup behavior or evidence changes |
| [staging/direct-editor-2026-12-09/README.md](staging/direct-editor-2026-12-09/README.md) | Direct saved-editor transport, credential/refresh/ledger boundaries and validation | Direct editor delivery changes |
| [staging/direct-notion-live-2026-12-09/README.md](staging/direct-notion-live-2026-12-09/README.md) | Real direct browser receipt, exact downloads,2–8ms broker samples and cleanup verification | Direct send live evidence changes |
| [../spikes/direct-notion/README.md](../spikes/direct-notion/README.md) | Isolated direct-browser sender, credential boundary, checks and guarded live procedure | Direct Notion feasibility changes |
| [staging/cpu-plan-2026-12-09/README.md](staging/cpu-plan-2026-12-09/README.md) | Confirmed Free plan, dashboard evidence and architecture comparison with direct Notion sending | Free feasibility or architecture decision changes |
| [BUILD.md](BUILD.md) | Short ordered implementation checklist linking to the frozen spec | Work order/status changes, without changing requirements |
| [CAPTURE-MEASUREMENT-PLAN.md](CAPTURE-MEASUREMENT-PLAN.md) | Current measurement redesign plan, proposed criteria, fixed execution budget and decision rules | Measurement implementation or acceptance planning changes |
| [SPEC.md](SPEC.md) | **The Chirp v2 build contract:** every requirement with acceptance checks, schema, page layout, build order. Frozen after Axel signs off. | Only through its change log, with Axel's OK |
| [AXEL_REQUIREMENTS.md](AXEL_REQUIREMENTS.md) | Axel's Chirp v2 asks, itemized (A1–A9) from his spec and Figma, with our feasibility notes and questions for him | Axel's spec changes, or he answers a question |
| [REQUIREMENTS.md](REQUIREMENTS.md) | v1 status and an index to the authoritative v2 SPEC checks | Status or traceability changes; v2 requirements change only through SPEC |
| [FEATURES.md](FEATURES.md) | Every shipped or planned feature, with version and status | A feature ships, changes, or is planned |
| [CHANGELOG.md](CHANGELOG.md) | User-facing release notes, one entry per version | Every version bump (bullets go under Unreleased first) |
| [DEVLOG.md](DEVLOG.md) | Dated work log: what was done, found, or decided in each session | At the end of every work session |
| [DECISIONS.md](DECISIONS.md) | Decision records: what was decided, why, and what was rejected | A real decision is made (or reversed) |
| [RESEARCH.md](RESEARCH.md) | Research questions, findings, and sources | Research is done (add a dated section) |
| [WORKFLOW.md](WORKFLOW.md) | One current development loop, area checks, review and release rules | The process changes |
| [PREFERENCES.md](PREFERENCES.md) | Standing preferences and conventions (working style, product, code, writing) | Someone states a preference, or a convention settles |

Other docs at the repo root:
- `AGENTS.md`: coordination rules for several agents or developers working in parallel.
- `CLAUDE.md`: architecture and implementation rules for whoever is coding.
- `plan.md`: the original MVP build plan. It's the historical starting scope, not the current ceiling.
- `README.md`: install and usage for teammates.
- `worker/README.md`: Cloudflare Worker setup.
- [spikes/video-upload/LIVE-RESULTS.md](../spikes/video-upload/LIVE-RESULTS.md): large real recording/multipart/hosted playback proof and limits;
  [spikes/video-upload/DURATION-RESULTS.md](../spikes/video-upload/DURATION-RESULTS.md): browser duration repair, real Notion clip proof and remaining large-upload gate;
  [spikes/video-upload/EXTENSION-RESULTS.md](../spikes/video-upload/EXTENSION-RESULTS.md): approved real extension recording/lifecycle evidence and remaining gates;
  [spikes/video-upload/README.md](../spikes/video-upload/README.md): local recording/multipart feasibility, evidence and permission boundary;
- [spikes/capture/REDESIGN-RESULTS.md](../spikes/capture/REDESIGN-RESULTS.md): implemented measurement redesign, fixed run and Inconclusive decision;
  [spikes/capture/MEASUREMENT-REVIEW.md](../spikes/capture/MEASUREMENT-REVIEW.md): latest metric review, stronger control and proposed acceptance protocol;
  [spikes/capture/REQUEST-COST.md](../spikes/capture/REQUEST-COST.md): latest request-cost fix, fixed verification and no-go;
  [spikes/capture/BOUNDED-RESULTS.md](../spikes/capture/BOUNDED-RESULTS.md): latest bounded checks and capture readiness no-go;
  [spikes/capture/PROFILE-FOLLOWUP.md](../spikes/capture/PROFILE-FOLLOWUP.md): latest URL optimization, reference comparison and open gates;
  [COVERAGE.md](../spikes/capture/COVERAGE.md) preserves document-start/current-performance research;
  [LIFECYCLE.md](../spikes/capture/LIFECYCLE.md) preserves the first persistent worker/BFCache run;
  [URL-FOLLOWUP.md](../spikes/capture/URL-FOLLOWUP.md) preserves the preceding profile/client results;
  [PERFORMANCE.md](../spikes/capture/PERFORMANCE.md) preserves the first cost follow-up;
  [FIXES.md](../spikes/capture/FIXES.md) preserves the earlier correctness-repair run;
  [RESULTS.md](../spikes/capture/RESULTS.md) preserves the original no-go run, and
  [RUN.md](../spikes/capture/RUN.md) explains the disposable harness.

- [Shared site mappings](staging/site-mappings-2026-12-09/README.md): actual Settings save/read/restart/native capture, CPU samples and remaining scope.

- [Guest assignees and teammate setup](staging/guest-assignees-2026-12-09/README.md): automated guest support, actual connected setup-to-send receipt and screenshots.

- [In-page visible screenshot/composer](staging/inpage-live-2026-12-09/README.md): real destination/remember/edit/reopen/send, exact downloads and strict Figma diff.

- [Region/full-page screenshot modes](staging/capture-modes-2026-12-09/README.md): exact native crops/stitching, cancellation, limits, worker interruption and actual receipt hashes.

- [Figma matching priority](design/fidelity-priority-2026-12-09/README.md): current visual corrections, source icon audit, exact failed gate and remaining reference/rendering differences.

- [Visual cleanup and connected date/file flow](staging/visual-cleanup-2026-12-09/README.md): control icon diagnostics, failed raw gate, actual saved editor/receipt and4 exact file downloads.

## Rules for keeping these current

1. **One fact, one home.** Link to another doc instead of copying from it.
2. **Change the doc in the same commit as the code.**
3. **Use absolute dates** (2026-11-15), never "last week".
4. **Status words are fixed:** `Done`, `In progress`, `Planned`, `Open question`, `Cut`.

- [Pastael real-storefront acceptance](staging/pastael-live-2026-12-09/README.md): three modes,
  stable-gutter sizing fix, annotations/native recovery, receipt proof and download/sticky limits.

- [Complete Pastael downloads](staging/download-verification-2026-12-09/README.md): all six lengths/hashes verified, bounded strict-range recovery.

- [Fixed/sticky full-page fix](staging/sticky-full-page-2026-12-09/README.md): exact native pixels, real once-only Pastael output, safe source restoration and full receipts.

- [Remaining rendering blocker and reference proposal](design/rendering-blockers-2026-12-10/README.md): original-reference raw diff18,967, official fill/font audit and unchanged source.

- [Approved editable Figma reference](design/aligned-reference-2026-12-10/README.md): separate frame44:14, source preservation, font setup and both strict comparisons.

- [Production button paint verification](design/aligned-button-2026-12-10/README.md): preserved precision, native tests and both complete strict reports.
