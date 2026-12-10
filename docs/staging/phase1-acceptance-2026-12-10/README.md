# Phase1 acceptance audit — 2026-12-10

Current evidence, not a SPEC change or product-complete claim. S-IDs below refer to the signed-off
[SPEC](../../SPEC.md). A local fixture proves its scenario, not actual provider behavior. A successful
owned staging receipt proves its sample, not every theme/person/network condition.

## Foundation CI evidence corrected

GitHub [run48424809584](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48424809584)
at6d29c14 completed successfully: frozen install, native Chromium install, **pnpm check**, and Worker
staging dry-run all pass. [Exact job/step status](ci.json). This closes the previously unverified
GitHub execution gate for those foundation checks. It is not a credentialed live CI run, deploy,
current/future-HEAD guarantee or Phase0/Phase1 completion. The last screenshot helper headdec24df
was pending at the initial read; a later read confirms [run48427467607 also succeeded](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48427467607).
Future heads still require their own checks.

## Requirement-to-evidence matrix

| Area | Verified evidence | Remaining acceptance |
|---|---|---|
| S-1.1 personal OAuth | [Real saved editor](../LIVE-EDITOR-RESULT.md), [direct transport](../direct-editor-2026-12-09/README.md), actual retained login on latest send; auth tests cover disconnect/person change | No new consent needed for routine runs. Broader cold OAuth/expiry/user beta remains separate; never erase login on a transport failure. |
| S-1.2–3 database setup/schema | [Create/inspect/additive repair](../../design/settings-setup-2026-12-09/README.md), [actual teammate setup](../guest-assignees-2026-12-09/README.md), actual owned-source reads | Keep wrong-type/status-option/manual repair and access guards. Not a second person's onboarding pass. |
| S-1.4 shared destination | [Actual shared mapping](../site-mappings-2026-12-09/README.md), [unmapped in-page choice](../inpage-live-2026-12-09/README.md); distinct identities covered in D1 tests | Live cross-person propagation not yet claimed. No customer mapping change authorized/needed for current checks. |
| S-1.5 / S-6.3 Slack setup/toggle | Static Editor can render a supplied channel toggle | Saved destination/mapping adapters do not supply a Slack channel; channel discovery/setup is not integrated. Full Phase1 gate stays open. Actual Slack delivery is Phase2. |
| S-2.1–2 in-page/restricted pages | [Native capture modes](../capture-modes-2026-12-09/README.md), [Pastael actual ordinary send](../ordinary-send-2026-12-10/README.md); isolated native restrictions/cancel/style tests | [Restricted native API/zero-capture guards](../restricted-pages-2026-12-10/README.md) pass on Chrome settings/another extension/live Store; visible OS toast remains unverified. Three real client Shopify themes and wider beta remain unverified. One public client theme is not three. S-2.3 diagnostics are still disabled for Phase2 research. |
| S-3 screenshot/tools/output | Region/visible/full, controlled retina/zoom/gutter checks; [sticky restoration](../sticky-full-page-2026-12-09/README.md), [real tools/privacy](../../ANNOTATIONS.md), [separate outputs](../DUAL-OUTPUT-LIVE.md) | Current normal-network full-page run has no drawings/crops; earlier annotated/privacy evidence stays separate. Dynamic-page equality is not claimed. |
| S-6.1–2 fields/files | [Date/member receipt](../fields-live-2026-12-09/README.md), [selected source](../destination-live-2026-12-09/README.md), [multi-file/multipart](../attachments-live-2026-12-09/README.md), automated guest discovery | Umer explicitly accepted automated guest checks for now. No live-guest requirement reopened. Broader guest/beta UI remains limited to tested cases. |
| S-6.5 / S-8 failure/retry | Direct-send unit/workerd tests cover lost create/receipt,429,refresh,mutable identity; native saved-editor tests cover failures/reload/retry. Actual worker-stop recovery and one normal-network send pass | [Real native lost-receipt Retry](../receipt-retry-2026-12-10/README.md) now passes after an identity-projection fix, with same-card count1/exact files. [Relay rollout](../relay-projection-2026-12-10/README.md) is verified; a live legacy fault case remains open. [Native upload worker-stop recovery](../upload-recovery-2026-12-10/README.md) also passes with one card/exact files. [Native rapid-submit](../rapid-submit-2026-12-10/README.md) also passes:3form events/1create/1card. Do not repeat ordinary success-only receipts without a reason. |
| S-7 properties/body / S-9.1 readable card | [Latest independent actual query/MCP read](../ordinary-send-2026-12-10/README.md): Triage, reporter/assignee, selected project/priority, annotated image, original and context roles | Body explicitly describes Phase0/no collection. Full context/HAR/DOM, caps, captured errors/timeline and agent summary remain Phase2. Presence of a context file is not context collection acceptance. |
| S-8.2 sent screen / S-6.4 Copy | Actual Card created/Open in Notion screenshot | Copy for agent is retained in approved Phase2 scope, not silently removed or implemented by a screenshot. |
| S-11 performance/Free/network/beta/release | Direct controls44sampled1–5ms CPU; actual ordinary-network screenshot/card/both exact downloads; hosted foundation CI now verified | No general Free/cold/auth/quota guarantee; no controlled30-second product timing; intermittent network failures unresolved; beta/private store listing/version/production release remain open. |
| Strict Figma | Approved editable44:14, original preserved; actual raw aligned diff16,913 | **Failed**. No masks, tolerance or exact-match waiver. User authorized functional checks after the visual time-box; only work order changed. |

## Recovery task (completed for direct; relay rollout remains)

Use one owned staging report to observe a real successful receipt save but lose its browser response,
then exercise native Retry/reopen. The server must return the same page, not create another card.
Keep fault injection in the diagnostic driver, count the injected loss, preserve the same Chirp ID,
verify exactly one provider result and exact file hashes, compare prior report summaries, and retain
actual failed/retry/sent screenshots. Do not add a product retry that can reopen a possible create.
If safe interception is unavailable, use a clearly labeled native fixture rather than claiming live
fault recovery. No new permissions, paid change or production deployment.

This audit changes no runtime UI; the [actual screenshots from the preceding milestone](../ordinary-send-2026-12-10/README.md)
remain current. Source/evidence links, job status and Git whitespace were checked; no product tests
were repeated for documentation changes.
