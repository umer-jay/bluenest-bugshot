# Readable launch-refusal popup — 2026-12-10

The native identity-guard screenshot exposed an80px Chrome action popup, causing the connection/
saved-report message to wrap into many narrow lines. No styling was attached to launch.html.
[Actual before](before.png), [width regression failing before fix](before.txt).

A launch-only stylesheet now sets320px border-box width,16px padding,14px/1.5 system font,
existing neutral dark/light colors, wrapped message, full-width40px-minimum Settings button and
visible focus outline. The status text, hidden-until-error action, Settings handler and successful
launch/close logic are unchanged. No change to screenshot/composer/Notion identity or draft logic.

The existing native person/workspace refusal case now checks width320px, no horizontal overflow,
button width at least280px and keyboard focusability in both identity cases, while preserving no
editor mount/source disclosure, exact draft equality and original-identity recovery assertions.

Official aligned Figma metadata was read; no source/aligned frame change. This exceptional launcher
error state is outside the supplied normal-editor frame; no strict-parity fix/zero-pixel claim.
Last measured aligned16,913-pixel mismatch and full-flow speed gate remain open.

## Verification and open hosted failures

[Full local pnpm check](check.txt) passes248 checks:44root +84extension +103Worker +17native,
plus typecheck/build. Existing guard cases verify both identity refusals at320px/no horizontal
scroll, full-width focusable action, no source URL/frame disclosure, same draft and original-person
recovery. No additional test count is invented: width assertions extend the existing case.

![Actual fixed native synthetic-person popup with keyboard focus.](after-person-blocked.png)

![Actual fixed native synthetic-workspace popup.](after-workspace-blocked.png)

The previous hostedc32ec41 run failed two **different** native checks: cancellation never observed
scroll beyond137 and the pending-navigation case timed out. Identity guard itself passed. Retain
[failed log](previous-hosted-failure.txt) and [exact head/job](previous-hosted-status.json):
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48468869178
The current local pass is not a fix for those hosted failures. No retry/timeout/error suppression
was added; investigate their native timing/focus/cleanup evidence next. New head awaits hosted CI.
 No Worker
deploy/new permissions/paid/production/version/collector change; disposable mocked-provider fixture
only, no retained staging login or Notion card. This is a functional error-usability fix.
