# Editor fidelity review — 2026-12-09

The source layout is verified; literal whole-frame Figma parity remains **open**.
Only font smoothing changed in the reusable editor. This is a small measured improvement,
not completion of the fidelity requirement.

## Reference and implementation

Official Figma MCP session retrieved fresh design context, metadata, variable definitions and
native-size screenshot for file `wDPf3PQbym860jK1TwrA6s`, node `2:17532`.
Export SHA256 `2901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a`
is unchanged. The server returned no immutable file-version identifier.

The actual unpacked Chromium extension uses the reusable Preact editor, local Inter Tight400/500
and bundled design assets. Native editor test records1440×1024 at DPR1 after fonts/images decode.
This is query-free demonstration content; real saved-report behavior is checked separately.
No mocked provider result is presented as a live send here.

![Actual rebuilt extension editor, with approved spec differences retained.](final/actual.png)

## Strict result

[Exact report](final/report.json), [full diff](final/diff.png), [overlay](final/overlay.png),
[natural-size comparison](final/index.html), and [reference](reference.png) are preserved.
Every decoded RGBA sample is checked: no masks, resized frames, excluded controls or tolerances.
The comparison exits1 as expected for a mismatch.

Previous checkpoint:21,339 changed pixels, absolute channel error3,279,087.
Final rebuilt native-test screenshot: **21,196 /1,474,560 changed pixels (1.437446%)**,
absolute channel error **3,245,240**. A reduction of143 pixels and33,847 channel-error units
is modest; it must not be described as1:1. Actual SHA256
`f4834f3712cddda3e1358020b507a2b2ef08ff3700556d33b59bddad2f427731`.

## Findings and remaining differences

- Main frame1153×679 at135,174, media869×679, toolbar376×44 at380,785 and control
  geometry agree with the official metadata. The source media layer already has zero pixel
  differences. Bundled static fonts have the expected family/weights and contain no glyph hints.
- Grayscale font smoothing reduces text error while preserving actual text, fonts, sizes,
  spacing, native inputs and focus behavior. The CSS is platform dependent; this result is for
  the owned Chromium environment, not a cross-platform parity guarantee.
- Approved spec differences remain: destination header, Reported by/Assignee, Medium default,
  and full-width Create card while Copy for agent stays planned for Phase2. The attachment-add
  control also differs from the static source. These pixels remain fully included in the gate.
- Unresolved rendering differences include text antialiasing, Figma shadow rasterization, SVG
  sampling/endpoints, attachment image resampling, native date-control rendering and the static
  source caret versus the actual initial dialog focus. They are **not** all approved differences.
  The unmodified media area alone differs in4,775 pixels, predominantly toolbar/shadow edges.
- Rejected alternatives include replacing the font, disabling font smoothing, changing image
  sampling, arbitrary shadow compensation and swapping SVG embedding. Some lower the changed
  count while worsening channel error; others add complexity without a meaningful improvement.
  No rasterized text/buttons or baked full-frame UI was shipped.

[Selected experiment metrics](diagnostics.json) retain overlapping region diagnostics, not
acceptance exclusions. Optional reproduction after building:

```sh
node scripts/editor-fidelity-probe.mjs docs/design/fidelity-review-2026-12-09/reference.png docs/design/fidelity-review-2026-12-09/candidates.json /tmp/chirp-new-fidelity-run
```

The output directory must not exist. CSS is injected for diagnostics only; final evidence above
comes from the rebuilt source/native test. Small renderer/cache variance means a one- or two-pixel
movement alone is not evidence of a deliberate improvement.

## Verification and next step

`pnpm check` passes type checks, both builds and107 tests (16 root,33 extension,55 Worker,
3 actual-Chromium tests). Native checks reload the extension, inspect errors and verify editor
fields, attachment handling, focus, annotations, dual outputs, durable drafts and failed-send retry.
No new editor/worker console errors. No Worker deployment, permission or version change.

Remaining fidelity requires further renderer investigation and a current spec-aligned design
reference before literal zero-difference acceptance is possible. Do not mark the gate complete.
Separately, optimize the already measured send CPU before guaranteeing Workers Free; general
schema/fields/files, in-page entry and broader product gates are still open.
