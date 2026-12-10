# Explicit Slack Settings controls — 2026-12-10

Settings now has an on-demand Slack setup section: saved-site dropdown, paginated channel dropdown,
default-on posting preference and save/remove. No free-text channel field, startup API call or automatic
retry. It clearly states Slack posting is not available yet. Channel setup remains inactive on the
actual staging service; no config/permission/secret/migration/deployment occurred.

The component reuses existing functional Settings form/button/status styles. It keys state to the
Notion identity and invalidates on shared-mapping changes. Unmounted/stale replies are ignored;
reconnect hides controls. Explicit off is retained, server-canonical channel names refresh the picker,
and a saved channel absent from the current page remains selectable. Channel-page failures retain
current choices; repeated cursors are refused. Saves refresh the parent mapping revisions so the
existing destination editor does not silently use the previous revision. Stale writes still refuse.

## Meaningful verification

[Workspace types](types.txt), [103extension checks](unit.txt), [extension build](build.txt) and
[two affected native cases](native.txt) pass (2.8s total). The new actual Chromium UI→worker case uses
synthetic API responses only: zero startup traffic; initial503 shows unavailable without controls;
explicit retry loads dropdowns; choosing a new channel defaults on; page503 retains current choice;
explicit paging retry succeeds; off saves with fresh revision/provider name; injected409 refuses
mutation; explicit reload/clear succeeds; disconnect removes Slack UI. Existing exact-sender denial
case still passes. [Raw request/status receipt](slack-ui.json): zero unexpected browser errors.
Disposable browsers/profiles closed/removed. No full311-suite/live provider/Free CPU proof claimed.
The initial UI test passed; final run adds initial-unavailable coverage with strict console assertions.

![Actual native Settings after saving an explicit off preference to the synthetic API.](slack-preference-saved.png)

## Reference and remaining acceptance

Official Figma sessiona6bb0942-125b-4aac-8d90-45ce60c0899b's [source read](../slack-settings-actions-2026-12-10/figma-source.json)
confirms Page1 has no Settings/Slack setup frame; its high-fidelity button context is available. No
Figma design, editor CSS/static asset or reference was changed. This is functional Settings UI, not
an exact-Figma claim. Editor strict16,913 stays failed. A pixel diff against a nonexistent Settings
frame cannot establish parity; design review remains open.

Next persist a per-report Slack preference from its saved site mapping and integrate the composer
toggle without implying posting exists. Actual Slack delivery is Phase2. Complete activation review
before live scopes/token/config; apply migration0006 before live mapping use. Keep screenshots/drafts
and current identity intact. Close intermittency, full-flow15s and broader beta/release gates remain.
