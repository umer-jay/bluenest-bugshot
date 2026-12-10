# Native Full page input actionability — 2026-12-10

Latest [hosted97c1050 run48509403907](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48509403907)
failed the plain full-page cancellation case: scrollY stayed137 instead of exceeding500.22other
native cases/types/build/units pass. [Raw failure](hosted-failure.txt), [stage receipt](hosted-diagnostics.json)
and actual screenshot preserve source-front/popup-closed markers and the still-visible picker.
No recorded app error. Input-event evidence is absent for this exact case, so its precise original
cause is not established; this is not proof that the product capture/restoration logic broke.

![Actual hosted picker still visible after the bare coordinate click returned.](hosted-picker.png)

## Controlled driver deficiency and change

A new owned fixture places a permanent test-only element over the Full page button. The same helper
as the cancellation cases must refuse to click through it. [Before](before.txt), bare page.mouse.click
returns fulfilled while no button click/capture happens, causing the control to fail. This proves a
concrete test-driver blind spot, not the original hosted obstruction or compositor cause.

Full-page inputs now use native Frame locator.click with normal visibility/stability/hit-target/
enabled checks and a bounded5s input budget. No DOM click, force, explicit retry loop, sleep or higher
test timeout. All restoration/style/scroll/no-partial-draft/exact-pixel assertions stay unchanged.
Region dragging retains native coordinate input. The covered-button control expects a500ms input
rejection, zero button events/scroll/report, then removes its mask and verifies exactly1trusted
button click, active capture, Escape restoration and no partial draft. No production code changed.

[Workspace types](types.txt) and [all24 native checks](native.txt) pass; native run1.1minute.
No new single full-check run or hosted pass is claimed for this change. Historical Close/cancel sources
remain open; this change establishes native input actionability, not a universal product fix.
The candidate0419537 ZIP/runtime remains unchanged; no need to repackage a test-only change.
No provider card, retained-profile access, grant/deploy/billing/version/collector/Figma change.
Strict Figma16,913 stays failed; performance/live Slack/broader beta/release still unaccepted.

Research checkpoint for the next beta gap: connected BlueNest Poubel QA records identify public
https://poubel.com/products/evil-eye-charm-silver as a candidate; it has not yet been tested by Chirp.
Public [Picante](https://www.picante.shop/password), linked by the [agency portfolio](https://www.bluenestfashion.com/picante),
is password-gated and is not counted as a third tested theme. No password or extra permissions sought.
