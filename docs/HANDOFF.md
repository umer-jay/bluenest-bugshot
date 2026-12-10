# Handoff

_Last updated: 2026-12-10 by Codex (healthy latency measured; speed and Figma remain open)_

The "pick up where I left off" note. Read this first if you're taking over, joining mid-stream, or
starting a new session. **Rewrite it, don't append to it.** It should always describe *now*. History
belongs in [DEVLOG.md](DEVLOG.md).

## Where things stand

- **Hosted reload fix passes; region evidence ready:** [CI result/raw failure capture](staging/region-artifacts-2026-12-10/README.md).
  7604313 full check/staging dry-run green. Native region tests now preserve raw viewport/expected/
  actual PNGs and first exact RGBA mismatch on failure; assertions unchanged. Types/four native
  cases pass (10.1 s); controlled probe verifies diagnostic contents. Prior region intermittency
  remains unresolved. No capture implementation change. Next hosted result/raw PNG diagnosis.

- **Saved reload source reuse fixed locally:** [hosted sequence/before-fail/full check](staging/stale-reload-2026-12-10/README.md).
  New child previously received old media before cleanup revoked it; clear media until fresh source
  loads. Deterministic regression fails before/passes after, full types/build/248 checks pass (17 native
  53.3 s), no proof errors/browser closed. Hosted 7604313 full check/dry-run passes. Earlier region pixel
  reliability issue stays open despite current pass. Next hosted result, raw region evidence on failure.

- **Hosted artifact proves failing image blob:** [downloaded failure and labeled diagnostics](staging/blob-diagnostics-2026-12-10/README.md).
  d58bec0 fails proof GET image blob ERR_FILE_NOT_FOUND; not a missing packaged asset. Artifact upload
  works (1,181,942bytes). Preview release invariant passes, so historical root still open.
  Test-only URL/image labels now stream across reloads with kind/type/size/code callsite; no blob IDs/
  content/auth/query fields exported. Initial3proof probes pass28.4s; final streamed1proof9.7s/types
  pass,67events/11documents/no errors. Not a full248run or root fix. Retained profile/Notion unused.

- **Preview URL lifetime hazard fixed:** [native before-fail/source/validation](staging/preview-lifetime-2026-12-10/README.md).
  Failed-send refresh replaces File objects; old cleanup revokes URL still referenced by image.
  Detach old owned src before revoke/clear decoder attribute, existing sampling/File/stale guards intact.
  Native post-failure monitor proves releases no longer referenced; upload/privacy/one-card proof passes.
  Not verified as historical hosted missing-file cause. Hosted2c2c0e4 full248/dry-run green, no artifact.
- **Latest local full check fails one region pixel case:** types/build/all231unit and16/17native pass,
  firstDPR1/zoom1 region equality fails. [Exact log/diagnostics](staging/preview-lifetime-2026-12-10/README.md).
  No full248 pass, suppression or rerun-to-green. Next save/analyze raw reference vs crop to find cause.

- **Hosted native diagnostics added, cause still open:** [exact newer failure and safe records](staging/hosted-diagnostics-2026-12-10/README.md).
  b612dcc passes cancel/navigation/popup but fails proof errors[] on ERR_FILE_NOT_FOUND with no location.
  No past artifacts existed. Capture/proof now record resource locations/stages/cleanup and screenshots;
  CI failure-only test-results upload has1day retention/pinned action, existing contents:read unchanged.
  Initial13native49.1s then final2affected12.3s/workspace types pass; count248 unchanged, no new full
  run/root-cause fix claim. Existing errors/assertions remain strict, no retry/timeouts increased.
  Updated hosted result/artifact delivery pending. Retained profile/Notion unused; contexts closed.

- **Launch error width/focus fixed:** [before-fail/actual popup/full local checks](staging/launch-error-2026-12-10/README.md).
 320px layout replaces observed80px; wrapped status/full-width Settings/focus, unchanged launch/refusal
  logic. Existing guard asserts width/no overflow/focus plus same draft/identity. Full248 local checks
  pass (44root/84extension/103Worker/17native), types/build. No live profile/reference/deploy change.
- **Hosted regression unresolved:** c32ec41 fails native cancel (scroll stays137) and pending-navigation
  timeout; identity guard passes. [Exact previous CI log/status](staging/launch-error-2026-12-10/README.md).
  Current local pass is not a hosted fix. No retry/timeout/error suppression; next focused investigation.

- **Native pending-draft identity/dismissal guards pass:** [person/workspace popup and recovery](staging/draft-identity-2026-12-10/README.md).
  Toolbar refuses another identity before mounting a frame; no source URL exposed/PNG overwritten.
  Original identity reopens the same pending draft.12capture-native cases/types pass, one new native
  case (248combined, no new full248local claim). Initial test wrongly expected a picker; retained
  assumption failure and corrected actual-popup assertion. Hostedc73ad14 full247 green.
  Native screenshot exposes cramped80px refusal popup; separate usability fix next. No runtime change.

- **Pending-draft navigation warning fixed:** [before-fail/native fixture/full checks](staging/draft-navigation-2026-12-10/README.md).
  Draft/source PNG already survived navigation; pending destination omitted notice shown in editor.
  Reuse existing source notice in pending state. New native test verifies whole saved state equality,
  warning after navigation/none on original/return, close preservation. Full247 checks/types/build pass
  (44root/84extension/103Worker/16native). No live card/profile, reference or permissions/deploy change.
  Official Figma metadata read; normal-editor strict mismatch remains last16,913, not a parity fix.

- **Staged build/install guide audited:** [artifact identity/grants/inventory](staging/beta-build-audit-2026-12-10/README.md).
  Exact approved grants/hosts/identity/CSP and entrypoints pass;2policy tests pass. README/ONBOARDING
  corrected from proof/Check Chirp/planned-CI/501 to current isolated-profile toolbar/Settings/Retry.
  Diagnostic pages still ship; no production package or another tester setup pass. Hosted7758dfe
  full246 green. No runtime/build/release/new install/deploy/permissions change; profile untouched.

- **Native field-outage edit regression retained:** [tests/logs/fixture screenshots](staging/field-retry-2026-12-10/README.md).
  Existing Retry/disabled-send scenario now edits during503, saves, closes/reopens, retries and verifies
  same report ID/both image hashes/all fields. Existing stale-second-window check retained. Targeted
  native1test10.8s and workspace typecheck pass; count remains246, no new full run claimed.
  Retained staging profile untouched; disposable mock fixture only. Hosteda3835d0 full246 green;
  new head status pending after push. No runtime/product/Figma/deploy change.

- **Field-loading fault/recovery verified:** [native503/Retry and driver correction](staging/field-retry-2026-12-10/README.md).
  Diagnostic503 replaces successful owned schema response; title edits save/Create disabled, native
  Retry restores fields/retains screenshot/destination/identity. No media/card requests. Initial driver
  fails only its incorrect Close Chirp locator; preserved raw failure. Corrected to Close editor;
  exact same-draft read-only resumption verifies close/reopen, fields/hashes/identity and37other
  summaries unchanged during resumption only. Browser closed; unsent draft/login retained,0errors.
  Hostedf2a464e full246 green. No product change; current helper full scenario not rerun unnecessarily.

- **Current acceptance reconciled:** [matrix and remaining beta gates](staging/phase1-acceptance-2026-12-10/README.md),
  [short BUILD](BUILD.md). Removed stale planned-infrastructure/30-second timing wording, retained
  SPEC budgets/history and all open visual/speed/Slack/beta/release/legacy gates. Hosted5e765b4 full246
  checks/dry-run green. Docs only, no extra card/tests or fabricated screenshot.

- **Actual multipart worker-loss recovery passes:** [native interruption/Retry](staging/multipart-recovery-2026-12-10/README.md).
  PDF part1 HTTP200 held with owned durable inflight1; actual worker stop/new context keeps the same
  report/files. Retry uses a new upload generation, completes all3parts, exactly one card. Both
  screenshots and full22,020,523-byte PDF independently download whole with exact hashes.
  All36 prior reports unchanged, zero errors; browser closed/login kept. Hosted79dff46 full246 green.
  Old uncertain upload may remain unattached until expiry; no false acknowledgement/ledger reset.

- **Ordinary multipart receipt verified:** [native in-page22MB attachment](staging/ordinary-multipart-2026-12-10/README.md).
  Retained login, real worker restart before sending preserves exact attachment descriptor. Three
  upload parts complete; one card/both310,452-byte screenshots and22,020,523-byte PDF independently
  downloaded whole with exact hashes.35older reports unchanged, zero extension/site errors.
  Hosted7a305d2 full246 checks/dry-run green. Browser closed/login kept; helpers only, no deploy.
  Interruption during multipart is now verified separately in the recovery evidence above.

- **Metadata invalidation boundaries verified:** [three new regressions](staging/metadata-invalidation-2026-12-10/README.md).
  A project/Assignee removed after editor options load blocks reserve/upload and preserves saved
  choices/files; same-person workspace switch blocks new metadata/send requests. All84 extension
  tests/types pass. Runtime caching is unchanged: remaining schema reads cross deliberate stages.
  Hosted036f78c full check is green. No new live card/browser; prior full243 plus3 focused checks.

- **Fresh same-person lookup deduplicated:** [code/tests/actual receipt](staging/same-person-2026-12-10/README.md).
  Self-assigned send verifies reporter once for both roles; different assignees/retries still get fresh
  checks. No cross-request cache or provider-attempt auth/ledger change. Full 243 checks pass.
  Native rebuilt/reloaded ordinary flow observes 25 submit requests, one person GET / 11 permits.
  Exactly one card/both 310,452-byte files verified; 34 prior reports unchanged, zero extension errors.
  Submit 13.43 s / complete unmapped flow 22.19 s; no speed acceptance or general improvement claim.

- **Request costs measured:** [native trace and limits](staging/request-timing-2026-12-10/README.md).
  One ordinary flow: 22.17 s overall / 13.95 s submit. Submit makes 27 requests: Notion 8.51 s,
  staging 5.27 s (including 12 fresh access checks / 4.29 s). Network durations are not Worker CPU.
  Exactly one card/both 310,452-byte files independently verified; 33 earlier reports unchanged.
  One self-assigned duplicate is now removed (above). Remaining UI metadata reuse/concurrent loading
  needs identity/destination invalidation coverage and fresh send validation.

- **Latest healthy latency sample:** [conditions/timings/card proof](staging/healthy-latency-2026-12-10/README.md).
  Frame104ms/picker115ms, submit→card13.93s, complete automated unmapped-site path23.70s.
  Full path exceeds15s; no general S-11.1 pass. Exactly1card/both310,452-byte files verified;
  32old summaries unchanged,0extension/2site errors, browser closed. Next profile metadata/send
  durations before optimization; retain all auth/queue/duplicate guards and all slow samples.
- **Hosted CI correction verified:** [saved-editor image readiness](staging/image-readiness-2026-12-10/README.md).
  Earlier1a0a61e proof decode failure is fixed by preview-ready synchronization.3local repeats/types
  pass, and hosted e14fe6c now passes all239checks/staging dry-run. No product behavior changed.
- **Restricted-page check passes at native API level:** [reports/limits](staging/restricted-pages-2026-12-10/README.md).
  Chrome settings/other extension/live Web Store dispatch correct accepted/listed notifications;
  0injection/capture/auth/provider/report/session. Fresh disposable profile; staging login untouched.
  Headless run does NOT prove visible OS toast.239combined checks/types valid; new native test
  avoids external network in default CI. Next controlled healthy screenshot-to-card wall time.
- **Repeated-input check passes:** [rapid native submission](staging/rapid-submit-2026-12-10/README.md).
  Double-click attempt plus2Command–Enter produces3form events but1create/reserve/claim/receipt
  flow. Independent count1/both314,138-byte files match.31older summaries unchanged,0extension/
  2site errors; browser closed, login kept. Next native restricted-page feedback, no OAuth/card.
- **Native recovery passes:** [upload interruption](staging/upload-recovery-2026-12-10/README.md).
  Real worker stopped after first file HTTP200while durable progress is inflight. New worker reopens
  the same report; Retry creates a new upload generation and exactly1card. Both3,339,768-byte files
  independently match SHA256.30older summaries unchanged,0extension/0site errors; browser closed.
- **Lost receipt Retry bug fixed:** [initial failure and same-card recovery](staging/receipt-retry-2026-12-10/README.md).
  Notion query defaults to Name only; shared existing-page lookup now projects Reported by/Chirp ID.
  Identity/source/duplicate/frozen guards remain intact. Provider-shape regression fails before fix.
- **Current staging:** sourcea2c28c8 deployed as05f1c6f3-893f-40c4-834c-42502001d5ca in Axel account.
  [Readback/rollback/native smoke](staging/relay-projection-2026-12-10/README.md) pass; rollback2b4873cb
  available, vars/secrets/D1/compatibility/limits unchanged. No production deploy or paid upgrade.
  All5owned frozen relay reports are already sent; a live legacy fault case remains unverified.
- **Core screenshot path:** region/visible/full, annotations/privacy, fields/destinations, extra files,
  setup/schema repair and shared mappings have [local/live evidence](staging/phase1-acceptance-2026-12-10/README.md).
  [Ordinary-network actual Pastael send](staging/ordinary-send-2026-12-10/README.md) and exact downloads
  pass; [sticky/fixed repeats](staging/sticky-full-page-2026-12-09/README.md) are fixed. Earlier network
  failures remain intermittent; successful IPv6/h2/h3 samples do not prove general reliability.
- **Checks:** hosted full246 pass at7a305d2 (44 root / 84 extension / 103 Worker / 15 native),
  types/build pass. Hosted foundation CI
  and staging dry-run are verified at recorded heads. Live provider checks run separately. Current
  diagnostic-only follow-ups do not justify repeating the whole suite without new product changes.
- **Strict Figma still fails:** [aligned16,913/original18,702](design/aligned-button-2026-12-10/README.md).
  Editable aligned frame44:14 is approved; original2:17532 preserved. No masks/tolerance/waiver.
  User authorized functional checks after the visual time-box. Keep approved labels, Medium and
  Phase2 Copy for agent. Do not ask again for the same semantic/reference approval.
- **Remaining Phase1 gates:** Slack setup/channel integration, three real client themes, wider
  beta/onboarding, controlled timing and broader recovery/network acceptance. Automated guest
  tests are accepted for now; no live guest question needed. Context/privacy research is Inconclusive;
  collector remains OFF. Later captured context, Copy/Slack delivery and video are separate phases.
- **Working context:** own worktree bugshot-notion-context / branch docs/notion-project-context.
  Retain private secrets/chirp-staging/browser-profile, extensiongmknjfdedebmobcefndohefichghmdfj.
  Use ordinary networking first; fixed IPv4/protocol flags are diagnostic only. Preserve drafts/login,
  customer data and extension identity. Runtime flow state stays in storage.session/IDB, not globals.
- **Overnight run:** [deadline/approvals/checkpoints](overnight-run-2026-12-10.md), noon Pakistan time.
  One bounded slice per10-minute activation (Umer shortened from30, then15 minutes), then checkpoint/end turn. Commit/push verified steps;
  update repo/Notion case study with actual screenshots. No main/history rewrite/new permission/
  paid/production/version change. Routine checked staging deploys already approved. caffeinate active.

History and earlier checkpoint details live in [DEVLOG](DEVLOG.md); [BUILD](BUILD.md) is the current
short workflow and [CASE-STUDY](CASE-STUDY.md) holds the project story/screenshots.

## In flight (active work claims)

Anyone (human or agent) starting a task adds a row here, and removes it when merged or abandoned.
See [AGENTS.md](../AGENTS.md).

| Task | Owner | Branch | Started | Notes |
|---|---|---|---|---|


## Next steps

1. Inspect hosted diagnostic update. Saved-reload fix 7604313 full check passes; keep strict
   proof console assertions. The intermittent region pixel failure now saves raw independent
   reference/expected/actual crops and first RGBA difference on recurrence; diagnose without masks.
2. Continue one concrete remaining Phase1 acceptance gap per slice; use the evidence matrix and do
   not invent a live guest/legacy/theme pass. Do not repeat successful receipts without a new check.
3. Keep strict Figma failed and later-phase collection off. No requirement waived by overnight order.
4. At noon Pakistan time disable the recurring schedule, checkpoint unfinished work, close owned
   browsers, commit/push and update the case study/morning report with exact remaining blockers.
