# Native restricted-page feedback — 2026-12-10

Chrome accepts and lists the correct Chirp notification for actual Chrome settings, another loaded
extension page and the **real Web Store** (HTTP200). No injection, screenshot capture, sign-in,
provider fetch, report or in-page session occurs. [Live3-case report](live-results.json),
[credential-/network-free2-case report](local-results.json).

The original approved notifications/scripting permissions are used. The test loads the current
unpacked extension and a disposable companion with **no permissions or background script** in a
fresh isolated profile, then invokes the real native toolbar action. The retained staging browser
profile/login/reports are not opened or modified. All test notifications are cleared after checking
the native getAll registry; temporary browsers/profiles/companion are closed/deleted.

![Actual other-extension page remains unchanged, with no Chirp frame.](restricted-extension.png)

This screenshot shows the source page, **not an OS toast**. Headless native API acceptance/listing
is proven; visible macOS notification delivery remains a manual beta check. Browser notification
permission reports granted, but that does not independently prove OS display permission/delivery.
No full S-2.2 visual acceptance claim is made.

## Exact observations

-3native create calls use titleChirp, message “Chirp can’t capture this page.”, basic type and local icon.
  All are accepted and listed in Chrome's notification registry before own test IDs are cleared.
-0scripting calls,0capture calls,0OAuth calls,0Notion/Worker fetches,0reports and0in-page sessions.
  URLs stay unchanged and launch popups close. No new grant, remote writes, deploy or paid change.
-0Chirp errors. One error emitted by Chrome settings (“Error”, empty name) is recorded separately;
  its cause was not isolated. Unknown/Chirp-origin errors still fail the test.

## Test-driver investigation and checks

An initial controlled Web Store body caused Chrome to close during navigation. Keeping an anchor
tab did not solve it. An independent [control without any extensions](interception-control.json)
reproduces the same shutdown with response interception. No product fix/root cause is claimed.
Removing interception allows the actual Web Store HTTP200/native notification check to pass.

Default CI test covers only local Chrome/companion pages, without external network/auth. Optional
CHIRP_RESTRICTED_LIVE_STORE=1 adds the real Web Store; it is not a mocked body. Initial driver type/
error-origin assumptions were corrected; notifications remain native calls, not stubbed results.
Default native2-case and optional live3-case runs pass; final type-check passes. The existing238
checks plus1new native regression give239current checks across combined runs (15native total),
not a claimed fresh full-suite run. No product code changed. Positive normal-page native regression
is also checked alongside the restricted cases so always-deny behavior cannot be mistaken for success.

No new UI render/Figma reference change. Strict aligned diff remains16,913pixels. Next bounded
check: controlled healthy screenshot-to-card wall time without injected pauses/restarts; distinguish
automated input latency from human completion time and broader beta/performance acceptance.
