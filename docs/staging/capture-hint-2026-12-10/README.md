# Capture hint correction — 2026-12-10

The picker still warned that fixed/sticky elements may repeat after that behavior had been fixed.
Removed the obsolete second sentence; the hint remains “Full page scrolls vertically and restores
your position.” No capture logic, styling, grants or design reference changed.

![Actual native picker after the copy correction and existing tab-switch refusal.](updated-picker.png)

[Fresh build](build.txt) and [two relevant existing native cases](native.txt) pass in9.8s:
fixed/sticky content appears once with exact style restoration; active-tab interruption refuses and
restores without a partial draft. [Diagnostic](native-diagnostics.json) has zero errors/complete
cleanup. No new test or full250local run for this one-string change.
Official Figma MCP metadata for aligned44:14 read; source/reference preserved, no new parity
investigation or pixel-match claim. Last strict aligned gate remains16,913.

[Prior a725bbb hosted full250/dry-run](previous-hosted.json) passes:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48486420695 . Earlier close/region/cancel
intermittency, speed/Slack/beta/release gates remain open. No retained login/drafts/provider/card/
Worker deploy/permission/version/paid/collector change. Existing staging ZIPs are pinned older
builds; regenerate with the guarded packager after committing this copy change for a current bundle.
