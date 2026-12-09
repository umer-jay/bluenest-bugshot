# Approved editable Figma reference — 2026-12-10

[Open the separate aligned frame](https://www.figma.com/design/wDPf3PQbym860jK1TwrA6s/BlueNest-Bug-Reporter?node-id=44-14).
[Original frame](https://www.figma.com/design/wDPf3PQbym860jK1TwrA6s/BlueNest-Bug-Reporter?node-id=2-17532) remains intact.
Umer approved the exact separate-frame proposal on2026-12-10; this is a semantic reference, not a
waiver of remaining rendering differences.

![New editable aligned frame exported at its native1440×1024 size.](aligned-reference.png)

## What changed

The clone uses Reported by/Assignee, defaults Priority to Medium, displays the chosen database and
project, makes Reported by automatic, and hides Phase2 Copy while Create card fills the252px action
row. The source font, assets, native1440×1024 frame, radii, shadows, media and other styles remain.
The longer Reported by label uses the available83px label/gap space while its value stays at x83
within its row; the initial clone needed that one targeted layout correction.

107 editable layers:54 frames,2 rectangles,10 instances,19 vectors,1 ellipse,4 lines and17 text
nodes. Every text run uses Inter Tight. Three discrete image-filled content slots retain original
hashes/dimensions; no full-interface image is inserted. Existing source auto-layout/bindings/assets
are reused; component search finds no published Create card match, so the source button is reused.
[Creation IDs, source→clone map and structure](creation-audit.json).

## Font setup and original preservation

The first canonical font-load attempt failed before cloning: the MCP service did not have Inter
Tight among its8,927 available faces. The actual account upload UI supports personal fonts, so the
existing OFL Regular/Medium TTFs were uploaded there. Both exact faces then load through MCP;
no font substitution, desktop installation or plan/billing change. [Font manifest](font-setup.json),
[bundled licence](../../../apps/extension/public/licenses/Inter-Tight-OFL.txt),
[Figma’s documented account-upload route](https://help.figma.com/hc/en-us/articles/360039956894-Add-a-font-to-Figma).
The account setting is used because locally installed fonts are not available to remote MCP.

The original tree snapshot is unchanged. The fresh original export also matches the prior source
at every RGBA sample:0 changed pixels/[preservation report](original-preservation/report.json).
Font availability failure was reported to Figma; source family/weights were retained throughout.
No paid or production change, new extension permission, deployment or capture/send change.

## Exact comparisons

Both references are retained, with no masks, tolerance, scaling or excluded controls:

- [Original vs rebuilt implementation](original-comparison/report.json):18,967 pixels differ,
  absolute channel error3,115,204. This still includes approved semantic differences.
- [Aligned vs rebuilt implementation](aligned-comparison/report.json):17,430 pixels differ,
  absolute channel error374,583. The reference now expresses the approved content; its renderer
  differences are still fully counted. Exact matching is still failed.

The actual implementation screenshot is the already verified native build at6d35fdd; no product
code changes are needed to create this reference. Existing238 checks and native CSS follow-up2
remain applicable; no redundant tests added for external design edits. The composition was checked
once, then its reporter row corrected and checked once more. Only the final corrected export is
used in the new comparison. Both source images are native-size exports, never implementation assets.

The browser account tab is closed after uploading fonts; retained login stays available. The next
matching work uses the aligned reference while preserving and reporting the original comparison.
A concrete button-origin/inset/paint difference is being checked separately; no exact pass is claimed.
