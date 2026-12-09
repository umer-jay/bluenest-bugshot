# Annotation checkpoint — exact source-size comparison

Fresh official Figma MCP export for filewDPf3PQbym860jK1TwrA6s, node2:17532, native1440×1024,
SHA2562901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a.
It matches the previously archived source. This actual screenshot comes from the latest query-free
native extension review at the same viewport. No masks, resizing or tolerance.

**FAIL:21,339/1,474,560 changed pixels (1.447144%).** [Report](report.json), [actual](actual.png),
[diff](diff.png), [overlay](overlay.png), [natural-size comparison](index.html).

The older run had21,341 differing pixels; this two-pixel variation does not establish an intentional
fidelity improvement. Approved spec semantics and other raster/spacing/shadow differences remain;
see [earlier categorized result](../editor-review-2026-12-09/README.md). No1:1 acceptance.

The query-free review retains the static source sample and disabled tools. [Working annotation UI](../../ANNOTATIONS.md)
uses actual captured media. Crop/options/text entry and dynamic marks have no matching supplied
source frame; this comparison does not claim parity for those states. Live inactive pencil removes
the SVG's baked selected rectangle; active tool backgrounds and chosen color reflect actual state.
