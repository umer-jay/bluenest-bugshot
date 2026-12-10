# Active tab switch during capture — 2026-12-10

A new native case starts full-page capture of an owned synthetic page with fixed/sticky fixtures,
waits for actual scrolling beyond500px, then brings a different real tab to the foreground.
The existing guard refuses with “The active tab changed.” Source scroll137 and exact inline
attributes/fixed-sticky styles return; IndexedDB has no draft. Full page becomes enabled again.
The harness refuses all Notion requests. No partial report or provider card is produced.

![Actual refusal after returning to the restored source.](tab-switch-refusal.png)

[Types](types.txt) and [new native case](native.txt) pass (4.2s total/3.9s case).
[Safe stages](native-diagnostics.json) record switch/refusal/restoration/browser-server closure;
no errors. Total250:44root/84extension/103Worker/19native. No new full250 run claimed.
[Prior bc8f3ea hosted249/dry-run](previous-hosted.json) passes:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48485100340 .

No application/profile/account/provider/deploy/grant/version/reference/paid/collector change.
This verifies the sampled switch during full-page capture, not every interleaving between tab
checks and screenshot callbacks. Earlier intermittent region/close/cancel failures stay open,
as do Figma16,913/speed/Slack/beta/release gates. Screenshot also exposes an outdated picker hint
about repeating fixed/sticky elements; separate copy follow-up, not changed in this task.
