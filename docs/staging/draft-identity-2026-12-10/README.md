# Pending draft identity protection — 2026-12-10

One new native mocked-provider case captures and dismisses an unsent pending-destination draft,
switches to another person and then another workspace, and attempts the real toolbar action.
The existing product refuses before mounting any editor/capture frame. The native launch popup
shows the connection/saved-report message and Settings button, without the saved source
URL. The complete saved PNG/request remains equal. Restoring the original identity reopens that
same pending draft; another dismissal still leaves it unchanged. No runtime change was needed.

The first test incorrectly expected a capture picker followed by a refusal. [That failed assumption](initial-assumption.txt)
is kept; source inspection showed the stronger existing guard in openInPage. The corrected
[targeted native test](native.txt) passes2.8s. This is not a before-fix product regression or a new
identity-handling policy. Only test fixture/helper assertions changed; no identity bypass added.

All identities are synthetic in a fresh disposable fixture, never the retained staging login/profile.
Notion requests fail the fixture; backend requests are mocked. No live provider/user/permission
change or new card. Scope is same-tab unsent draft protection, not broad multi-user acceptance.
The reusable native action helper is split from its expected-frame assertion so rejection can be
tested at the actual popup instead. Remaining capture cases are being checked for that helper change.

## Verification

All12 capture-native tests pass39.1s after the helper split: [suite log](capture-suite.txt).
[Workspace typecheck](typecheck.txt) passes. Existing247 checks plus one new native case =248 combined;
no new local full248 run is claimed for this test-only change. [Hostedc73ad14 full247](hosted-ci.json)
is green, including the real pending-navigation warning fix:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48467526720
New test head still requires its own hosted result after push.

![Actual native synthetic-person rejection popup.](person-blocked.png)

![Actual native synthetic-workspace rejection popup.](workspace-blocked.png)

Both original draft/request/image equality and recovery after restoring the original identity are
asserted; no production behavior change or new permissions. Disposable browser/profile/server close
and are removed in finally. No live Notion request/card or retained profile access. Original source
URLs are absent from the rejection UI; private screenshot content is not mounted in another frame.

No deployment/new grant/paid/production/version/collector/reference or performance change.

The actual rejection popup auto-sizes narrowly (80px in the native shot), wrapping its message heavily.
This is a separate error-usability follow-up; the identity/draft guard itself passes.
