# Saved screenshot annotation engine — 2026-12-09

The saved editor now supports color, Move, Pencil, Rectangle, Circle, Arrow, Line, Text with a
10–48 CSS-pixel size setting, Pixelate, Crop, Undo and Redo. This is the owned-fixture staging path;
the query-free Figma review remains a separate demonstration and does not send reports.

![Actual native editor after annotation, pixelation and two crops. Session and HTTP are synthetic in this screenshot.](case-study/assets/2026-12-09-annotations-editor.png)

## Coordinates, history and saved output

All shapes use original-image coordinates. The actual canvas bounding rectangle maps each pointer
back into image pixels; CSS shrink, letterboxing and nested crops do not use a guessed DPR factor.
Moves derive their full delta from the gesture's original snapshot. Crop stores a view into the
original image; undo/redo restore the complete crop and shape scene together. Escape/pointer cancel
commits nothing. New marks after undo discard the redo branch. The original image is not mutated.

The durable document holds up to40 scene snapshots,200 shapes per scene,2000 points per pencil
stroke and500,000 serialized characters. Images are bounded to16,384 per side/20 million pixels.
Limit errors preserve the previous saved document. Long pencil strokes must be split explicitly.
Text size/color are frozen when placing text. Move hit tests use resolution-aware tolerance.

Completed changes snapshot the exact displayed native-resolution pixels as a flattened PNG, then
queue a bounded EDITOR_ANNOTATE request with the document and shared report revision. The background
checks extension sender/target, captured person/workspace, revision and first-send lock; verifies the
source/output dimensions and PNG header/size; and atomically stores original Blob, annotation history,
new PNG and byte metadata in the existing IndexedDB record. Field and image saves share one queue
and the existing background Web Lock. Stale editors cannot replace newer bytes. Close waits for saves;
editor/browser reload restores history. First send freezes fields and image; retries retain exact bytes.

Pixelation uses coarse downsampling and nearest-neighbor expansion, rendered after other marks.
Export contains raster pixels only, without source/layer metadata. Original/history remain local for
undo. No CSS blur, hidden original layer or annotation document is sent to Notion.

## Verification

[Native evidence](annotation-evidence.json) records actual toolbar capture, image storage, every tool,
Move/Undo/Redo, pixelation block and changed-pixel checks, nested crop transforms, cancelled gestures,
editor reload, stale-window recovery, double submit and full extension/worker reload before retry.
The saved/exported PNG's decoded pixels exactly match the native upload; repeated request bodies and
media hashes match after a synthetic uncertain-create503. Source bytes remain unchanged locally.

Full check passed101 checks plus types/builds (15 root,32 extension,51 Worker,3 native); final UI
highlight/swatch changes also pass extension types/build and all3 native checks (21.0s). No native
console/page errors. Session/staging HTTP in that automated test are synthetic. A separate [real annotated receipt](https://app.notion.com/p/431d8c3ba71581478611ca0add01d767)
was independently verified; [live evidence](staging/annotation-live-evidence.json). Shapes/text, Move,
Undo/Redo and close/reopen are live-covered. The diagnostic stopped after text, before pixelation/crop;
do not broaden its claim to those steps. The comparison helper now keeps large pixel arrays inside
the browser; final bounded-helper regression passes6.1s; the final source-dimension guard rerun passes6.3s with no errors. One run first failed EADDRINUSE because
the live fixture was still using4173; it passed after owned-browser/fixture cleanup.

Downloaded Notion PNG is **213,300 bytes,2200×1560**, equal to the saved bytes; SHA256
`ded9902677159edb8e2d35d9ffa7ebd674bf416f802e7696be6f651ca35630a5`.
One matching row has correct title/description/High priority and OAuth reporter. Context matches the
frozen revision13 report. Native login produced6 provider/auth errors; capture/editor/send added none.
PUT/POST200 wall times2400/6522ms are not CPU measurements. The isolated staging IPv4 mapping remains
necessary. Owned browser/profile/server cleanup completed; no live ambiguous-create retry is claimed.

![Real native editor with saved shapes/text, before the actual Notion send.](case-study/assets/2026-12-09-annotations-live-editor.png)

## Figma and open acceptance

Official Figma MCP context and fresh native1440×1024 export were read for node2:17532. Source SHA256
is unchanged. [Latest exact comparison](design/annotation-review-2026-12-09/report.json):21,339 of
1,474,560 pixels differ (1.447144%). No masks, rescaling or tolerance. This is a failing parity gate;
the two-pixel difference from the earlier run does not establish a deliberate fidelity improvement.
The source-size review remains separate from dynamic annotation/crop states. Crop/options/text-entry
UI have no matching supplied source frame. The live pencil icon removes its baked selection rectangle
when inactive; selected tools and chosen color now reflect actual state. Default review assets remain.

**S-3.3 live acceptance remains open:** [the two-image follow-up](DUAL-OUTPUT.md) is implemented
and locally verified, awaiting deployment approval. The currently deployed proof endpoint accepts one PNG. It uses the flattened annotated
PNG for both the image and screenshot file block. The unannotated original is retained locally and
is not yet a separate Notion attachment. Do not claim the complete dual-output contract or send an
unredacted original as a workaround. General storefront capture, DPI/zoom matrix, browser/performance,
all capture modes, client pilot, CI and full recovery/beta acceptance remain open. Existing native
IPv6 and Workers Free CPU gates remain. No Worker code/deployment, permission, version or identity change.
