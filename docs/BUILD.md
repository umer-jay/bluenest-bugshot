# Build checklist

_Last updated: 2026-12-10. Latest hosted a2e783e fails pending-navigation; acceptance gates remain open._

[SPEC.md](SPEC.md) v1.1 with D28 is the signed-off scope. This is the current route through it;
[acceptance evidence](staging/phase1-acceptance-2026-12-10/README.md), [HANDOFF](HANDOFF.md) and
[WORKFLOW](WORKFLOW.md) carry results and the development loop. Requirements are unchanged.

## Current screenshot milestone

Latest [hosted a2e783e](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48477330864)
fails pending-navigation at 30 seconds; types/build/231 units and 16 other native cases pass.
[Actual warning screenshot and stage diagnostics](staging/navigation-stall-2026-12-10/README.md)
place the stall after reopening. New boundary markers pass locally; no runtime fix/timeout increase.
Earlier cfa5859 full 248/dry-run pass remains historical, not the latest result. No deployment occurred.

The [saved reload URL race](staging/stale-reload-2026-12-10/README.md) is fixed with a before/after
native regression and local/hosted validation. The intermittent region pixel failure remains
unresolved; [raw inputs and exact first-pixel diagnostics](staging/region-artifacts-2026-12-10/README.md)
will persist on recurrence. Earlier cancel/navigation failures remain unproven, despite later passes.
Existing assertions stay strict; no masks, tolerance, retries or rerun-to-green claims.

- Native in-page region/visible/full capture, annotations/privacy, fields, destinations, setup/repair,
  shared mappings, extra files and saved drafts have local and actual staging evidence.
- Actual ordinary-network receipts verify complete images and a 22 MB multipart PDF. Native lost
  receipt, worker loss during screenshot/PDF upload, and rapid input retain one card and exact files.
  [Latest recovery proof](staging/multipart-recovery-2026-12-10/README.md).
- Workers stays **Free**. Direct browser media delivery removes media bytes from control routes;
 44 earlier sampled controls used 1–5 ms CPU. No general CPU/cold/auth/quota guarantee. Old frozen
  drafts retain relay. Research collector stays OFF; capture research remains Inconclusive.

## Finish Phase1 without waiving gates

1. **Strict Figma:** aligned frame 44:14 still differs by 16,913 raw pixels; original 2:17532 preserved.
   No masks/tolerance/exact-match claim. The approved overnight visual time-box ended; remaining
   functional work may continue with this failure recorded. Do not reopen semantic/reference approval.
2. **Speed:** S-11.1 is popup<1s/card<15s. Native no-fault samples have popup 104–105ms,
   submit 13.43–13.95s, full unmapped automated path 22.17–23.70s. Overall speed remains open.
   [Boundaries/profile/limits](staging/request-timing-2026-12-10/README.md). Never bypass current
   identity, schema, queued permits or immutable duplicate ledger to meet a timing number.
3. **Slack setup/toggle:** integrate channel setup/discovery and mapping-backed toggle (S-1.5/S-6.3).
   Static UI alone does not satisfy it. Slack delivery belongs to Phase2.
4. **Broader beta:** another tester sets up from README; verify three actual client themes and
   visible restricted-page OS notification. Only Pastael is an actual public client sample so far.
   Automated guest checks are accepted for now. Legacy relay fault coverage remains limited.
5. **Release:** finish all affected privacy/permission/quality checks and private beta/store delivery.
   Umer owns version/release approval. No production/main push or new permission is authorized by
   the unattended run. Preserve extension identity/v1 archives; v1 stays available until v2 is ready.

## Later milestones and signed-off budgets

| Milestone | SPEC§6 budget | Current boundary |
|---|---|---|
| Phase0 foundation | 1 week | Workspace/contracts/OAuth/staging/CI and owned real receipts exist; broader reliability acceptance is still open. [Original plan](PHASE-0-PLAN.md). |
| Phase1 screenshot-to-card | 2 weeks | Core path evidenced; finish gates above and beta with Umer plus 1–2 QA teammates. S-1/S-2/S-3/S-6.1–3/S-6.5/S-7.1–3/S-8 remain the relevant checks. |
| Phase2 captured context | 2 weeks | Console/network/actions/environment/Shopify/DOM, shared clock, JSON/HAR, summary/fact sheet, masking, Slack delivery and Copy for agent. S-5/S-6.4/S-7.3–4/S-8 Slack/S-9.1/S-10. Not integrated; collector OFF. |
| Phase3 video/agent skill | 2 weeks | Tab video, optional microphone, trim, seekable WebM, multipart and chirp-fix skill. S-4/recording S-7.4–S-8/S-9.2. Research passes do not implement product; agents end In review, never Done. |

Historical v1 OAuth, foundation and research details remain in [DEVLOG](DEVLOG.md),
[foundation results](FOUNDATION-RESULTS.md), [capture research](../spikes/capture/REDESIGN-RESULTS.md)
and [video feasibility](../spikes/video-upload/LIVE-RESULTS.md). Video research verified a 200.645 MB
clip, duration repair, local Worker→Notion multipart/recovery/full hash/playback; browser/auth/memory/
microphone/trim lifecycle and product acceptance remain separate. No feature or budget waiver.

## Every slice

Claim one observable result in HANDOFF, make the smallest complete change, verify relevant SPEC
checks, update docs/case study, commit and push the feature branch. Preserve drafts and privacy
as functionality is introduced. A mock is not a live-client pass. Retain failed samples and honest
limits. If a SPEC budget is exceeded, report it and propose a revised budget/cut; scope changes need
Axel's approval and a SPEC change-log entry. New permissions/production/main/version changes retain
existing explicit approval rules. No paid upgrade.

No device-emulation detection, real-mobile support, desktop app, Shopify alert system, always-on
buffer, debugger-based deep capture or theme snippet. Later opt-ins live in [FEATURES](FEATURES.md).
Product decisions remain settled; spikes do not reopen them automatically.
