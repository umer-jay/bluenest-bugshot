# Bounded region and full-page screenshots — 2026-12-09

V2 now asks for Visible area, Select region or Full page before a new screenshot. An unfinished
report still reopens directly. Source document, URL, active tab, connected person and capture nonce
remain checked; no new permission, Worker deployment, paid plan, production or version/key change.

## Pixel and cancellation behavior

Region coordinates use the actual fractional selection surface, so browser zoom does not round
selection edges through integer innerHeight. The trusted worker crops native PNG pixels before
writing the draft; surrounding viewport bytes are not retained or uploaded for a region report.

Full page scrolls vertically, stitches only uncovered rows (including the overlapping final tile),
and restores the original scroll and owned root/body style properties. It rejects horizontal
scrolling, changed layout/viewport/zoom, gaps, excessive size and incomplete capture. Existing editor
limits remain 16,384 pixels/axis,20 million pixels and5MiB PNG; maximum25 captures. No silent clipping
or downsampling. Fixed/sticky elements may repeat; this existing limitation is shown in the picker.
Dynamic/lazy content must settle before retry. Three-real-theme acceptance is still open.

Escape/Cancel uses a separately authenticated route and a finalize lock around draft persistence.
Cancellation before commit saves no partial report; an already committed complete local report is
retained. Native worker termination leaves no partial draft, and an isolated source-page watchdog
restores its scroll/styles/overlay after5seconds without heartbeats. Stale session jobs are cleaned
on the next bootstrap. A same-document changed URL fails a new capture; saved edits remain pinned.

The overlay hides both host and iframe visibility while capturing, preserving the frame layout.
Changing display caused native interaction trouble in the connected driver; the updated native
region checks click Close after capture as well as comparing pixels. The parent visibility alone
was insufficient because the frame's all:initial resets inheritance.

## Verification

- Types/builds and full existing suite pass; final counts and live receipts are recorded below.
- Native region crops equal independently cropped raw Chrome viewport pixels exactly at DPR1/100%
  and native DPR2/125% zoom. The native API is the oracle: Playwright's emulated page screenshot
  has a different scale under native zoom. No rescaling, masks or tolerance.
- Full-page2200px fixture equals an independent full-document screenshot exactly, including final
  overlap and original scroll/nonempty styles. Cancellation restores absent style attributes too.
  Chrome lazily serializes CSSOM changes; flushing before removing the empty attribute preserves
  absence rather than leaving style="". Oversized-page refusal and actual worker termination pass.
- No collector is enabled. Diagnostic context/privacy, client themes, performance/network/recovery/
  CI/beta and Slack remain separate gates. Research acceptance remains Inconclusive.

## Figma

Official MCP refreshed Page1 metadata and editor2:17532 context (session
1af1ac9b-a587-4710-b438-fe91bee3a5ff). No region/full-page picker frame exists in that page. This
functional picker has no1:1 reference. Fresh unchanged static editor comparison still differs by
21,194 pixels; no masks, resizing or tolerance. Existing approved Reported by/Assignee, Medium and
Phase2 Copy for agent differences remain. Pixel-perfect Figma acceptance is still open.

Sources: [Chrome captureVisibleTab](https://developer.chrome.com/docs/extensions/reference/api/tabs#method-captureVisibleTab),
[OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas).

## Connected staging receipts

Retained login reused; no seeded session or new consent. Both modes use the actual toolbar,
unmapped database/project choice, saved title/description/self-assignee, Escape/reopen and direct
Notion send.18 preexisting reports unchanged,0 browser errors. No test mapping created. All owned
browser/server processes stopped; login and synthetic drafts retained.

| Mode | Saved PNG | Receipt | Independent result |
|---|---|---|---|
| Region |820×520,59,591 bytes|[region card](https://app.notion.com/p/431d8c3ba715819d80edc310f1c22e19)|Exactly1 card; both PNG roles match saved SHA256/bytes|
| Full page |1440×2416,530,477 bytes|[full-page card](https://app.notion.com/p/431d8c3ba71581f8b8e8fd43a13be569)|Exactly1 card; both PNG roles match saved SHA256/bytes|

Each independent query verifies selected source431d8c3b-a715-81fe-8efc-000bcd4e435e,
Destination B, Medium, Assignee, automatic Reported by and sanitized URL. Hashes are in each
*-verified.json. No annotations were added in these sends; earlier annotation/privacy acceptance
is separate. Worker remains2b4873cb-5bdf-4ebb-92db-e6785562ed66 on Free; no deploy/migration.

![Actual mode picker on owned fixture](picker.png)
![Actual full-page screenshot reopened in the composer; metadata is still loading in this frame](fullPage-editor.png)

The connected run preceded the final rapid-drag preview ref hardening; the final native suite
verifies that follow-up pixel output, selection preview and post-capture button interaction.

Final local verification:229 checks (39 root,77 extension,103 Worker,10 native Chromium), types and
builds. Six new native mode checks cover both crop scales, exact stitching/restoration, cancellation,
limits and worker termination. Existing proof/retry, in-page isolation and editor regressions remain.

Failures preserved: initial host-only visibility leaked the iframe into screenshots; display hiding
then interfered with live interaction. Both host and iframe now hide by visibility, and post-capture
native buttons work. The driver also raced catalog rendering, queried the wrong DOM root during one
wait, and collided with the existing fixture port during the parallel suite. No card was sent by
those attempts; their saved synthetic drafts remain. The final driver waits for shadow-root options,
paginates and uses its own port. Rapid pointer movement uses a ref so preview updates do not depend
on a previous render. No failed checks or Figma differences were suppressed.

The living [Notion case study](https://app.notion.com/p/430d8c3ba7158135bb89cc4bf905d3b0) was updated with the actual full-page composer screenshot and verified results.
