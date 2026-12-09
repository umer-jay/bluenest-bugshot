# Button rendering against the aligned reference — 2026-12-10

The approved [editable reference](../aligned-reference-2026-12-10/README.md) remains unchanged.
This follow-up corrects native button painting in the implementation, without changing its text,
size, interaction, defaults or existing source conflicts.

## Change and verification

The source gradient/stroke carry fractional RGB channels. Literal CSS rgb() was rounded to hex by
the production minifier, losing the measured improvement. Component-local RGB custom properties
preserve those exact source channels through bundling. The fill uses border-box coordinates and
the inner highlight compensates for the native 1px border origin; the final button remains 252×36.
[Exact source paint/effect metadata](source-paints.json), [actual compiled CSS](compiled-button.css).

Extension build and both native editor/proof regressions pass, including keyboard/date/attachment/
dense-asset/close/reopen/retry behavior and 0 browser errors. No test mirrors CSS values; exact pixel
evidence comes from the rebuilt native-test screenshot. Existing 238 full checks remain valid with
this focused CSS follow-up. No new provider send, source design edit, permission, Worker deploy,
paid, production, key or version change.

![Actual rebuilt editor after preserving button paints through minification.](aligned-comparison/actual.png)

| Comparison | Before | Rebuilt source | Absolute channel error after |
|---|---:|---:|---:|
| Approved aligned reference |17,430|16,913|357,843|
| Preserved original reference |18,967|18,702|3,113,642|

Both strict comparisons still fail and retain every pixel: [aligned](aligned-comparison/report.json),
[original](original-comparison/report.json). No masks, scaling, antialias tolerance, omitted controls
or source/reference edits. New reference fixes semantic consistency only; text/icon/thumbnail/
effect/native-control rendering residuals remain, and exact matching is not accepted.

[Initial experiments](experiments.json) and [selected combination](combination-experiment.json)
record the native-paint hypotheses. [Rounded build attempt](minified-aligned-comparison/report.json)
retains 17,128/error358,056 rather than being promoted as the 16,913 prototype result; the compiled
precision fix then reproduces the prototype exactly. Original rounded-attempt result is retained
[separately](minified-original-comparison/report.json). Temporary font/asset URLs stay private.
