# Chirp — Living case study

## 2026-12-10 — Prepare a reviewable Slack activation gate

The dedicated staging app proposal requests only public-channel metadata (`channels:read`). Its
manifest and closed configuration pass local policy checks; Slack import and live activation have
not happened. Any Chirp session in the configured Notion workspace could access this shared
public directory; individual Slack membership is not verified. Message posting remains unavailable.
[Exact scope, access boundary, validation and rollback](staging/slack-activation-review-2026-12-10/README.md).

The [existing disabled-state screenshot](staging/slack-rollout-2026-12-10/slack-disabled.png) remains
the actual deployed evidence; there is no new live Slack screenshot. New permission requires
explicit approval. Latest completed Foundations run48512324170 passes; Figma16,913 and broader
performance/beta/release gates remain open. Continuous work checkpoints at this approval gate.

## 2026-12-10 — Check popup isolation on three actual client themes

Pastael, Poubel and Lexxola now have ordinary native popup samples using the same style/scroll/
attribute/draft-preservation checks. All three open below1second, keep styles isolated and close
without a Chirp capture/Notion request.43saved draft records/Blob bytes remain unchanged in each
run. Lexxola also checks native Escape; the other two use Cancel.
[Sources, raw records, screenshots and limits](staging/three-client-popup-2026-12-10/README.md).

![Actual Lexxola native popup, closed with Escape.](staging/three-client-popup-2026-12-10/lexxola/popup.png)

This covers the specific three-client popup/style evidence gap. Poubel’s1unattributed page error and
broader slowdown checks remain unresolved; no equivalent safe Lexxola details control was observed.
No new screenshot/card receipt or whole Phase1/visual/performance acceptance claim. Figma16,913,
live Slack/independent onboarding/OS notification/release remain open.

## 2026-12-10 — Verify a second real client theme without another user lookup

Connected QA records and BlueNest’s public portfolio identify Poubel. Actual native popup is ready
in373ms; sampled page styles/scroll/attributes remain unchanged and Product Details toggles after
Cancel. No capture/Notion request,43saved drafts unchanged and browser closed.
[Public sources, exact checks and limits](staging/poubel-popup-2026-12-10/README.md).

![Actual native popup on Poubel product page.](staging/poubel-popup-2026-12-10/popup.png)

One site/unattributed error remains unexplained; no general no-slowdown claim. This is second client
popup evidence after Pastael, not a new screenshot/card receipt or all3themes. Picante is password-
gated and not counted. Figma16,913 and broader live Slack/performance/release gates remain open.

## 2026-12-10 — Make Full page test clicks prove readiness

Latest CI stopped before active capture: its picker stayed visible and scroll remained137. The test
used a bare coordinate click. A controlled covered-button case shows that old helper returns even
when the button receives no click. Native locator actionability now refuses that obstruction, then
delivers one trusted click after uncovering. Exact capture/restoration/no-partial-draft checks remain.
Types and all24native checks pass. [Original failure and controlled proof](staging/full-page-actionability-2026-12-10/README.md).

![Actual failed hosted picker before the driver change.](staging/full-page-actionability-2026-12-10/hosted-picker.png)

No app/runtime change or universal historical failure fix is claimed. Native input data was absent
for that exact original event; historical Close/cancel causes and Figma16,913 remain open. Candidate
ZIP/runtime is unchanged; no new packaging/provider card or permission needed.

## 2026-12-10 — Bring the internal review package up to date

New source0419537 ZIP contains current Slack wiring (still inactive) and upload safeguards. Guarded
build, archive/member hashes and exact extracted native flow pass; hosted327 checks are green.
Fresh profile opens the toolbar’s disconnected screen and Settings with zero provider calls/errors.
Browser/server/temp files close; retained login/drafts stay untouched. [Package, checksum and evidence](staging/current-review-2026-12-10/README.md).

![Actual exact extracted review candidate opened via native toolbar.](staging/current-review-2026-12-10/disconnected-toolbar.png)

Old a8ce8ce archive/evidence preserved. This is an internal candidate, not teammate onboarding,
distribution or release approval. Figma16,913 and broader speed/input-history/live Slack/beta remain open.

## 2026-12-10 — Disconnect safely while both screenshots are uploading

A controlled local test removes the connection after both screenshot requests start. Existing calls
finish, but no context upload/card claim/create follows; saved request and images remain intact.
Retry after same-person/workspace reconnect reuses both completed uploads and creates one card.
All23direct-send cases pass; runtime needed no change. [Test scope and raw checks](staging/parallel-disconnect-2026-12-10/README.md).

This is synthetic auth evidence, not an actual logout/reconnect or new live receipt. The preceding
[actual worker-loss Retry screenshot](staging/parallel-upload-recovery-2026-12-10/retry.png) illustrates
a different fault. No new screenshot fabricated; visual/performance/beta acceptance stays open.

## 2026-12-10 — Recover when both screenshot replies are lost

Both real Notion uploads returned200 but their replies were withheld. The test verified durable
in-flight state, stopped the worker, reopened the same saved report and used native Retry. Both
roles got new complete upload generations, preserving report fields and image hashes. Independent
query finds one card; both whole downloads match and42older summaries are unchanged.
[Raw interruption, receipt, hashes and limits](staging/parallel-upload-recovery-2026-12-10/README.md).

![Actual reopened report awaiting Retry after worker loss.](staging/parallel-upload-recovery-2026-12-10/retry.png)

No product fix was needed. The driver now tracks upload→asset roles because original-image response
arrived first; arrival order cannot identify the annotated role. This is recovery evidence, not a
healthy speed/CPU/general reliability/Figma pass. No new grants/production/billing changes.

## 2026-12-10 — Measure the configured-site path with real Notion

A unique owned local test mapping routed native capture straight into the editor. One ordinary-
network sample finished the full automated flow in14.804s, just196ms below15. This is a narrow
single-sample pass; unmapped18.34s still fails, and this synthetic page is not a second client theme.
[Boundaries, raw timing, exact downloads and cleanup](staging/mapped-latency-2026-12-10/README.md).

![Actual configured-site sent state after timing.](staging/mapped-latency-2026-12-10/sent.png)

Independent query confirms one card and both downloaded image hashes.41previous drafts/settings/
other mappings unchanged; owned path removed and browser/server closed. Hosted8b18aa7 passes326
checks. Figma16,913, historical input faults, general speed/live Slack/beta/release remain open.

## 2026-12-10 — Fix the region test reference without relaxing pixels

The raw failed reference included Chirp’s old picker after Cancel; actual crop showed clear source.
The test now captures an independent CDP device surface before any overlay. Initial high-level
clipping failed at zoom, retained and corrected with a no-clip surface capture. Exact crop dimensions
and every pixel remain required; no product change, rescale, masks, tolerance, sleep or retries.
Types and all23 native cases pass. [Failed inputs, corrected source and checks](staging/region-reference-2026-12-10/README.md).

![Actual pre-overlay source at DPR2/zoom1.25.](staging/region-reference-2026-12-10/independent-source.png)

This fixes the observed oracle contamination, not historical Close/cancel causes or Figma16,913.
Whole-flow speed still18.34s in the latest actual sample; beta/live Slack/release remain open.

## 2026-12-10 — Overlap the two screenshots without skipping safety checks

The two frozen image roles now upload together, with fresh authorization per request and an
all-settled barrier before Retry/context/create. Controlled failures verify successful-role reuse,
correct role order and local validation before uploads.303 units/types/build pass;22of23 final
native cases pass, with a stale region reference failure preserved.

One actual normal-network sample completes submit in10.43s/full unmapped flow18.34s, still above
the15s total target. Independent query confirms one card; both whole image downloads match exact
SHA256 and40 older reports stay unchanged. [Raw sample/tests/remaining failure](staging/screenshot-overlap-2026-12-10/README.md).

![Actual sent screen after timing.](staging/screenshot-overlap-2026-12-10/sent.png)

The region failure reference contains the picker while actual crop contains source pixels; next fix
the independent reference capture. Strict Figma16,913, historical Close/cancel causes and beta gates
remain open. One sample is not a latency distribution or general speed acceptance.

## 2026-12-10 — Investigate the failed foundation email

Latest hosted run failed the full-page cancellation check: the page never scrolled after a native
click, and its actual screenshot still shows the picker. Popup closure/source readiness passed.
The new diagnostic records trusted button input and geometry on recurrence; types and both affected
local cases pass. A deliberate failure verified trace export and cleanup, then was removed.
[Failure, actual screenshot and diagnostic limits](staging/cancel-input-2026-12-10/README.md).

![Actual hosted failure: capture picker still present.](staging/cancel-input-2026-12-10/hosted-picker.png)

The historical failure remains unresolved. No runtime workaround or relaxed acceptance check.

## 2026-12-10 — Deploy preparation without activating Slack

The staging Worker and additive metadata migration are live with Slack disabled. Readback confirms
unchanged bindings, stored counts and40 saved drafts; real Notion schema read and both legacy/new
mapping requests pass after reload. The actual Settings action reports unavailable, as intended.
[Deployment, rollback and native evidence](staging/slack-rollout-2026-12-10/README.md).

![Actual deployed Slack-unavailable state.](staging/slack-rollout-2026-12-10/slack-disabled.png)

No permissions, Slack activation or billing change. A new-helper wording assertion was corrected;
latest hosted CI separately failed the existing cancellation/scroll case and remains open. Strict
Figma16,913, speed, live Slack and beta/release acceptance are still unfinished.

## 2026-12-10 — Save the Slack choice for this report only

The composer checkbox now follows its captured site default and saves on/off locally across reopen.
Native evidence confirms2 revisions, no global default or Notion request change, and an unobscured
posting-unavailable notice. Types/build,111 extension checks and three affected native cases pass.
[Raw evidence, corrected test mistake and design limits](staging/slack-composer-2026-12-10/README.md).

![Actual native report with a saved on preference; Slack posting is still unavailable.](staging/slack-composer-2026-12-10/slack-toggle.png)

This completes mock-backed Settings→capture→local toggle wiring, not live Slack acceptance. Scope/
config/migration/rollout approval and checks remain; actual posting is Phase2. Configured Slack lacks
a Figma reference variant; baseline16,913, speed, Close and beta/release gates stay open.

## 2026-12-10 — Pin the site's Slack default without another lookup

Capture now negotiates optional metadata on the existing site lookup, keeping older response formats
usable. A native synthetic capture stores its channel/default locally with one lookup, zero Slack
setup calls and no new Notion payload field. Types/build, unit suites and three affected native
cases pass; old-format capture and Retry still work. [Evidence and limits](staging/slack-capture-2026-12-10/README.md).

![Actual synthetic capture with a locally saved Slack snapshot; composer control still pending.](staging/slack-capture-2026-12-10/capture.png)

No live Slack/config/migration/deployment or speed/CPU acceptance claim. Next the composer toggle;
actual posting remains Phase2 and Figma/Close/speed remain open.

## 2026-12-10 — Keep the report's Slack choice across recovery

Local drafts can now retain a destination-bound channel preference, changed only through the same
identity/revision/frozen-report guards as other editor changes. Old drafts stay readable, changing
destination clears the channel, and Notion request/image bytes stay unchanged. Types/build and all
317 local checks pass, including22 native cases and6new storage/mutation cases.
[Evidence and limits](staging/slack-draft-2026-12-10/README.md). Capture snapshot and composer toggle
wiring are still pending; no new UI screenshot or live Slack success is claimed. Figma/speed/Close
remain open; actual posting stays Phase2.

## 2026-12-10 — Choose Slack channels without typing IDs

Settings now offers explicit Slack loading, site/channel dropdowns and a default posting preference.
Actual native tests with a synthetic API verify default on, saving off, paging retry, stale-write
refusal/reload, removal and disconnect reset. Types/build,103 extension checks and both native cases
pass. No startup traffic or unexpected browser errors. Posting remains unavailable and live Slack
is inactive. [Evidence and design limits](staging/slack-settings-ui-2026-12-10/README.md).

![Actual native Settings after saving an off preference; synthetic API only.](staging/slack-settings-ui-2026-12-10/slack-preference-saved.png)

Settings has no Figma reference frame; no pixel-parity claim. Editor16,913, Close reliability and
speed remain open. Per-report toggle/live activation are still pending, actual delivery stays Phase2.

## 2026-12-10 — Connect Slack setup actions through the real extension worker

Explicit Settings actions now use the prepared client with identity/team guards. All103 extension
checks, types/build and a native Chromium test pass: exact Settings sender works, another extension
page is refused, startup is quiet and zero errors occur. No live Slack activation or UI controls yet.
[Evidence and Figma source](staging/slack-settings-actions-2026-12-10/README.md). Official MCP confirms
Page1 lacks a Settings reference; no Settings1:1 or editor parity claim. Close remains open.

![Actual native Settings during sender-boundary verification; controls remain pending.](staging/slack-settings-actions-2026-12-10/settings.png)

## 2026-12-10 — Reject late Slack setup replies after an account change

The prepared extension client pins identity and sign-in credential even while response data is being
decoded. Strict team/workspace checks prevent mixing channel pages or mappings; errors are safe
and no retry/draft write is automatic. Final99 extension checks, workspace types/build and the prior
root/Worker unit suites pass. [Evidence and limits](staging/slack-client-2026-12-10/README.md).
The client remains unimported; no UI, live permission/API activation or deployment. No new screenshot
is claimed for this code-only preparation. CI input-trace result still pending; Close stays open.

## 2026-12-10 — Observe the lost Close click without hiding it

The native fixture now records focus, hit target and trusted input events, with action traces on
failure. A local pass proves the button received the native click and closed correctly; it does not
explain the intermittent hosted failure. A deliberately forced diagnostic-export check also proves
trace coordinates and cleanup are retained. The temporary throw was removed; assertions stay exact.
[Checks, raw input and honest limits](staging/close-input-2026-12-10/README.md).

![Actual local synthetic warning before a successfully delivered Close click.](staging/close-input-2026-12-10/pending-draft-navigation.png)

## 2026-12-10 — Wire the verified mapping API and keep the Close failure open

The separate Slack mapping endpoint is prepared with strict access/input/provider/revision guards.
Worker types/build and139 checks pass (6new). It is inactive and undeployed; no live scope/config/
migration. [Route proof and exact remaining work](staging/slack-mapping-api-2026-12-10/README.md).

An earlier hosted run still fails native Close after the popup-readiness correction. Popup closed
and source front markers were present, but no DOM click arrived/session remained. A subsequent
passing run does not resolve it; the next task is this preserved failure's input/hit-target cause.

![Actual credential-free hosted Close failure.](staging/slack-mapping-api-2026-12-10/hosted-close.png)

## 2026-12-10 — Verify channel identity and stop delayed writes after sign-out

Prepared mapping saves now ask Slack for the selected public channel and use its current name.
A controlled test caught writes finishing after access was revoked during verification; the database
write now checks access and revision atomically. Both before-failing cases pass, along with all133
Worker checks/types/build. [Actual mock/D1 failure and correction](staging/slack-selection-2026-12-10/README.md).
No live Slack calls, activation, migration or deployment. Mapping route/UI still pending; backend
work adds no new screenshot, and prior actual screenshots remain below. Figma/speed stay open.

## 2026-12-10 — Add Slack metadata without breaking older builds

A separate mapping contract keeps the existing strict response unchanged. Channel/destination edits
share one revision, old saves preserve the channel, and old delete/recreate cannot resurrect it.
Workspace types/build and257 unit checks pass, including7 new contract/D1 cases. Storage helpers
remain internal and migration is not applied to staging; live channel validation/routes/UI and
activation are still pending. [Exact evidence](staging/slack-mappings-2026-12-10/README.md).
No UI changed, so no new screenshot is claimed; previous actual screenshots are preserved below.

## 2026-12-10 — Keep Slack discovery inside the authorized workspace

The prepared GET route requires an active Chirp session and a configured Notion-workspace match
before consulting the matching Slack team's bot. Disabled/incomplete setup and wrong workspaces
make zero Slack calls. Workspace types, Worker build and all118 Worker tests pass, including7 new
D1-backed route cases. It remains unconfigured and undeployed; no new permissions or messages.
[Route evidence/remaining integration](staging/slack-directory-2026-12-10/README.md). No UI changed,
so the actual screenshots already retained below remain the visual evidence.

## 2026-12-10 — Prepare Slack discovery without opening access

The readonly public-channel adapter is prepared with8 mocked safety cases. All111 Worker checks,
types and build pass; no active route imports it. No Slack connection, permission or real message
was added. Workspace-bound route and mapping/toggle integration remain before activation review.
[Code evidence and limits](staging/slack-directory-2026-12-10/README.md). No UI changed, so no new
screenshot is represented as Slack proof; earlier actual screenshots remain below.

Hosted readiness run48494294387 also passes the complete255 checks/types/build/dry-run. This
confirms the controlled readiness correction on CI; strict Figma and full-flow speed still fail.

## 2026-12-10 — Wait until Chrome can receive the test’s click

A controlled test shows the frame can look ready while Chrome’s temporary launch popup remains
open. The driver now waits for popup closure and foregrounds the source before sending native input.
Types/all15 capture cases pass; hosted confirmation is pending, without a blanket historical-fix claim.

![Actual failed hosted frame before the readiness correction.](staging/launch-readiness-2026-12-10/hosted-stalled.png)

[Before regression, correction and exact limits](staging/launch-readiness-2026-12-10/README.md).
No application workaround/retry or new provider card. Continuous work has an idle safety wake-up;
no paced gap or noon stop remains. Notion retains text/repository screenshots while inline image
publication and independent image downloads have connector limitations.


## 2026-12-10 — Overlap checks without crossing the safety barrier

Fresh schema/person reads now overlap, but every check must finish successfully before reservation.
Tests also preserve the longest concurrent rate-limit wait. All254 checks pass; actual metadata
requests overlap308ms. The full sample remains22.45s, so overall speed acceptance stays open.

![Actual staging receipt after the timed flow.](staging/metadata-overlap-2026-12-10/sent.png)

[Guard tests, trace and honest limits](staging/metadata-overlap-2026-12-10/README.md).
One card independently queried; whole-file download proof still blocked by the connector incident.
Next address input readiness indicated by the intermittent CI Close failure.


## 2026-12-10 — Remove work the normal editor does not need

Database discovery now waits for Change instead of running on every editor open. Full250 checks
pass, and actual setup makes two fewer requests. This sample still takes22.88s overall, so speed
acceptance remains open; the request reduction is not presented as a measured latency gain.

![Actual staging receipt after timing.](staging/lazy-catalog-2026-12-10/sent.png)

[Before/after request evidence and limits](staging/lazy-catalog-2026-12-10/README.md).
Exactly one card independently queried; new whole-file download verification is blocked by a Notion
connector incident. Continuous work replaces the old pacing/noon stop; both schedules are disabled.


## 2026-12-10 — Prepare an evidence-based morning handoff

The preliminary11:47PKT report separates the working tested staging path/current ZIP from Figma,
speed, intermittent reliability, Slack/beta/release and later-phase work. Latest hosted250 checks
pass, no owned browser remains, and the ZIP checksum still matches. Noon shutdown is pending.

![Previously recorded actual ordinary Pastael staging receipt, reused evidence.](staging/ordinary-send-2026-12-10/sent.png)

[Preliminary report and exact remaining gates](overnight-morning-report-2026-12-10.md).
No new test/card or finalized-product claim was added for this documentation checkpoint.


## 2026-12-10 — Verify the current packaged first-time flow

Refreshed the review ZIP from committed a8ce8ce, including the hint fix. Its actual extracted build
opens Chirp from the toolbar, shows the disconnected screen and opens Settings while removing the
overlay. The worker responds; zero provider calls/errors, with no sign-in or new card.

![Actual disconnected flow from the current extracted candidate.](staging/current-review-2026-12-10/disconnected-toolbar.png)

[Current candidate, checksum and native evidence](staging/current-review-2026-12-10/README.md).
49files/730,435bytes; hosted full250 passes. This is staging review, not release or teammate acceptance.


## 2026-12-10 — Remove a warning for behavior already fixed

The picker no longer warns that sticky elements may repeat. It keeps the useful scroll/restoration
hint. Build and the existing sticky-content/tab-switch checks pass, with no capture logic change.

![Actual native picker with corrected hint.](staging/capture-hint-2026-12-10/updated-picker.png)

[Evidence and limits](staging/capture-hint-2026-12-10/README.md). No Figma reference/parity claim or
new report; old staging ZIPs remain pinned until regenerated from this committed source.


## 2026-12-10 — Stop capture when the tester changes tabs

A real tab switch during full-page capture produces a visible refusal, restores the source page
and saves no partial report. Types/the new native case pass; no application fix was needed.

![Actual native refusal after tab switching.](staging/tab-switch-2026-12-10/tab-switch-refusal.png)

[Exact assertions, logs and limits](staging/tab-switch-2026-12-10/README.md).
Synthetic fixture only; no real Notion card or new full250 pass claimed.


## 2026-12-10 — Prevent packaging an out-of-date build

The staging packager now refuses uncommitted runtime inputs, builds itself and rechecks source/HEAD.
A controlled untracked-file probe verifies refusal; clean input produces the same ZIP checksum as
the candidate already loaded successfully in Chromium. No repeated browser run is needed for equal bytes.

![Previously recorded extracted Settings for the byte-identical ZIP.](staging/review-bundle-2026-12-10/extracted-settings.png)

[Guard evidence, build and checksum](staging/bundle-source-2026-12-10/README.md).
One-command staging preparation is documented; no distribution/release or broad reproducibility claim.


## 2026-12-10 — Make the staging build portable for review

Prepared a staging-only ZIP with exact file inventory and checksum. Its extracted files load in a
fresh isolated Chromium profile with the expected extension identity; Settings/Connect and the
actual worker work without provider calls. Font license and all49 built files are preserved.

![Actual disconnected Settings from the extracted staging ZIP.](staging/review-bundle-2026-12-10/extracted-settings.png)

[Bundle/checksum, install steps and evidence](staging/review-bundle-2026-12-10/README.md).
No release, distribution, new sign-in or teammate-onboarding claim. The local candidate still includes
diagnostic pages and retains all Figma/speed/reliability/beta gates. Script/evidence are committed;
the generated ZIP is local under ignored dist.


## 2026-12-10 — Narrow the intermittent timeout to closing the overlay

Hosted markers now prove the Close action returns but the overlay does not detach; later return
navigation is never reached. The new worker-recovery case passes there. Added DOM-click/session
presence evidence and a shorter close assertion so failure capture can finish within the test budget.

![Actual failed hosted warning screen before the close boundary.](staging/close-boundary-2026-12-10/hosted-warning.png)

[Precise hosted stages and final diagnostic validation](staging/close-boundary-2026-12-10/README.md).
Types/one native case pass locally, but no runtime fix or historical-failure resolution is claimed.
No retry, app change or new real report. Next distinguish input delivery from background close.


## 2026-12-10 — Keep an unconfigured capture through worker restart

The native browser now verifies a captured report survives Chrome terminating its extension worker
before a destination is chosen. Reopening on the same tab restores the pending destination screen
and exactly the same report/request/PNG, without a Notion call or replacement capture.

![Actual recovered pending destination screen in a synthetic native fixture.](staging/pending-worker-2026-12-10/pending-destination-recovered.png)

[CDP stop/running evidence, initial driver correction and final checks](staging/pending-worker-2026-12-10/README.md).
Types/new native case pass. This is worker recovery on one retained tab, not full browser restart.
No application change needed. Test count 249; a full249 pass is not yet claimed.


## 2026-12-10 — Block a changed identity from sending an already-open draft

The native editor now has regression coverage for switching person, switching workspace or
removing the connection after opening a saved report. Each refuses submission before any external
request and keeps the saved-state snapshot. Restoring the original identity/reloading recovers it.

![Actual synthetic wrong-person refusal after the editor was already open.](staging/open-editor-identity-2026-12-10/open-editor-person-refused.png)

[All three refusal images, exact assertions and limits](staging/open-editor-identity-2026-12-10/README.md).
Workspace types/extended native proof pass; no app change needed. This is mocked-provider coverage,
not a live account switch. Existing upload/privacy/retry proof continues after restoring identity.


## 2026-12-10 — Preserve the recurring navigation timeout

A newer hosted run fails pending-draft navigation while its saved-editor proof and region cases
pass. Its actual screenshot confirms reopening and the warning succeeded; the later close/read/
return sequence lacks enough timing evidence. Added precise stage markers instead of guessing a fix.

![Actual failed hosted warning screen, captured before the timeout.](staging/navigation-stall-2026-12-10/hosted-warning.png)

[Failure log/artifact and instrumented local check](staging/navigation-stall-2026-12-10/README.md).
Types/one affected native case pass; no timeout increase or retry. The historical hosted stall
remains unresolved. No real card/account/application/design change or full acceptance claim.


## 2026-12-10 — Make the current acceptance status unambiguous

The latest hosted cfa5859 passes 248 checks/types/build and staging dry-run. HANDOFF, BUILD and the
acceptance checkpoint now distinguish the fixed saved-reload URL race from historical intermittent
region/cancel/navigation failures. Earlier evidence is preserved; all product gates remain open.

![Existing actual passing region fixture; reused evidence, no new UI run for this documentation step.](staging/region-artifacts-2026-12-10/native-fixture.png)

[Exact CI head/job and reconciliation limits](staging/checkpoint-2026-12-10/README.md).
No extra provider card, runtime change or fabricated screenshot. Next use the remaining acceptance
matrix for one meaningful gap; do not repeat resolved fault checks solely to accumulate passes.


## 2026-12-10 — Keep the evidence needed to diagnose a pixel failure

The saved-reload fix passes the hosted full check. The separate intermittent region comparison
still lacks its original raw images, so the native test now preserves its viewport, expected crop,
actual crop and first exact RGBA difference on failure. Exact assertions remain unchanged.

![Actual passing synthetic region fixture after capture and close.](staging/region-artifacts-2026-12-10/native-fixture.png)

[Four native passes, controlled diagnostic verification and hosted result](staging/region-artifacts-2026-12-10/README.md).
The generated one-pixel probe verifies artifact contents; it does not reproduce the historical issue.
No real account/card or capture implementation changed. Region reliability, Figma and speed remain open.


## 2026-12-10 — Fix stale screenshot source reuse during saved reload

Hosted diagnostics show a decoder receiving the old screenshot URL, followed by revocation and an
image error. Clearing media before the reload key changes keeps the editor loading until its fresh
source arrives. A deterministic regression fails before and passes after; full local 248 checks pass.

![Actual failed hosted fixture end state; mocked success does not override console failure.](staging/stale-reload-2026-12-10/hosted-end-state.png)

[Failure sequence, before/after checks and limits](staging/stale-reload-2026-12-10/README.md).
Hosted confirmation is pending. Strict Figma 16,913 pixels, full-flow speed and intermittent region
pixel reliability remain open. This step uses mocked providers; no real Notion report was created.


## 2026-12-10 — Identify the failing resource class without hiding the failure

The hosted artifact narrows ERR_FILE_NOT_FOUND to a local image blob. Preview-release assertions
pass, so this is not declared fixed. Test-only labels now preserve creation/release/image ownership
across reloads without opaque URL IDs or contents. Final native1probe/types pass, not a new full suite.

![Actual failed hosted fixture end state, despite its mocked success screen.](staging/blob-diagnostics-2026-12-10/hosted-end-state.png)

[Actual failure and67-event/11-document local diagnostic](staging/blob-diagnostics-2026-12-10/README.md).
Next correlate failing blob owner; region pixel, exact Figma and speed remain open. No real account/card
or production change. A success screen alone is not acceptance when console checks fail.

## 2026-12-10 — Stop a displayed preview pointing at a released URL

A native failed-send transition reproduces cleanup releasing an attachment URL while the image
still references it. Detaching that old src before release fixes the invariant without changing
sampling, File/upload bytes or privacy. It is not proven to explain the old hosted missing-file error.

![Actual fixture used for failed-send attachment replacement.](staging/preview-lifetime-2026-12-10/native-fixture.png)

[Before failure, rationale and final failed full-check log](staging/preview-lifetime-2026-12-10/README.md).
Types/build/231units and16of17native pass, including preview/upload proof; a region pixel case fails.
No full248pass or hidden rerun. Next diagnose raw source/crop pixels; no live profile/provider action.

## 2026-12-10 — Make hosted failures diagnosable

The newer hosted run passes previous cancel/navigation checks but fails proof on ERR_FILE_NOT_FOUND.
Past runs saved no artifacts/resource locations, so no cause is guessed. Native fixtures now retain
safe resource details, cleanup markers and snapshots; CI uploads test-results only on failure for1day.
Error assertions remain strict. Final2affected native cases/types pass after diagnostic adjustments.

[Actual failed log and safe closure records](staging/hosted-diagnostics-2026-12-10/README.md).
No root-cause fix/full248new-run claim. No new product UI screenshot or live capture: prior actual
shots remain evidence. Next read hosted artifacts; runtime/deploy/permissions remain unchanged.

## 2026-12-10 — Readable refusal without changing the guard

The native error popup was80px wide. A launch-only stylesheet gives it320px, wrapped status text,
a full-width Settings action and visible focus. All248 checks pass locally, including width/overflow/
focus and the same draft/identity protections. The normal editor/reference is unchanged.

![Actual native popup after width/focus fix.](staging/launch-error-2026-12-10/after-person-blocked.png)

[Before failure, complete local log and separate hosted failures](staging/launch-error-2026-12-10/README.md).
Previous hostedc32ec41 failed cancellation/navigation while identity passed. These remain unresolved;
local success is not a hosted fix. No retries/suppression, new grants, production or Worker deployment.

## 2026-12-10 — Refuse another identity without losing the pending draft

Native synthetic person/workspace switches cannot open an editor or overwrite an unsent draft;
the saved source URL is absent from refusal UI. Returning to the original identity reopens the same
PNG/request. All12capture-native cases/types pass; no runtime identity change or real account test.

![Actual native refusal popup; narrow wrapping is the next usability issue.](staging/draft-identity-2026-12-10/person-blocked.png)

[Evidence and corrected initial test assumption](staging/draft-identity-2026-12-10/README.md).
The guard is stronger than the first test expected. Its80px popup is cramped; that separate layout
follow-up does not mean draft/identity protection failed. No live card, grants or deployment.

## 2026-12-10 — Keep the original page clear when a draft moves across navigation

A native regression exposed a real warning gap: pending destination kept the old screenshot/source
but omitted the original-page notice after navigating. The existing editor notice now appears there
as well. The whole saved state stays identical; returning to the original page removes the notice.

![Actual native fixture showing source notice before choosing destination.](staging/draft-navigation-2026-12-10/after.png)

[Before failure and full247-check validation](staging/draft-navigation-2026-12-10/README.md).
No Notion card/live profile or reference change. This functional safety fix does not close strict
Figma/speed acceptance. New hosted head still requires its result after push.

## 2026-12-10 — Make the staging handoff accurate

Artifact identity/grants/CSP/entrypoints and both policy tests pass. README/ONBOARDING now use the
correct isolated-profile v2 directory and real toolbar/Settings/Retry flow, preserving login/drafts
and limiting setup to approved staging pages. Stale proof-action/501/planned-CI text is corrected.

[Audit evidence and limits](staging/beta-build-audit-2026-12-10/README.md).
Diagnostic pages remain shipped in staging. No production package/new install or claim that another
teammate completed setup. Existing actual UI screenshots remain linked; no fabricated new visual.

## 2026-12-10 — Retain outage edits in automated native coverage

The existing field Retry regression now edits while fields are unavailable, closes/reopens, retries
and compares the same saved report ID, both image hashes and fields. The stale-editor conflict check
still passes. Targeted native test10.8s and workspace types pass; total stays246 (no extra test case).

![Actual mocked-provider native fixture: edit saved during outage.](staging/field-retry-2026-12-10/field-outage-edits.png)

[Logs and restored-fields screenshot](staging/field-retry-2026-12-10/README.md).
This extends credential-free coverage; it is not a new live card, runtime change or Figma pass.

## 2026-12-10 — Ten-minute continuation interval

Umer shortened recurrence again to10 minutes. Next scheduled activation08:27PKT; noon stop and
no overlapping tasks remain. Scheduling-only change; no product/UI/test/card/deployment change.

## 2026-12-10 — Shorter unattended work gaps

At Umer's request, recurrence is now15 minutes rather than30. Work stays limited to one bounded
slice per activation with no overlap, and still stops at noon Pakistan time. This reduces the quota
buffer without promising unlimited usage. Scheduling only: no product or visual change; preceding
actual screenshots remain the evidence. [Run configuration](overnight-run-2026-12-10.md).

## 2026-12-10 — Retry fields without losing the screenshot or signing in again

A diagnostic schema503 in the actual editor left the screenshot and editable title safe, with Create
card disabled. Native Retry restored fields and the same report/identity. No file/card was sent.

![Actual unavailable-fields state with saved edits and Retry.](staging/field-retry-2026-12-10/field-error.png)

The driver then failed using a sent-screen close label in the editor. That failure stays recorded;
correcting the helper and reopening only the same draft verified actual Close editor/reopen, fields,
image hashes and identity. No new capture/card;37other reports unchanged during this resumption.
[Initial evidence, limits, corrected same-draft check and recovered screenshot](staging/field-retry-2026-12-10/README.md).
No product change or new full-run claim; speed/Figma remain open.

## 2026-12-10 — Current acceptance, without counting tests as product completion

The evidence matrix now includes ordinary multipart files, actual worker-loss recovery, metadata
invalidation and hosted full246 checks. BUILD is shortened around present gates while preserving
historical evidence and SPEC budgets. Stale planned-CI/old30-second target wording is corrected.

[Current checklist](BUILD.md) and [requirement evidence/remaining beta gates](staging/phase1-acceptance-2026-12-10/README.md).
Strict Figma, full-flow speed, Slack setup, broader client/teammate beta and release remain open.
No extra card or invented screenshot for this docs step; [actual prior recovery screenshots](staging/multipart-recovery-2026-12-10/README.md)
remain the UI evidence. No runtime/deployment/scope change.

## 2026-12-10 — Recover from a worker stopping during multipart upload

A real worker stop after the PDF's first part returned HTTP200 left durable progress uncertain.
The reopened editor preserved the same report, fields and files. Retry restarted that upload with a
new ID, completed all three parts, and produced exactly one independently verified Notion card.
Both entire screenshots and the entire22MB PDF matched saved hashes;36earlier reports unchanged.

![Actual interrupted report reopened while fields load, before Retry.](staging/multipart-recovery-2026-12-10/retry.png)

[Native worker-stop/new-generation proof, sent screen and exact downloads](staging/multipart-recovery-2026-12-10/README.md).
Zero extension/site errors. Uncertain old upload may remain unattached until expiry; no lost part
was falsely acknowledged. No product/deployment change or speed/CPU acceptance claim.

## 2026-12-10 — A large attachment through the actual in-page flow

The ordinary-network native editor sent a synthetic22MB PDF after a real worker restart preserved
its saved attachment. All three parts completed; independent verification downloaded both screenshots
and the entire PDF with exact hashes, and found exactly one card.35earlier reports stayed unchanged.

![Actual editor with saved large PDF after worker restart.](staging/ordinary-multipart-2026-12-10/editor.png)

[Native progress, receipt, actual sent screen and full-file hashes](staging/ordinary-multipart-2026-12-10/README.md).
Hosted full246 checks/dry-run are green. Browser closed/login kept. No product/deployment change or
CPU/speed claim; interruption during multipart remains separate from this restart-before-send proof.

## 2026-12-10 — Keep metadata fresh when the destination or workspace changes

The remaining repeated schema checks happen at distinct confirmation/edit/send stages. Before
considering broader caching, three new regressions confirm that removing Project/Assignee after
editor options load or switching workspaces blocks sending safely and preserves the screenshot.
All84 extension tests/types pass; hosted full243 checks at036f78c are also green. Runtime unchanged.

[Regression evidence and hosted head](staging/metadata-invalidation-2026-12-10/README.md).
[Existing actual sent screenshot and independently verified files](staging/same-person-2026-12-10/README.md)
remain the UI evidence; no new provider card or fabricated screenshot for this tests-only step.
Speed and strict Figma acceptance remain open.

## 2026-12-10 — One person check covers matching reporter and assignee

A self-assigned report verified the same person twice. Direct sending now shares one fresh strict
verification for those matching roles; different assignees and every retry retain fresh validation.
There is no cross-request cache, and provider authorization/duplicate/card ledger guards remain.

All 243 checks pass, including retry, wrong-person and unavailable-person regressions. The actual
rebuilt extension confirms 25 submit requests instead of27, one real card and both exact files.

![Actual sent screen after this change.](staging/same-person-2026-12-10/sent.png)

[Code rationale, failing-before regression, full logs and independently verified files](staging/same-person-2026-12-10/README.md).
Full flow still takes22.19seconds in this single sample, so speed acceptance remains open. Earlier
samples stay recorded; no general improvement claim, Worker deployment or billing/permission change.

## 2026-12-10 — Where the request time goes

One diagnostic native flow took 22.17 seconds overall and 13.95 seconds after Create card.
The send phase made 27 requests: Notion durations total 8.51 seconds, staging 5.27 seconds.
Twelve fresh access checks account for 4.29 seconds. Network timing is not Worker CPU, and these
numbers do not promise equivalent savings. Repeated metadata deserves scoped reuse/invalidation
review; existing authorization, duplicate detection and durable ledger checks stay intact.

![Actual profiled sent screen, captured after timing ended.](staging/request-timing-2026-12-10/sent.png)

[Trace, conditions, chart and independent receipt](staging/request-timing-2026-12-10/README.md).
Exactly one card/both screenshots verified, 33 earlier reports unchanged. No product/deployment
change; full speed target and strict Figma remain open. Original slower sample remains recorded.

[Notion edition](https://app.notion.com/p/430d8c3ba7158135bb89cc4bf905d3b0)

Last updated: 2026-12-10. Living case study; v2 is in development.

**Current checkpoint:** Downloads and sticky repetitions are fixed. The approved editable Figma
reference now exists and the original is unchanged. Native button-paint fixes reproduce in the
production build; exact aligned matching remains failed at16,913 pixels, without masks or tolerance.

## Measuring a healthy flow without hiding setup time — 2026-12-10

Hosted CI is green after the preview-readiness correction. A native healthy region sample opens
its frame in104ms and reaches the picker in115ms. Submit-to-card takes13.93s, but the complete
automated path including first-site destination selection takes23.70s. The15s full-path comparison
fails; no general speed acceptance is claimed. All clock boundaries/conditions remain explicit.

![Actual measured flow's sent screen; timing evidence is recorded separately.](staging/healthy-latency-2026-12-10/sent.png)

[Raw timings, chart, exactly-one-card query and both complete file hashes](staging/healthy-latency-2026-12-10/README.md).
Both310,452-byte files match;32older summaries stay unchanged. No product fix or paid upgrade is
used to disguise the slower sample. Next profile metadata/send costs while retaining all guards.

## Waiting for the actual image before checking it — 2026-12-10

Hosted CI catches an image-decode failure in the existing saved-editor test after reopening. The
new restricted-page test passes. Preview code replaces the original URL with a sampled thumbnail;
the screenshot check now waits for that image's ready signal, keeping its strict decode assertion.
Three fresh native runs and type-check pass. [Failure/source reasoning and exact validation](staging/image-readiness-2026-12-10/README.md).
The new hosted result is pending, so CI is not marked green from local tests. No product render
changed; existing actual screenshots remain current. Healthy latency measurement follows this fix.

## Restricted pages stop before capture or sign-in — 2026-12-10

Native Chrome accepts/lists the correct notification on its settings page, another extension and
the real Web Store. There are no injection, capture, OAuth, provider calls or reports. A disposable
no-auth profile keeps the retained staging login untouched. Visible OS toast delivery is still a
manual beta check; headless API acceptance cannot prove it.

![Actual companion extension page remains unchanged. This is not a notification screenshot.](staging/restricted-pages-2026-12-10/restricted-extension.png)

[Actual reports, independent browser-control failure and limits](staging/restricted-pages-2026-12-10/README.md).
A controlled Store response initially closes Chrome even without Chirp; the real Store works, so
no product fix or invented root cause was needed.1new native regression brings combined checks
to239; current product rendering/Figma gate is unchanged.

## Repeated clicks and keyboard sends still make one card — 2026-12-10

A native double-click attempt followed by2Command–Enter presses reaches3form submissions while
the first send is running. Safe counters observe only1Notion create and1reservation/claim/receipt.
An independent query confirms1card, and both314,138-byte downloads match. All31earlier report
summaries stay unchanged. No product change was needed.

![Actual sending state after repeated native input.](staging/rapid-submit-2026-12-10/submitting.png)

[Actual sent screen, counters, complete files and limits](staging/rapid-submit-2026-12-10/README.md).
This covers repeated input for one report; wider races/beta, networking and strict Figma remain open.

## Recovering an upload after the worker disappears — 2026-12-10

The native test stops the worker after a real file-send HTTP200while local progress still says
inflight. Reopening keeps the report; Retry starts a new upload generation and creates exactly1card.
Both complete3,339,768-byte downloads match, and all30earlier report summaries stay unchanged.
There are no captured extension or site errors in this sample. No product change was needed.

![Actual interrupted-upload report after the new worker opens it.](staging/upload-recovery-2026-12-10/upload-retry.png)

[Actual sent screen, durable progress/worker-stop evidence and exact files](staging/upload-recovery-2026-12-10/README.md).
This proves one single-file acknowledgement-loss/worker-stop scenario, not all crashes or multipart
video recovery. Strict Figma and broader acceptance remain open.

## Rolling the compatibility fix into staging — 2026-12-10

The relay counterpart is deployed to Axel's staging Worker as05f1c6f3 after target/settings/rollback
review and the passing238checks. Readback confirms unchanged bindings/configuration and a retained
rollback. Native ordinary-network capability/schema smoke passes with the existing login. No new
card or UI change; the previous actual screenshots remain current. [Deployment and limits](staging/relay-projection-2026-12-10/README.md).
A live legacy failure case remains unverified: all5owned frozen legacy reports are already sent,
and no completed report or ledger was altered to force a test.

## Fixing Retry without creating another card — 2026-12-10

The existing-card query now requests its two identity properties explicitly. Validation and duplicate
protection remain strict. The real provider-shape fixture fails before this fix; all238checks pass
after it. Rebuilding/reloading lets native Retry recover the original report/card. An independent
query finds exactly1card, and both3,340,711-byte downloads match the saved SHA256values.

![Actual same-report Card created screen after the fix.](staging/receipt-retry-2026-12-10/recovered.png)

[Initial failure, regression, safe native trace and exact recovery proof](staging/receipt-retry-2026-12-10/README.md).
No new report was allocated during recovery. The direct path is verified; matching relay changes
are locally tested and still await staging deployment. Figma/network/beta gates remain separate.

## A real failure test finds a Retry bug — 2026-12-10

Losing the receipt response after a successful send preserves the draft and exposes Retry, but
Retry cannot finish. A same-ID audit proves one existing card: Notion's default query returns only
Name, while explicit Reported by/Chirp ID projection returns the identity required by our validator.
The duplicate guard remains intact. [Actual failed UI and query evidence](staging/receipt-retry-2026-12-10/README.md).
A narrow query-projection fix and recovery of this same report come next; this test is not passed.

## Separating proven behavior from remaining acceptance — 2026-12-10

The Phase1 audit ties each requirement to local tests and real-provider evidence, keeping the two
separate. Hosted GitHub foundation checks and staging dry-run are already green at6d29c14; the
old unverified-execution wording is corrected. Slack setup, wider themes/beta, performance/network
reliability and exact Figma matching remain open. The next useful test is native direct Retry after
a lost receipt response, proving the same report yields one card. [Matrix and exact CI steps](staging/phase1-acceptance-2026-12-10/README.md).
This is a nonvisual audit; the preceding actual screenshots remain current.

## Sending without the network workaround — 2026-12-10

A real full-page Pastael capture now reaches one owned Notion card using ordinary DNS/protocols.
The saved login survives extension reload, and a real worker stop/reopen preserves the report.
Both downloaded screenshots match the saved3,341,083-byte files exactly. All28earlier report
summaries remain unchanged. There are0extension errors and5separate storefront/third-party errors.

![Actual full-page composer after worker restart, before normal-network send.](staging/ordinary-send-2026-12-10/editor.png)

Independent provider query/file checks and Notion MCP confirm one card, Triage, selected fields,
readable body and the expected screenshot/context roles. Context collection remains disabled;
this does not finish Phase1, prove broad networking reliability or waive16,913pixel differences.
[Actual sent screen, receipt and limits](staging/ordinary-send-2026-12-10/README.md).

## Observing the real browser transport — 2026-12-10

Two fresh native browser launches complete health, authenticated capability and owned schema reads
without a workaround. Safe transport metadata confirms IPv6 with HTTP/2 and HTTP/3. The earlier
intermittent failure does not reproduce; this is successful current evidence, not a claimed fix or
general network acceptance. No new card or UI change. [Both raw safe reports and limits](staging/network-transport-2026-12-10/README.md).
Next is an ordinary-network screenshot-to-Notion receipt; the strict visual failure stays open.

## Testing without the network workaround — 2026-12-10

The unattended run continues with functional checks while strict pixel differences stay open.
A native extension using ordinary DNS/protocols can read the authenticated screenshot capability
and inspect the owned staging database with the saved login. Public health requests still fail
intermittently; the IPv4 fallback succeeds. Networking remains open, and no new card was created.
Driver-only origin/message assumptions were corrected without weakening product guards.
[Safe timings, raw results and limits](staging/network-check-2026-12-10/README.md). No visual change
was made; the actual editor screenshots below remain current.

## Overnight acceptance run started — 2026-12-10

Umer approved unattended work, then extended the finish to noon Pakistan time. Automatic
continuations initially ran every ten minutes; Umer then requested thirty-minute spacing with one
bounded work slice per activation to reduce quota pressure. Checkpoints permit later resumption
when the app/provider is available, without a guarantee of avoiding usage limits. Further visual investigation is capped at 30 minutes, after
which unresolved strict differences are recorded and screenshot-to-Notion checks continue.
This changes work order only; matching is not waived. Existing actual screenshots below remain
current evidence. Verified steps are committed/pushed and the morning report records all failures.
[Run plan, deadline and progress](overnight-run-2026-12-10.md). Notion edition updated.

## Keeping production paint values faithful — 2026-12-10

Comparing the aligned design exposed fractional button colours being rounded by the production
CSS minifier. Component-local RGB values now preserve those source paints, and the fill/highlight
aligns to the native border. The rebuilt screenshot reproduces the measured improvement, with
native editor/recovery checks passing.

![Actual implementation after the production paint fix.](design/aligned-button-2026-12-10/aligned-comparison/actual.png)

The aligned strict diff is16,913 pixels; the preserved original comparison is18,702. Both still
fail and include every pixel. [Raw reports, source paints and build proof](design/aligned-button-2026-12-10/README.md).
This is further rendering progress, not an exact-match claim or a new design edit.

## Aligning the design with approved choices — 2026-12-10

Umer approved a separate editable reference frame. It preserves the original and updates only the
approved labels, Medium default, destination text and Phase2 action scope. All107 layers stay native
and editable. Missing Inter Tight fonts were resolved through account upload of the existing OFL
font files, with no substitution or plan change.

![Actual editable aligned Figma frame.](design/aligned-reference-2026-12-10/aligned-reference.png)

The original export is unchanged at every pixel. Both comparisons remain strict and failed:
17,430 pixels differ against the aligned frame, with all rendering differences still counted.
[Open the new frame and review both reports](design/aligned-reference-2026-12-10/README.md).
This creates a consistent reference; it does not itself complete pixel matching.

## Fixing blockers before more features — 2026-12-10

Downloads and repeated headers are now independently fixed. The visual work refreshes the official
Figma source, confirms its actual fills/font styles, and improves native shadow sampling. The strict
diff drops19,754→18,967 pixels; it still fails and has no masks, tolerance or reference edits.

![Actual rebuilt native editor, keeping the approved product choices.](design/rendering-blockers-2026-12-10/comparison/actual.png)

The old design still conflicts with the approved labels, Medium default and Phase2 Copy scope;
other renderer differences also remain. A separate design-reference proposal is prepared, with
no design changes made. [Raw diff, rejected alternatives, source audit and exact proposed changes](design/rendering-blockers-2026-12-10/README.md).
No unrelated feature work proceeds past this gate. CSS follow-up native editor/proof checks pass.

## Keeping page headers from repeating — 2026-12-09

The next real-page bug was duplicated fixed/sticky content between full-page tiles. Capture now
puts sticky elements at their document position and includes viewport-fixed overlays once, while
preserving fixed elements anchored inside transformed containers. It restores exact inline styles
and keeps site changes after success, cancel or a stopped background worker.

![Actual Pastael full page delivered without repeated headers or product gallery.](staging/sticky-full-page-2026-12-09/full-page.png)

The repeated logo drops from three occurrences to one. The real1440×3972 capture reaches Notion;
independent metadata and both complete downloaded files match. All27 earlier report summaries stay
unchanged. Full238 checks/types/build pass. [Evidence and limits](staging/sticky-full-page-2026-12-09/README.md).
Figma matching remains separate and unaccepted; no paid, permission or production change.

## Verifying the delivered files — 2026-12-09

All six Pastael screenshot downloads now match their saved byte lengths and SHA256 hashes. The
smaller files succeed with whole reads; the full-page pair needs smaller bounded parallel ranges
and retries after intermittent file-host failures. The verifier still rejects incomplete/wrong
ranges and compares complete files. The reports were already delivered, so no resend was needed.

![Actual downloaded protected screenshot, with masking and no annotation drawings.](staging/download-verification-2026-12-09/downloaded-protected-original.png)

[Complete receipts and limits](staging/download-verification-2026-12-09/README.md). Sticky full-page
repetitions and Figma matching are being handled as separate fixes; this completes file proof only.

## Pastael exposes a real viewport bug — 2026-12-09

Tested visible, selected-region and full-page captures on the actual Pastael product page. A stable
scrollbar gutter shrank Chirp’s percentage-sized iframe by15px, shifting the composer and region
coordinates. Switching the iframe to viewport units fixes the actual surface; exact native crop
checks pass at DPR1/100% and DPR2/125%, with an effective classic-scrollbar fixture.

![Actual Pastael report after annotations, pixelation, crop and native worker restart.](staging/pastael-live-2026-12-09/visible-editor.png)

All three modes send successfully and preserve fields, annotations and image hashes after a real
worker stop/reopen. Source scroll/styles restore,24 earlier report summaries stay unchanged and
there are0 extension-origin errors (2 separate site errors).234 current checks are valid across
combined full/focused runs; types/build pass. One-card metadata verification is recorded separately
from file-byte verification: Notion’s download host times out from this machine, including ranges.
File lengths/hashes remain unaccepted until downloads succeed. Full-page tiles also repeat sticky
headers/product content; reaching the footer does not mean seamless stitching.

[Actual screenshots, receipts, verification and limits](staging/pastael-live-2026-12-09/README.md).
No Shopify writes, new grant, Worker deployment, paid or production change. Static Figma baseline
remains19,754 changed pixels, unaccepted. Broader client/context/privacy/network/beta gates remain.

## Verifying the refined UI with a real report — 2026-12-09

The remaining PDF/remove icon samples improve the strict comparison while dense screens retain
vectors. Calendar/caret variants were rejected rather than promoting a worse or unchanged count.
The raw static review now differs by19,754 pixels; no masks, tolerance or source edits and no1:1 pass.

![Actual connected in-page editor after date, assignee, PNG and PDF survived closing/reopening.](staging/visual-cleanup-2026-12-09/editor.png)

The real toolbar captured an owned page, then title/description, Medium, deadline and self-assignee
were edited and two original files added. Escape/reopen preserved everything. Independent Notion
verification finds exactly1 correct card; both screenshot roles and original PNG/PDF downloads
match every byte. A48×48 display thumbnail does not replace the512×192 original upload.

All19 earlier report summaries stayed unchanged;0 errors and no repeated login.229 checks/types/
builds pass. No Worker deployment, new grant, paid plan or production change. Case study updated
with this actual screenshot; source reference, rejected variants and remaining limits are in the
[detailed evidence](staging/visual-cleanup-2026-12-09/README.md). Broader product acceptance remains.

## Prioritizing the visual match — 2026-12-09

Umer asked to finish matching before other features. Exact official layer settings informed the
empty date format, opacity composition, source-native icons with dense-screen vectors and clearer
bounded thumbnails. Thumbnail display never changes the original uploaded File.

![Actual rebuilt review editor, using design media and sample identity; not a live receipt.](design/fidelity-priority-2026-12-09/final/actual.png)

229 checks/types/builds pass. Date edits/clear/reopen, high-density icon sizing and existing native
focus/attachment/retry behavior pass. The raw comparison improves from21,194 to19,935 pixels, with
no masks, tolerance or source alteration. This remains a failed literal gate. The old frame's
Owner/For, empty Priority and Copy action conflict with retained approved choices; other font,
shadow, thumbnail, caret and native-control differences also remain. They are not all intentional
or waived. No1:1 completion claimed, no new Notion send/deployment/paid change. The next work stays
on this reference/rendering gate. [Detailed evidence](design/fidelity-priority-2026-12-09/README.md).

## Three screenshot modes, with safe cancellation — 2026-12-09

The in-page picker now offers visible area, region and full page. Region reports retain only the
selected pixels. Full page scrolls and stitches uncovered rows, then restores the page. Escape,
size/layout limits and a worker-interruption watchdog prevent incomplete captures becoming drafts.
No additional permission, backend deployment or paid upgrade was needed.

![Actual full-page capture reopened in the in-page composer; field metadata still loading.](staging/capture-modes-2026-12-09/fullPage-editor.png)

Native crops match exact Chrome pixels at normal and high-density125% zoom; full-page pixels match
an independent full-document screenshot. Cancellation, oversize refusal and actual worker stop pass.
The connected run reused login, sent both modes and kept18 prior reports unchanged with0 errors.
Independent queries find exactly1 correct card each; all4 downloaded PNG roles match saved bytes.

Testing caught iframe pixels in screenshots, a frame interaction problem, lazy CSSOM restoration
and test-driver races. Those were corrected without weakening pixel comparisons.229 checks/types/
builds pass. Fresh official Figma context has no picker frame; unchanged static editor still differs
by21,194 pixels. No1:1 claim. Collector/privacy/context acceptance, client themes, Slack and broader
beta/recovery/network/timing remain. [Evidence and receipts](staging/capture-modes-2026-12-09/README.md).

## Reporting now stays on the webpage — 2026-12-09

The toolbar opens an isolated extension frame over the source page. It captures the visible area,
asks for a database/project on an unmapped site and offers to remember that choice for the team.
Repeated opens focus the same editor; Escape saves edits and removes it. Reopening keeps the draft.
Umer approved scripting/notifications for staging; no always-on site script or broad host grant.

![Actual in-page editor after reopening saved edits.](staging/inpage-live-2026-12-09/editor.png)

The retained-login live flow passes destination/remember, duplicate action, Escape/reopen, cloned-
frame rejection, send/close and a subsequent mapped capture without the prompt.13 prior reports
stay unchanged,0 errors. Independent verification finds exactly1 correct card and both downloaded
PNG roles byte-exact to the saved capture. The test mapping is removed; drafts/login retained.

218 checks valid. No Worker/billing/production/key/version change. Exact live full-frame Figma diff
has944,754 differing pixels, including different page/image/report data and helper UI; no1:1 pass.
The earlier static demo comparison separately remains21,194. This is the visible screenshot slice;
region/full page, collector/context/privacy, real themes, timing and broader beta/Slack remain.
[Receipt, screenshots, strict diff and limits](staging/inpage-live-2026-12-09/README.md).

## Existing guests can enter the assignee picker — 2026-12-09

Notion omits guests from its user list. Chirp now explicitly loads people already assigned in the
selected database and resolves a known saved person when reopening. Direct sends check that person
before uploading, while Reported by remains automatic. No invitations, added permissions or broad
content scans. A guest must already appear in the database's Assignee field to be discovered.

The owned staging audit found no guest fixtures; Umer chose automated guest tests. Those pass for
pagination, partial people, guest reopen/assignment and bots/access failures. This is not live guest
or second-human acceptance.209 checks valid, types/builds pass.

![Actual saved editor after existing database-assignee discovery.](staging/guest-assignees-2026-12-09/editor.png)

The real retained-login flow passes Settings→shared mapping→native capture→database-assignee
loading→member selection→send. Independent reads find exactly1 correct card, project/Medium/assignee/
reporter/Chirp ID. Existing reports and personal default stay unchanged; restart/removal preserve
report pinning,0 errors. Browser/server stopped, private login/drafts kept. No Worker/paid/production/
permission/version change. Strict static Figma comparison still differs21,194 pixels; no1:1 claim.
[Receipt, screenshots, tests and limits](staging/guest-assignees-2026-12-09/README.md).

## Websites now choose a shared report destination — 2026-12-09

Settings stores site mappings for the workspace. Each new direct capture reads the current list,
checks its own Notion access and picks the matching database/project. Exact domains and longest
path prefixes avoid matching the wrong client. Saved reports keep their original destination.

Actual Settings save/second-view/restart and native toolbar capture pass. The mapped Destination B
wins over the personal Setup QA default. Removing the test mapping leaves the new draft pinned;
all8 old reports stay unchanged, with no sign-in prompt or new browser errors. Two-person sharing
is tested locally in D1; the live check uses two views of one real account.

![Actual Settings with the owned staging mapping.](staging/site-mappings-2026-12-09/mapped.png)

202 checks valid. Staging2b4873cb/additive0005, bindings unchanged.16 successful mapping controls
measured1–8ms CPU; no universal Free guarantee. First native GET403 and a capture-helper rejection
were resolved and preserved in the evidence. No paid/production/permission/version change. Guest
assignees, unmapped-site prompting and Slack remain; Figma has no Settings frame or parity pass.
[Result, screenshots and limits](staging/site-mappings-2026-12-09/README.md).

## Database repair passes with the approved staging capability — 2026-12-09

Umer approved Update content for Chirp staging only. After enabling it, actual Settings repair
returned200 and added all11 missing fields. Independent Notion reads confirm the full12-field
schema/options. The repaired database selection survives restart; all8 saved reports are unchanged,
0 new errors, and the existing login worked without another consent. Previous403 evidence is kept
below. This completes database create/select/repair, with mappings/guests still open.

![Actual Settings after successful repair.](design/settings-setup-2026-12-09/repaired.png)

194 checks remain valid; helper screenshot preservation syntax passes. No Worker/billing/production/
manifest permission or version change. No Settings Figma reference or parity acceptance.
[Capability, result and independent schema](design/settings-setup-2026-12-09/README.md).

## Settings creation works; repair needs a permission change — 2026-12-09

The real Settings UI created and selected a full12-field Bugs database. Connecting an existing
database also passed. The selected project survived a full browser restart, login was reused,
and all8 existing reports stayed unchanged. Independent Notion readback confirms the schema.

![Actual Settings after real database creation.](design/settings-setup-2026-12-09/created.png)

Repair correctly found11 missing fields in an owned test database, but Notion denied PATCH with403.
The database remains unchanged. Update content is the documented endpoint capability; staging-only
approval is pending, so automatic repair has no live pass.194 local checks remain valid. No Worker,
billing or production change; no Settings Figma reference exists. [Evidence and blocked repair screenshot](design/settings-setup-2026-12-09/README.md).

## Building teammate database setup — 2026-12-09

The Settings flow now discovers databases and parent pages, checks their schema, creates a full Bugs
database and adds missing columns safely. Unknown creation results pause for recovery; existing
columns/types/options are preserved. Preferred destinations are personal defaults for new captures,
with old reports unchanged; shared mappings remain next.194 local checks/types/builds pass.

Figma has only editor frames, so the functional Settings layout reuses existing styles and has no
1:1 acceptance claim. Live creation/repair/restart and actual screenshots are next. Repair may require
Notion Update content capability; no permission was changed. [Scope and local results](design/settings-setup-2026-12-09/README.md).

## The saved editor sends directly to Notion — 2026-12-09

The real editor discovered the owned test database/members, saved the chosen project, deadline,
assignee and priority, retained annotations/privacy/crop/files through close/reopen and sent one card.
The saved login worked without a prompt and a real backend refresh succeeded. Independent Notion
queries find one card in the chosen source and none in the old default. All six native downloads
match exactly: annotated image, protected original, extra PNG, text note,22MB PDF and context JSON.

![Actual direct editor before the successful report; owned synthetic fixture and real session.](staging/direct-editor-2026-12-09/editor.png)

44successful backend controls measured1–5ms CPU, including refresh5ms; media/card requests went
straight from Chrome to Notion. This sample fits the Free budget, without proving every cold auth,
region, traffic or quota case. The PDF verification read hit a90sec timeout; reassembling all11signed
ranges verified every byte. Uploading itself succeeded. An already-sent view needlessly reloaded
metadata; that was fixed. Final browser/extension restart and repeat returned the same card with
zero provider requests and zero errors. The global ledger is done and all file progress complete.

183 checks remain valid. Only the direct staging flag changed; research export stays off. Old frozen
reports retain their original relay. No paid upgrade, production activation, key/version change or
Figma pass. Saved login is kept privately; owned browsers/server/tail stopped. Next Settings/schema
repair/mappings/guests and in-page entry; broad recovery/networking/CI/beta and strict Figma remain.
[Evidence, screenshots and limits](staging/direct-editor-2026-12-09/README.md).

## Connecting direct delivery to the saved editor — 2026-12-09

The saved editor now has a direct path for new captures, including database/assignee discovery,
report fields, annotated/protected images, extra files and context. Old frozen reports keep their
original delivery mode. Provider access stays in background request memory; backend refresh and
global atomic create claims preserve identity and duplicate protection. Unknown creation results
hold for reconciliation instead of blindly creating again.183 local checks/types/builds/native tests
pass. No layout changed, so there is no new product screenshot or Figma result at this local step.
Actual deployed refresh, full editor receipt and remaining control-route CPU are next.
[Migration design and limits](staging/direct-editor-2026-12-09/README.md).

## A real direct browser-to-Notion report — 2026-12-09

Chrome sent an owned synthetic PNG and22MB PDF directly to Notion using the saved person’s login.
Independent downloads match both files exactly. We found one card with matching reporter/Chirp ID.
Reloading before send kept files; reloading after success and repeating made no provider request.
No new browser errors.15small backend authorization requests measured2–8ms CPU; the heavy file
processing ran in Chrome, so these are different operations from the old158/163ms upload relay.

![Actual Notion card created through the isolated direct browser proof.](staging/direct-notion-live-2026-12-09/notion-card.png)

The first attempt exposed an overly strict empty-POST guard and stopped before uploading. Corrected,
regression-tested and repeated successfully.171 checks remain valid. The research bridge is now
disabled, settings restored and the installed extension has its original grants/background. No upgrade.
This proves a possible Free-compatible media path, not production token security, refresh, full card
schema or universal10ms reliability. The current editor still uses the relay; product migration is next.
[Receipt, trace and limits](staging/direct-notion-live-2026-12-09/README.md).

## Testing direct browser sending — 2026-12-09

Umer approved an isolated proof. The new sender hashes locally, saves progress in separate browser
storage and sends files/cards straight to Notion. A default-off staging bridge handles the saved
identity and rate queue; it releases only that person’s access token to trusted background code.
The refresh/application secrets stay server-side.169 checks/types/builds pass, including exact large
parts and lost-create/unknown-part/429 recovery guards. No new product UI screenshot applies.

A full provider access token has broader access than a file-only permit. The editor is unchanged;
this is not production credential/revocation or full retry acceptance. Real upload/download and
remaining bridge CPU measurements are next. [Proof scope and limits](../spikes/direct-notion/README.md).

## Keeping Chirp free — 2026-12-09

The user’s dashboard screenshot resolves the plan check: Axel’s account is on Workers Free,
with10ms CPU/request. Umer chose to stay on Free. The158/163ms uploads and30ms send remain above
that budget. We paused further backend feature work to compare bounded relay/send processing with
Umer’s suggestion of sending directly from Chrome to Notion. Direct sending removes the Worker
upload budget but moves personal provider credentials/retry coordination into the extension; OAuth
client secrets still require a server or a different setup flow. No architecture switch is implemented.

![User-supplied dashboard confirms Workers Free; no billing change.](staging/cpu-plan-2026-12-09/workers-free.png)

[Revised plan, security/spec tradeoffs and acceptance](staging/cpu-plan-2026-12-09/README.md).
No new product UI or CPU measurement. No upgrade, deployment, new permission or feature waiver.

## A real report with an image, note and large PDF — 2026-12-09

The additive upload-ledger migration and Worker deployment are complete. Using the saved login,
we selected the owned test database, kept report fields and annotations, added 3 saved attachments,
closed/reopened and sent. Independent checks find 1 card in that source and 0 in the old default.
Both screenshot outputs, extra PNG, text note and 22,020,523-byte PDF download with exact saved
hashes/lengths. The downloaded context matches;3 PDF parts are confirmed complete with no active lease.

![Actual saved editor with real image, text and large PDF before the successful send.](staging/attachments-live-2026-12-09/editor.png)

No new console/request errors and no login prompt. One metadata request outlasted the diagnostic's
8-second wait, producing a false timeout; the destination saved correctly. Its wait is now 60 seconds.
Large part CPU 158/163/26 ms and send 30 ms exceed the recorded 10-ms budget. Successful upload does not
prove free-plan reliability, and no paid upgrade was made. [Real receipt, hashes and limits](staging/attachments-live-2026-12-09/README.md).
No client database was changed. Browser/server/tail stopped; private login and synthetic fixtures retained.

## Keeping extra files through a failed send — 2026-12-09

The existing attachment tiles now hold real saved files. Adding, pasting, dropping and removing files
updates the report with revision checks; reopening/restarting restores them. The Worker verifies
ownership and exact bytes and adds them after the main screenshot. Larger files use10MiB parts, with
saved progress and recovery after interrupted parts/completion. Backend storage holds metadata only.

![Actual native editor with saved image, pasted text and dropped PDF; synthetic session/provider.](design/attachments-review-2026-12-09/saved-attachments.png)

All161 checks/types/builds pass, including native restart/immutable retry and workerd >20MiB parts.
Dry-run passes; additive staging metadata-table migration and real image/text/large-PDF proof are next.
Notion/workspace file limits and local disk quota still apply. Strict Figma diff21,194 pixels remains
an explicit failure; the filled screenshot is functional evidence. [Scope and rollout](design/attachments-review-2026-12-09/README.md).

## A report sent to the chosen database and project — 2026-12-09

The deployed picker found a newly created staging-only Bugs fixture through the existing real
connection. No sign-in or new consent was needed. We changed database and chose Destination B,
kept the deadline/self-assignee through reopening and annotation saves, then sent one report.
Independent checks find1 card in the selected source and0 in the old default, with matching fields,
reporter/context and exact bytes for both screenshot downloads. No client databases were changed.

![Actual editor before sending to the selected staging database and Destination B.](staging/destination-live-2026-12-09/editor.png)

The actual all-tools/privacy/crop test has0 new errors. Send CPU29ms still exceeds the10-ms budget;
this one run does not establish a performance change. Browser/server/tail are stopped and the private
login/profile plus owned fixture are kept for repeat checks. [Actual receipt and evidence](staging/destination-live-2026-12-09/README.md).
Settings/database repair, shared mappings, guests, extra files, in-page capture and strict Figma remain.

## Removing repeated staging approval prompts — 2026-12-09

Umer asked to change the deployment rule. Routine staging updates for authorized work are now
pre-approved after checks and target/settings/rollback verification. Production/team deployments
still need approval. The database/project update is approved and will now be deployed and checked
with the saved login. This is a workflow change; no new product screenshot applies.

## Choosing where a report goes — 2026-12-09

The existing Change control now discovers accessible Notion databases and projects. The editor
explains incompatible schemas, saves selections without losing fields/images, and locks the selected
destination for retries. If optional columns disappear, saved choices remain until explicitly cleared.
The Worker rechecks access/schema/project and prevents one reserved Chirp ID creating another card
in a second database. No missing Notion options are silently created.

![Actual saved editor after selecting Client Bugs and Client B; synthetic native test session/provider.](design/destination-review-2026-12-09/saved-destination.png)

All145 checks/types/builds and company dry-run pass. Native tests cover selection/reopen, directory
outage, removed-column recovery and identical retry after extension restart. Fresh official Figma
strict diff remains21,196 pixels; no1:1 pass. This slice is not deployed or real-provider verified yet.
Next: approve the staging Worker update and verify a selected database/project report with the retained
login. Settings database creation/repair, shared mappings, guest assignment, extra attachments and
in-page capture remain. [Review and evidence](design/destination-review-2026-12-09/README.md).

## Real Deadline and Assignee report — 2026-12-09

The approved Worker update is live. We selected Umer as his own assignee and31 December as the
deadline, reopened the editor, added annotations/privacy/crop, and sent through the real retained
connection. Independent Notion checks found exactly1 report with correct fields, reporter and context;
both downloaded screenshot files match their saved bytes. No new console/request errors.

![Actual editor with real member options before the successful staging send.](staging/fields-live-2026-12-09/editor.png)

The first run exposed an old background script retained by the test profile. It failed loading fields
safely and sent nothing. The helper now explicitly reloads the installed extension with a replacement
worker listener ready first. Login survives that reload and another browser restart; fresh-profile
control stays isolated. No sign-in requested. Send CPU19ms still exceeds the recorded10-ms budget;
this is one run, not a demonstrated optimization. [Real receipt, images and limits](staging/fields-live-2026-12-09/README.md).
Guest assignment/general destinations/files/in-page capture and strict Figma parity remain open.

## Saving a deadline and assigning a report — 2026-12-09

The actual saved editor now retains the date/person choices through reopening, annotation saves and
retry, and the Worker prepares the corresponding Notion properties and context. Reported by still
comes from the signed-in session. Failed option loading preserves work; unavailable people must be
changed or cleared. Workspace member options are paginated and checked before card creation.

![Actual native editor with saved Deadline and Assignee. The session/provider are synthetic test fixtures.](design/fields-review-2026-12-09/saved-fields.png)

All135 local checks, type checks/builds and company deployment dry-run pass. The fresh official
Figma comparison remains21,196 different pixels: no1:1 pass. No deployment, actual Notion field
receipt or new CPU result yet. Notion's directory excludes guests, so this slice supports members;
general destinations, guest assignment, attachments and in-page capture remain. Next: approve the
staging Worker update, then verify one real report using the retained login. [Review and evidence](design/fields-review-2026-12-09/README.md).

## Real receipts and a test login that survives restarts — 2026-12-09

The real Chirp connection now survives closing/reopening the dedicated test browser. The Worker
accepts it and the helper skips OAuth. It also worked after another restart between real sends.
Fresh-mode control still starts without credentials and deletes only its temporary profile.

![Actual headed editor before the D1 verification send, using the retained real connection.](staging/d1-live-2026-12-09/first-editor.png)

Two reports are independently verified, each with1 row, matching reporter/context and exact bytes
for annotated/protected-original downloads. A headed Move interruption was blocked before any
upload/create; that unfinished draft stayed local. The headless repeat passed all tools/crop/privacy
with no new console/request errors, avoiding desktop pointer interference.

CPU is still above the recorded budget:34ms headed/24ms headless. The runs have different actual
capture sizes, so they cannot establish a causal performance improvement. No paid upgrade or budget
waiver. [Actual receipts, images, profile controls and limitations](staging/d1-live-2026-12-09/README.md).
The private saved profile stays local/out of Git; all active browser/server/tail processes stopped.

## Deploying the database change and keeping the test login — 2026-12-09

The approved change is deployed as7fba9d17, with unchanged settings/readback and73e90a8f retained
as rollback reference. Native health returns200; real send CPU measurement is in flight.
The23ms startup metric is separate from request CPU. [Deployment evidence](staging/d1-deployment-evidence.json).

Repeated Google/Notion sign-ins came from the diagnostic deleting a new Chrome profile after each
run. Umer asked to stop that repetition. Routine checks now keep a dedicated private local profile,
separate from personal Chrome and excluded from Git. Close/relaunch proves extension storage survives;
the real Chirp connection also survived close/relaunch, passed authenticated capability200, and skipped OAuth on reconnect. Fresh-profile OAuth
checks remain explicit. No new product screenshot applies to this harness/infrastructure step.

## Profiling and explaining the missed first gesture — 2026-12-09

Local sampling showed substantial database-client work compared with token cryptography. The
Worker now reserves a fresh send without rereading its new ledger row and reads both media records
together. Fresh two-image sends use19 D1 statements instead of21, with all authorization, ownership,
expiry and retry checks retained. These are local measurements; a new live CPU result is still pending.

A repeated headed test reproduced the missed Rectangle. The pointer trace shows capture was lost
mid-drag, so the editor correctly cancelled the unfinished mark. The driver now confirms focus before
drawing and refuses sends after a failed annotation proof. Three headed repeats pass; a controlled
capture-loss regression preserves saved bytes/history and then draws normally. The native event
that triggered capture loss is still unconfirmed.

![Actual native cancellation-recovery/annotation regression; synthetic session/provider, not a new live report.](staging/send-profile-2026-12-09/native-editor.png)

All121 checks/types/builds and the staging dry-run pass. No editor UI change or Worker deployment.
[Profiles, original failure trace and concrete next staging action](staging/send-profile-2026-12-09/README.md).

## Real CPU result: still above budget — 2026-12-09

Two actual reports reached Notion through the optimized staging Worker. Independent queries find
one row per Chirp ID, with correct reporter/priority/context and exact downloaded bytes for both
files. The repeat includes all tools, privacy pixelation and crop; its109,727-byte annotated image
and91,380-byte protected original match the local exports. The first Rectangle automation failed,
so that report sent an unchanged pair. Its failure is retained; the cause remains unresolved.

![Actual repeat native editor before the CPU verification send.](staging/cpu-live-2026-12-09/editor-ready.png)

Send CPU was34ms first and23ms repeat, still above the10-ms budget. Fewer decryptions are verified
locally, but a live CPU improvement is not established. These are different runs, not a controlled
benchmark or guaranteed cold/warm pair. No paid upgrade. Owned browser/profile/server/tail cleaned;
6 auth/provider errors did not increase during capture/send. [Receipts, actual downloads and measured limits](staging/cpu-live-2026-12-09/README.md).

## CPU optimization deployed to staging — 2026-12-09

After approval, source3c113d7 was deployed as73e90a8f. Readback confirms the existing settings,
D1 bindings, secret names, compatibility and usage model are unchanged. The prior version is the
rollback reference. Native extension health returns200; the owned live test is waiting for fresh
Notion sign-in. No new send CPU result is available yet;22ms startup is a separate metric.
[Deployment evidence](staging/cpu-deployment-evidence.json). No frontend change/new screenshot.

## Reducing repeated work in the send path — 2026-12-09

The last real send used21ms CPU, above the recorded10-ms budget. Local workerd instrumentation
found the same Notion token was decrypted6 times per fresh send. A request-scoped client now
reuses it while the encrypted pair/key stay identical; each provider attempt still checks live
session authorization after its queue wait. Logout, reconnect and token rotation remain effective.

All118 checks/types/builds pass. Fresh single/two-image sends use1 decryption while retaining6
provider calls, and each new image upload uses1 instead of2. These are operation counts, not CPU
timing. The optimization is prepared locally; deployment and real CPU measurements remain pending.
[Evidence and staging review](staging/CPU-OPTIMIZATION.md). No frontend change or new visual milestone;
the actual editor screenshot below and independently verified two-image receipt remain applicable.

## Fresh Figma fidelity audit — 2026-12-09

Official Figma MCP supplied current context, geometry, variables and the1440×1024 source export.
The frame and toolbar positions already agree. Experiments showed that changing the fonts,
resampling assets or tuning shadow values could reduce one error metric while making another worse.
Only grayscale font smoothing was retained in the reusable editor.

![Actual native extension after the font-rendering improvement; approved spec fields retained.](design/fidelity-review-2026-12-09/final/actual.png)

All107 checks/types/builds pass. The full-frame strict comparison still differs in21,196 pixels
(1.437446%), down from21,339. Both approved spec changes and unrelated rendering differences remain;
this is a small improvement, not1:1 acceptance. [Actual source/diff/report and remaining work](design/fidelity-review-2026-12-09/README.md).
The deployed Worker is unchanged. CPU and broader product gates remain open.

## Turning a screenshot into a useful bug report

Chirp is BlueNest’s Chrome extension for reporting website bugs to Notion. The goal is to let a tester capture a problem, annotate it and create a useful bug card without repeatedly copying page details. The target is a report in under 30 seconds; that timing is a product goal, not a measured result yet.

Umer builds the extension and backend. Axel supplied the v2 requirements and Figma designs. QA teammates are the intended users. This case study follows the work as it happens and preserves setbacks alongside successful checks.

## Starting point: an existing tool

The existing v1.6.0 extension supports region, visible-area and full-page screenshots; text, arrows, rectangles, move, crop, pixelation and undo; and sending to Notion. It remains the team’s available build while v2 develops.

On 2026-12-08, a real annotated screenshot reached Notion through the existing per-person OAuth connection after reloading the extension. One send failed with “Failed to fetch.” The draft survived, and retry produced one card. The previously configured database was inaccessible, so verification used a dedicated test database and restored the original setting afterward.

[Verified v1 test card](https://app.notion.com/p/42fd8c3ba7158122952bc0dc0fd56331)

## Defining v2 before building it

The signed-off specification fixes the report schema, identity rules, privacy requirements and phased delivery. The workflow was simplified to one loop: choose a small result, build it, test it, review it and record the evidence.

V2 adds an in-page editor, richer diagnostic context, dependable drafts and retries, and later video and agent support. The team kept the existing extension identity and working v1 available rather than disrupting installations during the rebuild.

## Recovering the design reference

Figma access repeatedly stalled at sign-in or Loading. Three actual frame previews were recovered on 2026-12-08, giving a usable visual direction: one large media area, an annotation toolbar and a shared report composer.

These images are Axel’s design references. They do not show the implemented v2 interface. Editable layers, exact measurements and interactions remain unverified. Historical Owner/For labels in the designs are superseded by automatic Reported by and editable Assignee in the signed-off specification.

![Design reference — screenshot editor and annotation toolbar. Recovered from Figma node 2:17532 on 2026-12-08; Phase 1 implementation is pending.](design/figma-screenshot.png)

![Design reference — video filmstrip and empty attachment drop zone. Recovered from node 2:17667; product video remains Phase 3.](design/figma-video-dropzone.png)

![Design reference — the same composer with attachments. Recovered from node 2:18903; shared states informed the implementation plan.](design/figma-video-attachments.png)

## Testing the risky assumptions

Capture research included privacy masking, lifecycle behavior, measurement controls and real storefront attempts. The redesigned measurement checks passed: 9 automated tests, 6 browser controls, 168 matrix blocks containing 16,800 calls, and 96 report/persistence probes.

The client pilot remained inconclusive. Of 16 attempts across Pastael and Allbirds, 10 completed. Timeouts, occlusion failures, variable baselines and incomplete store pairings prevented a valid overall pass. Capture collector integration remains held. Technical research has produced useful evidence; it has not resolved every acceptance gate.

Separate video research proved a real 200,645,289-byte recording could survive navigation and an extension-worker stop, gain seekable metadata in the browser, and reach Notion in 20 parts. The downloaded bytes matched the original hash, and hosted playback and seeking passed. That proof used a diagnostic disk export and Node upload driver. The product browser uploader, microphone, trimming and broader acceptance remain to build.

## Building a dependable foundation

V2 now has a WXT, Preact and TypeScript workspace, shared report validation, a Cloudflare Worker and D1-backed OAuth/session handling. The narrow screenshot path retains PNG bytes and report fields locally, binds retries to the same report ID, and keeps provider credentials on the Worker.

The latest full local check passed 75 tests, plus type checks and builds. This includes actual Chromium capture, pixel/dimension checks, native storage, draft retention after an upload failure, extension reload and retry with identical image bytes and report ID. Native testing exposed a capture-height mismatch and a toolbar-routing issue; both were corrected and checked.

The browser capture is real. Its staging responses and session are synthetic. This does not prove live v2 OAuth or a deployed screenshot-to-Notion send. Unknown card-creation outcomes are handled conservatively to avoid duplicate creation; complete automatic recovery remains open.

## Current step: preparing live staging

A separate Notion staging parent, full 12-property Bugs schema and workspace-limited OAuth connection are prepared. A new staging D1 database exists, and both migrations passed remotely. The concrete private configuration bundles successfully in a local deployment dry-run.

Cloudflare R2 is intended to hold screenshots temporarily while they are uploaded to Notion. Activation requires a payment card and billing address, even with the free allowance. Umer approved activation, but payment setup was not completed. On 2026-12-09, access to Axel’s company account was confirmed in the dashboard; R2 is already enabled there. No new subscription is needed for that account. The earlier resources remain in Umer’s separate account; nothing has been migrated. The narrow screenshot relay now forwards directly to Notion and passes local checks without R2.

No staging bucket or one-day cleanup rule is required by the current screenshot design. The v2 staging Worker has now been deployed, but no live v2 card has been verified. The existing production Worker and team build remain available.

[Staging setup and test database](https://app.notion.com/p/430d8c3ba715818f8aaac45e0e74145d)

## What happens next

1. Build the Phase1 shared Figma shell/composer and review its appearance before deeper interactions.
2. Optimize and measure Worker CPU before promising the free plan; investigate the normal IPv6 path.
3. Complete screenshot tools/send states, CI, broader recovery/performance and client-theme checks
   before dependable beta. Preserve the current v1 team build throughout.

## Evidence and screenshot policy

Update this page after every completed project step or meaningful blocker/change. Add the date, problem, change, evidence, result and next step. Refresh the current summary while retaining earlier results and limitations.

Include a relevant real screenshot for visual milestones and observed failures, with a caption explaining its date, source and what it proves. A screenshot supports observable UI state; test logs and independent checks establish behavior. For code-only or documentation steps, link evidence and state when no new visual exists. Never invent historical screenshots or present designs as shipped UI.

The initial visual archive contains the three recovered design references above. Historical native-capture, Notion-receipt and video-playback screenshots are not currently archived here; their linked engineering records carry the evidence. Capture safe screenshots at future visual milestones. Exclude credentials, payment details, personal information and unrelated client data.

Repository counterpart: docs/CASE-STUDY.md. This is maintained during project work, with no background schedule. Detailed engineering evidence stays in the source documents; the case study explains what changed and why.

[Build checklist and detailed evidence](https://app.notion.com/p/42fd8c3ba7158181966ce376040b0316)

## Engineering sources

- [Existing v1 and product context](CONTEXT.md)
- [Frozen specification](SPEC.md) and [build order](BUILD.md)
- [Figma recovery and implementation handoff](design/README.md)
- [Capture measurement results and limitations](../spikes/capture/REDESIGN-RESULTS.md)
- [Large recording/upload evidence and limits](../spikes/video-upload/LIVE-RESULTS.md)
- [Native screenshot verification](SCREENSHOT-PROOF.md)
- [OAuth/session evidence](AUTH-RESULTS.md)
- [Staging inventory and readiness](STAGING-SETUP.md)

## Update checklist for each project step

- Refresh the current state and next steps above; preserve historical findings.
- Add a dated entry below: problem → change → verification → result/limits → next step.
- Add safe, genuine screenshots for visual changes. Store new evidence in `docs/case-study/assets/`
  with a date and descriptive filename. Reuse existing design files instead of duplicating them.
- Caption each image with source/date and whether it shows design, implementation or a failure.
- For nonvisual steps, record “No new screenshot — [reason]” and link the relevant evidence.
- Mirror the affected prose and images to the existing Notion edition in the same work session.
- Check relative links and image files. Inspect images before including them; exclude secrets,
  payment details and unrelated client/personal data. Never replace missing evidence with mockups.

## Step journal

### 2026-12-08 — Case study established

Created the ongoing narrative from the project records and added three actual Figma reference
screenshots with captions and provenance. Added this maintenance step to WORKFLOW/PREFERENCES,
and published the corresponding page under the Notion project hub. No new implementation screenshot:
this step changes documentation; native proof and live-send screenshot gaps remain explicit above.
Documentation/image links checked; runtime tests not run for this documentation-only update.
Next: await Axel’s Cloudflare account direction, then resume staging setup.


### 2026-12-09 — Company Cloudflare access verified; storage choice under review

Umer supplied the invitation landing URL. It still pointed at Umer’s original account, but the
account switcher listed Axel’s company account (`5ece423fd08e9afa3c6641223740cd57`). Selected it
and verified the R2 overview: R2 is already enabled with existing buckets. No billing activation,
new bucket, migration or deployment was performed. Existing unrelated buckets were untouched.

The separate Worker supports protected OAuth and coordinated sends; Notion remains the final report
and media store. R2 is an implementation choice, not a fundamental requirement. Next review direct
relay from the extension through the Worker to Notion before provisioning more infrastructure.
Previously prepared D1/OAuth callback/host configuration still targets the old account and needs
review before any company-account deployment. No new screenshot archived: the dashboard includes
unrelated project inventory. Read-only portal inspection verifies account/R2 access only; runtime
behavior and direct upload remain unverified.

### 2026-12-09 — Free-plan suitability checked in the company account

The company account’s Workers plans page marks Free ($0) as Current plan: 100,000 requests/day
and 10 ms CPU/request. R2 overview shows146.58 MB stored and $0 current-period billable usage.
Published Standard R2 allowance is10 GB-month/month,1 million Class A operations and10 million
Class B operations. D1 Free includes5 GB storage,5 million rows read/day and100,000 written/day.
Sources: [Workers](https://developers.cloudflare.com/workers/platform/pricing/),
[D1](https://developers.cloudflare.com/d1/platform/pricing/),
[R2](https://developers.cloudflare.com/r2/pricing/).

For illustration only,100 screenshots/day at5 MB each with one-day retention would hold roughly
0.5 GB of Chirp media; this is not measured team demand or a strict lifecycle deletion guarantee.
Expected screenshot usage appears to fit without additional charges, but live Worker CPU and
actual aggregate account usage must be checked. Other projects share the allowances, R2 overages
are billable, and future video use needs a separate estimate. No plan or billing change performed.
No new screenshot archived: the snapshot tool reported the inspected plan tab no longer existed.
Next: direct-relay review and a live free-plan runtime check before guaranteeing cost suitability.

### 2026-12-09 — Removed the extra screenshot storage dependency

Umer questioned whether additional media storage was necessary. The Worker now forwards the bounded
PNG straight to Notion, retaining only an immutable upload reference/hash/expiry in D1. Chrome keeps
its draft. R2 was an implementation choice; the existing screenshot helper could handle the relay.
The small backend remains for protected OAuth and coordinated sends. No R2 billing or bucket setup
is needed for this proof, and no autonomous upload after Chrome closes is claimed.

All82 tests plus type checks/builds pass:10 root,20 extension,50 no-R2 workerd/D1 and2 native Chromium.
Failed/expired uploads retry from the original bytes; uncertain card creation still avoids blind
re-creation. Concurrent/interrupted forwards can leave unused files in Notion until provider expiry.
Native capture/reload/retry passes, while Notion/session responses remain synthetic. Live card and
free-plan CPU checks stay open. [Engineering result](DIRECT-UPLOAD.md).

No new UI screenshot: this step changes backend transport, with the same developer proof screen.
Existing Figma screenshots remain references for Phase1, after live P0-D. No deployment, remote
migration, new permission, commit or push. Next: concrete company staging and host/callback review.

### 2026-12-09 — Company staging prepared for concrete approval

Verified the company Workers suffix axel-ece.workers.dev and created a new isolated company D1.
Applied all3 migrations and the migration ledger through the dashboard; readback confirms schema
and upload-reference column. Added the company callback to the separate Notion staging connection.
No old database or unrelated bucket was changed. Prepared the proposed Worker configuration and an
unapplied exact extension-host patch; company dry-run passes824.05 KiB/131.83 KiB gzip.

[Concrete review](staging/COMPANY-DEPLOYMENT-REVIEW.md) is the next approval gate: publish only the
new staging Worker and replace the test build’s old host grant with the company host. No Worker
secret upload, deployment, new permission, commit or push occurred. Deployment authentication must
also be obtained for the company account. Live screenshot receipt and free-plan CPU remain open.
No screenshot archived: the browser reported that screenshot frames were not available. Rendered
schema table readback verifies setup; the failed screenshot attempt is retained as a limitation.

### 2026-12-09 — Approved company host activated

Umer approved the concrete deployment and test-host replacement, and requested git commits after
every completed step. Preparation is committed50c5487. Updated the test extension to the company
host and reran all82 checks/types/builds; the first run exposed a stale manifest-policy expectation,
corrected before the passing rerun (native checks3.9s, no observed console/page errors). Cloudflare
authentication was restricted to Axel’s account with no billing scope. Next: authorized deployment
and actual send verification. No new screenshot for this configuration-only step.

### 2026-12-09 — Company staging deployed

Published the approved isolated Worker and its two secrets at
https://chirp-v2-staging.axel-ece.workers.dev, with the narrow proof gate enabled. There is no R2
binding or paid-plan activation. Health and sign-in-start endpoints return200 over HTTP/1.1.
Initial deployment scope was insufficient; the specific company-only Worker script scope resolved it.

The real native-extension test has started without a seeded session or mocked upstream. Browser
transport errors occurred despite successful HTTP/1.1 endpoint checks; diagnosing transport before
claiming live sign-in/card success. Last local check remains82. No new screenshot: browser transport
has not reached a useful proof state yet. Deployment is a separate committed checkpoint; live test
and free-plan CPU acceptance remain open.

### 2026-12-09 — Real browser attempt exposed a transport blocker

The live endpoint answers health and sign-in-start over HTTP/1.1. The actual isolated Chrome
extension, with no seeded session or mocked provider, instead gets ERR_CONNECTION_RESET before
Notion consent opens. Headed and headless attempts and transport-flag changes did not resolve it.
No live report or draft was created; free-plan CPU suitability is still unverified.

![Actual developer proof UI after live sign-in failed, 2026-12-09. This is the temporary Phase0 screen, not the Figma redesign or a successful card receipt.](case-study/assets/2026-12-09-native-signin-transport-error.png)

Archived a safe real screenshot and the [detailed observed result](staging/LIVE-RESULT.md), including
successful terminal checks and failed browser checks. Cleaned up all owned native profiles/servers.
Next: diagnose direct Chromium transport, then complete real consent/capture/send. No billing
upgrade or simulated success was substituted. Each completed checkpoint is committed as requested.

### 2026-12-09 — Located the failing browser connection path

Chrome’s private connection log shows the reset during TLS to the IPv6 edge, before any Worker
request. Curl works on both address families. A disposable-browser-only IPv4 override makes health
return200 and allows the real extension to open Notion sign-in. No system networking, DNS or
production logic was changed. The override enables diagnosis; native IPv6 compatibility remains
unresolved. Next complete real consent and send, with that transport condition disclosed. No new
visual milestone screenshot yet; private network logs are not published.

### 2026-12-09 — Live consent exposed a runtime compatibility gap

After the IPv4 diagnostic unblocked Chrome, Notion consent reached the deployed Worker and exposed
an actual runtime bug: redirect:error was unsupported under the pinned compatibility settings.
Mocked provider responses had hidden it. Added a native Worker Request regression and enabled the
required fetch_redirect_error flag instead of weakening redirect safety. All83 tests/types/builds
pass, including51 real workerd checks and2 native browser checks (2.7s). Committed the fix before
staging redeployment. No new UI screenshot for this runtime configuration change.

### 2026-12-09 — Native sign-in restored; page consent pending

The runtime fix is deployed (0d04837d-c140-42da-aeca-f3c8673321c1). A real callback now issues its
verifier-bound handoff. The test now uses the actual native extension auth window throughout;
Umer signed in there. Next select only the staging parent, then capture/send and independently
verify the receipt. No session is seeded and no provider is mocked. Trace samples show3 ms CPU
for start and8 ms for a successful callback, below10 ms for those requests only. Screenshot/video
CPU acceptance is still open. [Detailed follow-up](staging/TRANSPORT-FOLLOWUP.md).

### 2026-12-09 — First real v2 screenshot card independently verified

Umer completed sign-in/page consent in the actual extension window. The extension captured the
owned fixture, retained its draft and sent through the company Worker directly to Notion—without
R2 or a seeded session/mock provider. [Real card](https://app.notion.com/p/430d8c3ba715813d9d86dba2887fb316).
Independent read/query verifies reporter, ID, database, project/status/priority and URL. The60139-byte
Notion PNG’s SHA256 exactly matches the original capture. Repeated Send kept one matching card.

![Actual native developer screen confirming the live send, 2026-12-09; final Figma UI remains Phase1.](case-study/assets/2026-12-09-native-sent.png)

![Exact screenshot downloaded from Notion and matched byte-for-byte to the captured draft.](case-study/assets/2026-12-09-notion-verified-screenshot.png)

A second fresh send succeeded for CPU sampling. First upload/send used12/22 ms CPU; warm9/16 ms,
so the documented10-ms free budget is not accepted despite200 responses. No paid upgrade. The
successful browser run used an isolated IPv4 resolver override; normal IPv6 remains unresolved.
No new capture/send console errors after provider login. Profiles/servers/tail cleaned up.
[Full evidence and limits](staging/LIVE-SUCCESS.md). Next Figma shell/composer visual slice, while
tracking CPU/IPv6/CI/recovery before dependable beta. All completed steps committed; no push.

### 2026-12-09 — Frontend accuracy gate set before implementation

Umer requires a1:1 Figma match verified with pixel diffs. Confirmed that the session has no Figma MCP
tools or configured local server; the directory lists the plugin as not installed. Opened its
install/connect prompt, which is confirmed but not complete. The browser editor now loads, but no
MCP connection, frontend implementation or pixel-match pass is claimed. Recorded the exact full-frame
comparison workflow and historical reference hashes in [PIXEL-PARITY](design/PIXEL-PARITY.md).
Next obtain actual design context/fonts/assets/export through MCP, then build and measure the UI.
No new screenshot: this step establishes the access/verification gate; existing Figma references remain.

### 2026-12-09 — Official Figma MCP configured and signed in

Registered Figma’s official remote MCP in Codex and completed OAuth. CLI readback verifies it is
enabled and authenticated. The current running turn has not exposed its tools yet, so project-level
design access remains unverified. This replaces the earlier incomplete plugin-connect attempt;
credentials remain outside the repository. Next load those tools and pull the actual design context,
assets and reference export before1:1 pixel comparisons. No frontend or pixel-match result is claimed.


### 2026-12-09 — Strict pixel comparison prepared; MCP runtime still blocked

The official Figma MCP remains enabled and OAuth-authenticated in the CLI, but this running session
rejects it as an unknown server and exposes no Figma tools. No design-file access or UI completion
is claimed. The remaining access step is loading the configured connection into the host runtime.

Prepared the strict PNG comparator and five controls: exact decoded equality despite different
encoding, a one-level single-pixel change, alpha, dimensions and invalid input. It reports exact
mismatch counts/channel errors and emits source copies, hashes, diff, overlay and side-by-side
artifacts. It never resizes, masks or applies a tolerance. Reference-versus-itself is only a tool
control, not a Figma parity result. No new frontend screenshot exists for this tooling step.

Next retrieve the current Figma node/fonts/assets through MCP, pin its export and implement the
first shell/composer against real pixel differences. See [comparison instructions](design/PIXEL-PARITY.md).


### 2026-12-09 — Actual Figma MCP access verified

The runtime now exposes Figma tools. A file session, layer metadata, detailed design context and
native-size screenshot request all succeed for the actual screenshot-editor node. This resolves the
access blocker. The frame is1440×1024; the1153×679 editor combines869px media and284px composer,
using Inter Tight. The older previews were scaled down and are retained as history.

![Actual Figma source export at1440×1024, retrieved through MCP on2026-12-09. Design reference only; frontend implementation remains pending.](design/figma-editor-mcp-2026-12-09.png)

Next implement the shell/composer from actual assets/styles and compare full-frame pixels. The
source still shows Owner/For, empty Priority and Copy for agent; frozen product identity/defaults/
phasing remain explicit conflicts to resolve before acceptance. No frontend completion or1:1 pass.


### 2026-12-09 — First real editor shell and report composer

Built reusable Preact UI from the actual Figma layer/styles/assets, inside a shadow root. The new
isolated editor preview has editable report fields, schema-based database/project changes, read-only
reporter, default Medium priority, attachment chooser/drop/paste/remove, optional Slack toggle,
keyboard focus/Escape/submit and same-tab draft retention across close/reopen. A rejected submission
preserves the report and offers Retry. It intentionally has no live sender; annotation controls
remain disabled until their controller is connected. The normal toolbar still opens the proof.

![Actual native extension editor render at1440×1024/DPR1,2026-12-09. First UI review slice, not a completed capture-to-send product.](design/editor-review-2026-12-09/actual.png)

The full-frame pixel comparison finds21,341 differing pixels out of1,474,560 (1.447279%): **strict
parity does not pass**. Umer chose to retain the approved Reported by/Assignee/default priority and
Phase2 Copy behavior and record the resulting differences. Other raster/spacing differences remain
open. No masks, tolerance or silent rescaling. A Figma export of only the static media-image layer
fixes its image sampling; the UI itself is live code, not a screenshot implementation.

![Exact full-frame diff. Magenta marks changed pixels; black marks unchanged pixels. This is a failing comparison, including approved content differences.](design/editor-review-2026-12-09/diff.png)

All89 checks plus types/builds pass, including real native extension UI/worker/reload and prior
capture/storage/send proof tests. The new UI test verifies actual styles/bounds survive hostile host
CSS and audits loaded image files. Earlier test failures exposed label naming, a shortcut badge in
the button name and Chrome closing the old tab during reload; corrected before recording the pass.
A19-pixel same-page repaint variation is recorded; no threshold was added to the source comparison.
Font licensing is bundled. No new permission/deployment/version/push change.

[Full UI review, source/actual hashes, reports and limits](design/editor-review-2026-12-09/README.md).
Next connect real captured media, durable drafts, identity/schema and send state, then annotations
and real in-page client-theme checks. The current component is a reviewable slice, not full beta.


### 2026-12-09 — Actual saved capture, durable edits and sending connected

The captured screenshot can now open the new editor with its original tab/report ID and saved
identity. The source image comes from IndexedDB. Title, description and priority persist before
close; a stale second editor cannot overwrite a newer draft. After the first send starts, the
request is frozen so an interrupted attempt, reload or Retry keeps the same report ID and payload.
The parent preserves sending state through close/reopen, preventing a second submission.

![Actual native Chrome editor using its captured fixture and durably saved fields. Session/staging HTTP are synthetic in this integration test.](case-study/assets/2026-12-09-saved-editor-draft.png)

![Native retry screen after a synthetic uncertain-create503, preserving locked fields and media. No new live Notion receipt is claimed.](case-study/assets/2026-12-09-saved-editor-retry.png)

All 97 checks plus types/builds pass. Native Chrome verifies actual capture/IndexedDB/UI/worker reload,
concurrent-window conflicts, in-flight close/reopen, double-submit protection and identical serialized
request bodies on Retry. Final image hash equals the original capture. Zero observed console/page
errors. A native failure revealed that extension tabs also set sender.tab; the bridge now validates
its exact extension origin/URL/top frame. Captured credentials never enter the bridge's view reply.

This remains the owned-page, screenshot-only staging path. Unsupported fields/extra files are hidden
rather than silently dropped. No Worker deployment or permission/version change. HTTP/session and
receipt are synthetic here; the earlier actual live proof remains separately documented. No new
pixel-parity or full beta acceptance. [Scope, metrics, screenshots and remaining work](EDITOR-INTEGRATION.md).

Next annotations, general schema/fields/files and reviewed in-page/client capture, plus a real live
receipt using the integrated editor. Umer reaffirmed **Copy for agent**: keep its Phase2 delivery of
an AI-ready report/link/diagnostics prompt; it is not implemented by this step.

## Sending a real report through the new editor — 2026-12-09

Umer completed native Notion consent. The new editor loaded an actual saved capture, retained edited
title/description/High priority after close/reopen, and created a real staging card. Independent Notion
query found exactly one matching report with the correct reporter, fields and attachments. Downloaded
PNG bytes matched the local capture exactly: 60,139 bytes, 2200×1560. Context JSON matched the saved report.

![Real edited draft restored after closing and reopening.](case-study/assets/2026-12-09-live-editor-draft.png)

![Actual sent screen after the live Notion response.](case-study/assets/2026-12-09-live-editor-sent.png)

[Verified card](https://app.notion.com/p/431d8c3ba715817cb6bedce89b6081a8) · [Detailed evidence and limitations](staging/LIVE-EDITOR-RESULT.md)

This used the owned fixture and real native OAuth/provider responses. Default native network failed;
the successful browser used an isolated staging-host IPv4 mapping. 11 provider/auth errors occurred
before capture, with none added by capture/editor/send. Wall timings do not establish CPU acceptance.
No live uncertain-create recovery, storefront/DPI or new pixel-parity pass is claimed. Browser/profile/
fixture cleanup completed. Next: annotation tools, broader schema/fields/files and reviewed in-page
capture, while resolving the existing visual/infrastructure/acceptance gates. Copy for agent stays Phase2.

## Making annotations durable — 2026-12-09

The editor now supports every planned drawing tool plus Crop and Undo/Redo. Shapes use image pixels,
so display scaling does not shift their positions. Crop and moves share the same history; source
bytes stay intact locally. Each completed edit saves a flattened PNG with the report revision. Failed
send and extension reload retain the same bytes, fields and report ID for retry.

![Actual native editor with pixelation and two crops; synthetic session/provider responses.](case-study/assets/2026-12-09-annotations-editor.png)

Testing exposed differences when text was redrawn on a detached canvas and stalls in deferred image
encoding. Export now snapshots the displayed pixels directly. Full101 checks/types/builds pass;
final native upload pixels exactly match the canvas. The comparison helper was bounded to keep
large pixel arrays within the browser. A fixture-port collision was resolved by running checks after
cleaning up the owned live browser/server.

![Real native shapes/text report restored before sending to Notion.](case-study/assets/2026-12-09-annotations-live-editor.png)

Umer completed a new native sign-in. The real shapes/text report reached Notion: one matching card,
correct fields/reporter/context and213,300-byte2200×1560 PNG matching the saved bytes exactly. Live
annotation automation stopped after text; pixelation and nested crop are separately verified by the
native synthetic test.6 provider/auth errors occurred, with no new capture/editor/send errors.

[Verified annotated report](https://app.notion.com/p/431d8c3ba71581478611ca0add01d767) · [Implementation/evidence/limits](ANNOTATIONS.md)

Fresh official Figma source is unchanged. The latest strict diff still fails21,339 pixels (1.447144%);
there is no1:1 pass or comparison for dynamic states without source frames. The proof still sends one
flattened PNG, so separate original attachment S-3.3 remains open. General schema/fields/files and
in-page/client capture follow. IPv4/CPU, CI, full recovery and release gates remain; no deployment,
new permission or version change. Copy for agent remains Phase2.

## Keeping GitHub current after every step — 2026-12-09

Umer clarified that updating Git means both committing and pushing each completed project step.
The standing workflow now publishes code, evidence and docs to the current feature branch without
another push request. Main and shared-history protections remain. The26 local commits accumulated
since the previous push are being published with this checkpoint. No product behavior changed;
no new screenshot is needed for this workflow-only update.

## Separate annotated and original images — 2026-12-09

The next output contract is ready locally: the card shows the annotated/cropped image and attaches
the full capture as screenshot.png without drawing marks. Pixelation remains applied to both images,
so the attachment does not expose hidden source details. Without pixelation its captured bytes stay
exactly unchanged. The editor explains that the original attachment includes the full capture.

![Native editor preparing both images. Automated session/provider responses are synthetic.](case-study/assets/2026-12-09-dual-output-editor.png)

![Prepared original attachment: full capture, privacy pixelation and no drawing marks.](case-study/assets/2026-12-09-dual-output-original-protected.png)

107 checks/types/builds pass. The native test verifies that pixelation is the only change in the
original, while the annotated crop is a different size. Both files and role IDs survive an original-
upload failure, uncertain-create response and extension reload/retry. Worker tests verify distinct
Notion image/file IDs, ownership/expiry refusal and one provider creation after ambiguous success.
Legacy editable drafts upgrade; frozen old reports retain their retry path.

[Evidence and privacy handling](DUAL-OUTPUT.md) · [Concrete deployment review](staging/DUAL-OUTPUT-DEPLOYMENT.md)

The staging dry-run succeeds; nothing is deployed yet. The new client requires explicit two-image
capability before forwarding. Real two-file receipt/hash verification follows deployment approval
under AGENTS.md. Earlier real cards demonstrate the prior one-PNG path. Figma's exact source-size
diff remains21,339 pixels; no parity pass. IPv6/Free CPU, client/DPI/performance, CI and broader recovery
remain open. No migration, new permission, version, secret, R2 or paid-plan change was made.

## Deploying the approved two-image update — 2026-12-09

Umer approved the staging update. Remote settings matched the review; the Worker deployed as
versione3255be8-84e4-485f-a98e-f4f417944786 with the previous version retained for rollback. Readback
confirms existing bindings and settings remain intact. The actual native two-image report is next,
following fresh Notion consent. No new screenshot applies to this infrastructure checkpoint; the
prepared UI/export images above remain the relevant visual evidence.

## Verifying both files in real Notion — 2026-12-09

After deployment, Umer completed native consent in a disposable browser. The real editor exercised
all drawing tools, text, pixelation, nested crop and undo/redo, restored the saved draft and created
one actual staging report. Independent query/page/download checks confirmed the fields and reporter,
distinct image/file IDs and exact saved bytes: annotated115,613 bytes/1584×1124, original91,442 bytes/
2200×1560. The original contains no drawings and preserves pixelation, including outside the crop.

![Real native editor restored before sending both images.](case-study/assets/2026-12-09-dual-live-editor.png)

![Protected full original downloaded from Notion; drawing marks are absent.](case-study/assets/2026-12-09-dual-live-original.png)

[Verified report](https://app.notion.com/p/431d8c3ba71581dda964c2e3c89365f1) · [Exact evidence and limits](staging/DUAL-OUTPUT-LIVE.md)

The runtime stream recorded10/7ms CPU for the image uploads and21ms for send. This succeeds but
keeps the recorded Free-plan CPU gate open; no upgrade was made. The existing IPv4 diagnostic was
still needed.9 auth/provider errors occurred, with none added during capture/editor/send. Non-native
Python HTTP probes returned403; the actual native flow succeeded. Browser/profile/server/tail cleanup
completed. Figma fidelity, wider client/DPI/performance/CI/recovery and beta acceptance remain open.
