# Independent region reference before overlay — 2026-12-10

The [raw preceding failure](../screenshot-overlap-2026-12-10/region-reference-failure/region-comparison/comparison.json)
has exactly matched800x514 dimensions but every expected pixel differs: the supposed independent
reference contains the capture picker while actual crop contains clear source. The oracle was taken
with captureVisibleTab immediately after closing its preparatory permission-grant picker. Host DOM
removal did not establish a fresh composited source frame. This sample cannot prove a crop defect.
Both raw inputs are preserved; no mask/tolerance/retry-to-green or image alteration.

Region cases now take an independent CDP surface screenshot before the first overlay opens. The
actual capture still uses native toolbar/activeTab, selection, extension crop and saved draft; exact
size and every pixel are compared. No production/geometry/rendering change. CDP session detaches in
finally; test context/server cleanup remains. No sleeps, pixel rescale or assertion relaxation.

## Initial attempt and zoom correction

The first independent reference used Playwright screenshot scale device. [Initial result](cdp-zoom-initial.txt)
passes DPR1 but fails both zoom1.25 cases because its viewport clipping rounds CSS dimensions:
reference1280x820 versus the actual native surface1600x1026. [Raw initial comparisons](cdp-initial/)
remain. Inspection of the pinned Playwright Chromium screenshot implementation showed its clip
construction. The final reference calls Page.captureScreenshot fromSurface true/captureBeyondViewport
false with **no clip**, retaining the complete actual device surface. No upscaling or tolerance.

[Four affected exact region cases](native.txt) pass8.9s, including DPR1/2,zoom1/1.25 and scrollbar
gutter. [Fresh native source reference](independent-source.png) is1600x1026 and contains no overlay.
[Workspace types](types.txt) and [all23 native cases](native-all.txt) pass; native run1.1minute.
Production sources are unchanged from the preceding303-unit/build pass; no new whole-check command
pass is claimed. The first failed run and intermediate zoom-size failure remain available.

![Actual independent source surface before opening Chirp, DPR2/zoom1.25.](independent-source.png)

This corrects the observed contaminated test oracle. It does not establish the causes of historical
Close/cancel input failures or every historical region failure, and does not alter strict Figma16,913.
No new provider card/login/deploy/permission/billing/version/collector change. Performance remains
18.34s whole unmapped flow in the latest individual sample, above15s.
