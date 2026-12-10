# Pending overlay close boundary — 2026-12-10

[Hosted 432c200](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48481437674) fails the
navigation case again. Types/build/231 units and 17 other native cases pass, including the new pending
worker-recovery case and saved-editor proof. Full 249 is failed. [Exact status](hosted.json),
[failed log](hosted-failure.txt), [precise stage record](hosted-diagnostics.json).

![Actual hosted warning before the Close action that failed to remove the overlay.](hosted-warning.png)

Markers show warning screenshot saved at 1210 ms, Close started at 1210 ms, Playwright click returned
at 1234 ms, then no host-detached marker before cleanup at 29871 ms. This rules out a stall in the
subsequent draft read/return navigation in this sample. It does not prove whether the DOM click
handler or background close message ran; no runtime root/fix is claimed.

Test-only diagnostics now stream a fixed stage when the actual button receives a DOM click and read
only Boolean page-session presence after click and after a detachment failure. No nonce, URL, query,
user content, payload or auth values are exported. Instrumentation neither invokes the click handler
nor substitutes a close action. The bridge catch tolerates document teardown only, not app errors.

Host removal now has an explicit 5-second assertion deadline, matching the region-close check and
shorter than the unchanged 30-second test budget. The original assertion error is rethrown after
reading diagnostic session presence. This leaves time for failure screenshots and cleanup, rather
than spending the entire test budget on one missing host removal. No retry or assertion relaxation.

[Final types](types.txt)/[affected native case](native.txt) pass: 3.2 seconds total, 2.8-second case.
[Local stages](local-diagnostics.json) show DOM click observed, session removed and overlay detached,
then same-source return and browser/server closure; no errors. This validates diagnostics only.
No new full249 pass or historical stall resolution. First marker-only local probe also passed;
final run follows the added shorter detachment assertion and failure-state probe.

No application/profile/provider/card/deploy/grant/reference/paid/version/collector change.
Next use hosted DOM-click/session evidence on recurrence to select a causal fix. Intermittent region/
cancel reliability, Figma 16,913 pixels, speed and other beta/release gates remain open.
