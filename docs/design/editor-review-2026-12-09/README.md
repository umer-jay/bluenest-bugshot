# First editor shell and composer review — 2026-12-09

The new `editor.html` review entrypoint renders reusable Preact UI inside a shadow root. It uses
local Figma assets and bundled Inter Tight fonts. This is the first frontend slice, not a switched
production entry flow: the toolbar still opens `proof.html`.

![Actual native extension editor preview, 1440×1024, DPR1.](actual.png)

## Verified behavior

- Editable title/description, required project, Medium priority, native date and Assignee picker.
  Reported by is read-only and supplied by the controller; the preview uses a demonstration person.
- Database switching resets project/assignee, hides unavailable optional fields and applies the
  destination's Slack default. The checkbox appears only with a channel.
- File chooser, drop and file paste add attachments; removal is explicit. The parent retains the
  draft across close/reopen in the same preview tab. Blob preview URLs are reclaimed on unmount.
- Initial dialog focus, focus wrapping, Escape, close and Cmd/Ctrl+Enter work. A rejected submit
  preserves fields and shows Retry. The component guards duplicate submissions while mounted.
- Host-page button/input/image styles cannot change internal computed styles or bounds in the
  synthetic isolation check. Native reload reopens the preview in a new tab and wakes the worker.
  No console/page errors were observed in the passing native test.

The preview intentionally rejects submission. It does not create a card or impersonate a successful
send. Real reporter/session/schema/IndexedDB/send adapters remain to wire. Preview state survives
close/reopen, not a browser/extension reload. The parent must own durable submission/recovery across
unmounts. Drawing controls are disabled until the annotation controller is connected.

## Pixel result: strict comparison does not pass

[Full-frame report](report.json), [natural-size comparison](index.html), [diff](diff.png),
[overlay](overlay.png), [actual render](actual.png), [source](../figma-editor-mcp-2026-12-09.png).

At1440×1024/DPR1, **21,341 of1,474,560 pixels differ (1.447279%)**. Exit1 is the expected failing
comparison result; no resizing, crop, masks, antialias exception or tolerance was used. The original
reference and actual hashes are pinned in the report. No1:1 or general visual-acceptance pass.

Umer explicitly chose to keep the approved spec and record these source differences:

- Header uses database/project rather than the historical workspace wording.
- Automatic Reported by and editable Assignee replace Owner/For; reporter has no picker.
- Priority starts at Medium rather than an empty placeholder.
- Copy for agent is absent until Phase2; Create card occupies the footer.

An Add attachments control supports the actual form. Text/caret/native date treatment, thumbnail
sampling, vector/shadow edges and some spacing still differ as well. These are not all explained
by the approved semantic changes; remaining fidelity work stays open. A count of the semantic
differences alone has not been established, and no region was excluded from the full-frame result.

[Overlapping region diagnostics](region-diagnostics.json) help locate errors without redefining
the gate. The static sample image region has zero differing pixels. First rendering the original
image fill in Chrome differed in129,901 image-region pixels; the Figma export of only that image
layer preserves its source fill/clip and resolves those pixels. It is media fixture content, not a
screenshot of implemented UI. All editor controls/text/layout remain live Preact/HTML/CSS.

## Evidence and limits

`pnpm check` passed89 checks plus all type checks/builds:15 root,20 extension,51 Worker and3 native
Chromium tests (4.3s). The new native test covers the interactions above and audits every visible
image's non-empty load and rendered bounds: [asset audit](asset-audit.json). Toolchain is pinned
Playwright1.65.2, channel Chromium, headed:false, viewport1440×1024, deviceScaleFactor1, on macOS.
The owned profiles are removed after the test. No user Chrome profile was used.

Earlier runs found an ambiguous Database label, a shortcut badge included in the button name and
a test trying to navigate the tab Chrome closes on reload. Those are corrected. Exact same-page
screenshots also occasionally differed by19 pixels around rounded/shadow edges after a repaint;
the isolation check now verifies actual computed styles/bounds rather than asserting raster
determinism. The separate source comparison still counts every differing pixel, including noise.

After the full suite, non-PDF attachments were corrected to show their actual extension instead
of a PDF icon, and the OFL was included in the build. Final extension typecheck/build and the native
editor test pass (2.4s); `licenses/Inter-Tight-OFL.txt` is present in the output. No manifest
version/key/permissions/action, Worker or deployment change.
No three-client-theme injection, new annotation engine, full S-2/S-3/S-6/S-8 or real send acceptance
is claimed by this slice. CPU, IPv6, CI and the separate capture collector gate remain unchanged.

## Source assets and reproducibility

- Figma file/node and metadata: [current source record](../PIXEL-PARITY.md).
- Icons are the returned SVG assets, imported as files with inlining disabled. Root SVG dimensions
  are retained; the separator is rotated inside a zero-width wrapper as in the source layout.
- The static sample image is the clipped export of image-only node2:17571 (388×447), placed at
  x330,y290. The other sample image is the returned raw attachment image. Neither is a full-screen
  implementation shortcut. Original uploads/download URLs are not runtime dependencies.
- Inter Tight400/500 were downloaded from Google Fonts' `intertight/v9` distribution on2026-12-09.
  The OFL is in `apps/extension/public/licenses/Inter-Tight-OFL.txt`; [asset hashes](asset-hashes.json).
- The reusable component takes its media, destination schema, reporter, draft and send callbacks
  as props. The isolated preview supplies demonstration data in `entrypoints/editor/main.tsx`.

Rebuild with `pnpm --filter @chirp/extension build`, load the v2 unpacked build, and open its
`chrome-extension://<extension-id>/editor.html` in a tab. Automated verification:
`pnpm exec playwright test tests/e2e/editor.spec.ts`. It writes a real PNG and asset audit under
ignored `test-results/`. Run `pnpm pixel-diff <source.png> <actual.png> <new-directory>` for the exact
comparison. Keep the complete failure result; do not turn it into a passing threshold check.

Next connect real captured media/durable draft/session/schema/send state to this component, then
implement annotation tools and verify actual in-page behavior on client themes with the required
permission review. Continue fidelity work against the recorded differences.
