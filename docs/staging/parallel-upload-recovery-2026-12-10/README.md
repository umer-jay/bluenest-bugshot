# Native worker loss during both screenshot uploads — 2026-12-10

This scenario targets the new two-role overlap, not a repeated healthy receipt. The driver holds
both successful real Notion screenshot upload responses after HTTP200, confirms each exact upload
ID maps to a distinct owned screenshot role whose durable progress is inflight1/incomplete, then
stops the native service worker. It reopens the same saved report, checks unchanged report ID,
fields and both image hashes, and uses native Retry. Both interrupted roles must receive a new
complete upload generation; provider receipts cannot be assumed from the withheld acknowledgments.

Driver change only: pauseFirstUpload now supports bounded count1or2 (default1). Existing single/
third-multipart pause behavior stays the default. Recovery now identifies paused uploads by their
actual asset IDs rather than assuming the first concurrent response belongs to annotated.png.
Both-response mode is explicit screenshot-only CHIRP_STOP_BOTH_UPLOADS=1 with CHIRP_STOP_UPLOAD=1.
No application code, retry policy, authorization/queue/claim, permissions, deployment or reference
change. Provider requests and registry remain real, only response delivery is withheld by CDP.

## Actual receipt and cleanup

[Raw real native receipt](live-evidence.json) confirms both HTTP200 replies withheld, two distinct
owned roles durably inflight1, actual worker stop/new instance, unchanged draft fields/image hashes,
and both new upload generations complete after native Retry. First paused reply is protectedOriginal,
second annotated: the old first-is-annotated driver assumption would have rejected this valid order.
Current proof selects each exact asset by paused upload ID, not arrival order.

[Independent real provider query/downloads](provider-verified.json) confirms exactly1card and both
whole314,138-byte image downloads match saved SHA256.42older report summaries unchanged, zero
extension/site errors, browser closed, login retained. Old uncertain provider uploads may remain
unattached until expiry; no provider-file deletion/customer-data cleanup is performed.
Card: https://app.notion.com/p/432d8c3ba71581d988a0ce36336ae801 .

![Actual saved report reopened with Retry after stopping the worker.](retry.png)

![Actual sent screen after Retry.](sent.png)

`node --check` passes both changed drivers; live both-inflight scenario passes without a product
change. Existing one/third-part modes retain default count1 but are not re-run for a new multipart
acceptance claim here. No whole-suite rerun is needed for these mjs-only harness changes; latest
hosted8b18aa7 separately passes326/type/build/template dry-run. No live legacy-relay proof inferred.

This is an interruption/recovery scenario, not a healthy performance sample or median/p95/CPU gate.
Strict Figma16,913, historical Close/cancel faults, live Slack and broader beta/release remain open.
