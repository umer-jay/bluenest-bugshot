# Figma matching priority — 2026-12-09

**Literal whole-frame parity is not accepted.** Umer asked to finish matching before other feature
work. This step fixes concrete visuals and records the remaining constraint rather than claiming
that a small numerical improvement finishes the requirement.

## Source and actual result

Official Figma MCP session0731c9a1-5229-4a4b-89fc-4a811eb501a0 refreshed design context and native
1440×1024 screenshot for wDPf3PQbym860jK1TwrA6s/2:17532. Read-only layer inspection confirmed font,
image paint, padding, stroke and effect settings. No Figma node was edited. Reference SHA256 remains
2901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a; no immutable version ID returned.
[Source audit and native icon hashes](source-audit.json).

![Actual rebuilt query-free editor review, with approved spec differences retained.](final/actual.png)

This is the real unpacked extension's **review fixture**, using reference media and sample identity.
It is not a new live Notion send or client-page acceptance test. The same reusable component/styles
serve saved reports. No backend deployment, permission, paid plan, production, key or version change.

## Changes

- Empty Deadline now displays dd/mm/yyyy as designed, while retaining the accessible native date
  input and native picker. Focus exposes native editable segments so partial keyboard entry remains
  visible; blur restores the custom empty text. Typing, clearing, close/reopen and saved value work.
- Source-native Figma icon samples at DPR1 reduce vector edge differences. Dense screens retain the
  original SVGs at the same24/20/28px control size. These are individual graphical icon assets;
  no text, button chrome or full editor is rasterized. Existing selected/disabled semantics remain.
- Placeholder opacity now follows the source's black fill/opacity composition.
- Attachment thumbnails use bounded progressive square downsampling to reduce severe aliasing.
  At most512px intermediate and192px output per axis; device density determines the48CSSpx preview.
  Original File/upload bytes are untouched. Failed sampling keeps the original preview, stale
  effects cannot replace a newer file and owned object URLs are revoked. Visual capture waits for
  thumbnail readiness and image decoding instead of sampling a transient preview.

The frame1153×679 at135,174, media869×679 and toolbar376×44 already matched source geometry. Fonts
remain the bundled Inter Tight400/500, version3.004. No font substitution or arbitrary spacing change.

## Strict comparison

[Report](final/report.json), [difference image](final/diff.png), [overlay](final/overlay.png),
[native-size comparison](final/index.html). All decoded8-bit RGBA samples remain in the gate.
No masks, excluded controls, source edits, resizing or antialias tolerance. CLI exits1 for mismatch.

| Checkpoint | Changed pixels /1,474,560 | Absolute channel error |
|---|---:|---:|
| Previous committed editor |21,194|3,245,210|
| Final rebuilt source |19,935|3,144,829|

Reduction1,259 pixels/100,381 channel-error units. **19,935 is not zero.**

## Why the gate is still open

The source still says Owner/For, shows an empty Priority and contains Copy for agent plus a narrower
Create card. Umer explicitly retained automatic Reported by, Assignee, Medium and Phase2 Copy scope;
current destination text also records the actual project. Those choices were not reverted to lower
the count. Literal zero against the unchanged historic frame is incompatible with those choices.

There are additional differences, not all approved exceptions: font/effect/icon sampling,
thumbnail rendering, the source's decorative description caret versus actual dialog focus, the
functional Add attachments control and native control rendering. We do not call all residuals
intentional or claim that they are proved unavoidable. Main media-control region still has3,691
changed pixels,2,694 with maximum channel difference1; larger differences also remain.

[Supplementary spatial attribution](attribution.json) assigns every changed pixel exactly once.
Regions affected by approved changes also contain rendering differences; these counts are not an
exception mask or acceptance test. The full raw gate remains failed. Exact acceptance needs a
source reference consistent with approved content and resolution of the remaining rendering
mismatches. No source was changed to fit implementation, no scope decision was requested again and
no unrelated feature work was advanced.

[Experiments](experiments.json) preserve comparisons and rejected alternatives. Lower pixel counts
that worsened channel error were rejected; progressive thumbnail rendering improves both metrics.
An invalid title-hiding diagnostic was discarded and never promoted. Final evidence comes from
rebuilt source with no injected rendering overrides.

## Verification and continuation

229 full checks pass (39root/77extension/103Worker/10 native Chromium), types/builds pass. Native
checks cover date edit/clear/reopen, DPR2 vector source and unchanged28px sizing, focus wrapping,
attachments, style isolation and failed-send retry. Follow-up readiness instrumentation reran
extension types/build and editor/proof native checks:2 pass,0 browser errors. A focused-date test
initially assumed Playwright date fill also focused the input; explicit native focus corrected the
driver assumption and the repeat passed. The final focused-edit CSS produces the identical review
PNG SHA256121d068bd639ca3a8b84cab69a36e570e4dd40698f94fb213e493802d8595dd0. Profiles cleaned.
No provider send repeated; prior connected receipts remain separate historical evidence.

Matching remains the priority. Next resolve the remaining reference/rendering gate; broader product
work stays behind it. The repo and Notion case study now include the actual review screenshot and
this explicit failed gate.
