# Actual in-page visible screenshot and composer

2026-12-09. [Implementation/approval/isolation](../../design/in-page-scope-2026-12-09/README.md).
Runtime8ef82f6;218 checks valid (39root/72extension/103Worker/4native Chromium), types/builds pass.
Worker remains2b4873cb-5bdf-4ebb-92db-e6785562ed66; no deployment, binding or billing change.
Umer explicitly approved scripting/notifications for this v2 staging build. No broad host grants,
persistent content scripts, production/v1 change, manifest key or version bump.

## Actual user flow

Retained login, source-page toolbar, native screenshot, unmapped database/project choice, remembered
shared root mapping, existing composer/assignee fields, duplicate action, Escape close, reopen and
successful direct send. An explicit harness clone with the exact same iframe URL is denied after
the real frame binds; it sees no report target/data. A later mapped capture skips the prompt.

![Actual unmapped destination choice.](destination.png)

![Actual reopened editor and saved fields on the source webpage.](editor.png)

All13 preexisting saved report identity/destination/state/field snapshots remain unchanged. Source
page URL stays unchanged; query/fragment/private synthetic markers are absent from the stored URL.
No new browser errors. Test root mapping removed, new owned drafts/private login retained; all
owned browsers/server stopped. This is an owned synthetic page, not three Shopify theme acceptance.
The native credential-free test additionally verifies hostile CSS/frame-src none, isolated styles,
close/removal, source-page integrity and no new extension tab/report while disconnected.

## Independent receipt

[Actual card](https://app.notion.com/p/431d8c3ba715814b8fe3cec000e70e3b), Chirp IDa82716fb997045ac8744a356e046396c.
[Independent real-provider query](verified.json) finds exactly1 card with Destination B/Medium,
correct Assignee and automatic Reported by, selected source and sanitized source URL. Both downloaded
annotated/protected-original PNGs are30,850 bytes and match the saved capture SHA256:
`7a9c2462f3accbc24b228427c27509bf127449e61fb5b683cede6afc437d30e1`.
No drawing/crop was added in this run, so the two roles are equal. They contain the clean owned
page before the host mounted; the editor overlay is not in the uploaded screenshot.
[Sanitized live result](evidence.json). Source8ef82f6 was used for this connected run. A subsequent
bootstrap guard additionally hides target/page data after a mismatched-account switch; focused
unit/types and rebuilt native regressions pass. Nominal same-account behavior is unchanged.

![Actual sent screen on the source webpage.](sent.png)

## Strict Figma result

Official MCP sessiona49bc5e1-c904-4c08-a2bf-6c2c9ccd99af read fresh editor2:17532 context.
The exact1440×1024 live full-frame comparison has944,754 differing pixels (64.070231%). Different
source/captured images, report text/person/project, helper UI and remaining renderer/layout details
all contribute. **No1:1 acceptance**. No masks, scaling, crops or tolerance. This live comparison
cannot isolate CSS fidelity because its content differs from the source. The separate static demo
comparison remains failed at21,194 pixels. The destination prompt has no Figma source frame.
[Reference](../../design/fidelity-review-2026-12-09/reference.png), [actual](editor.png),
[report](pixel-report.json), [diff](pixel-diff.png), [overlay](pixel-overlay.png).

## Failures and limits retained

- Initial blank transport title failed validation before persistence/send. New page drafts keep a
  valid placeholder envelope plus blank editable fields; required Title still gates sending.
- The helper initially looked up a tab URL before activeTab access, producing no tab ID; fields
  had actually saved. It now reads active-tab ID. A later helper looked for the sent receipt after
  intentionally reusing the per-tab sent slot for the next capture. It now snapshots URL/hash first.
  Those failed attempts remain private; earlier synthetic reports/drafts are retained.
- Required native grant/action assertions were updated for the approved launcher. The old relay/
  recovery regression explicitly selects proof.html only in its disposable test profile; it does
  not replace the separate native in-page test. A stale worker reference on reload was fixed in
  that diagnostic helper. Source authorization was not relaxed to make these tests pass.
- Visible area only. Region/full-page capture, research collector integration, full privacy/context,
  three real themes, open/send timing targets, networking/CI/recovery/beta and Slack stay open.
  Collector acceptance remains Inconclusive; console/network/action observations are not claimed.
- Full-document navigation invalidates frame authority. Same-document same-origin edits preserve
  the already-pinned report; a new capture still checks the exact URL around pixels. Duplicate
  toolbar actions focus rather than replace a live frame, keeping its pending save queue.
