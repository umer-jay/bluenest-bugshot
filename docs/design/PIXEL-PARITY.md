# Figma pixel parity requirement — 2026-12-09

Umer requires1:1 Figma matching with pixel diffs. This replaces the earlier provisional visual-only
review criterion. The editor is implemented; strict pixel parity has not passed.

## Latest attachment slice — 2026-12-09

[Fresh official MCP reference and durable file review](attachments-review-2026-12-09/README.md):161
checks/types/builds pass. Strict complete-frame diff21,194 pixels (1.437310%), error3,245,210. No
masks/resizing/tolerance or1:1 acceptance. Two-pixel variation versus preceding rendering is not an
accepted improvement. Existing attachment assets/components reused; filled saved-file screenshot is
separate native functional evidence with synthetic session/provider. No CSS/assets/fonts changed.

## Latest destination slice — 2026-12-09

[Official MCP refresh and native selection review](destination-review-2026-12-09/README.md):145
checks/types/builds pass. Final full-frame diff21,196 pixels (1.437446%), absolute channel error
3,245,240; source-size actual hash matches the preceding review. No masks/resizing/tolerance or1:1
pass. Existing picker/components/assets reused; selected saved-editor screenshot is functional,
synthetic-provider evidence. No CSS or asset changes.

## Latest field slice — 2026-12-09

[Fresh official MCP source and native field review](fields-review-2026-12-09/README.md):135 local
checks/types/builds pass. Query-free demo is unchanged; strict full-frame comparison still fails at
21,196 pixels (1.437446%), absolute channel error3,245,240. No masks/rescale/tolerance or1:1 pass.
Filled saved-editor screenshot is functional evidence with a synthetic session/provider.

## Latest audit — 2026-12-09

[Official MCP refresh, rebuilt native render and complete strict evidence](fidelity-review-2026-12-09/README.md).
Source hash unchanged. Geometry agrees; grayscale font smoothing improves text rendering modestly.
All107 checks/types/builds pass. Strict gate still fails:21,196 pixels (1.437446%), absolute channel
error3,245,240. Approved spec changes and unrelated font/shadow/asset/control rendering differences
remain included. No1:1 claim. Older entries below record their checkpoint, not current implementation status.

## Current implementation review — 2026-12-09

[First actual editor render, behavior checks and full pixel evidence](editor-review-2026-12-09/README.md).
All89 local checks pass. Strict full-frame comparison still fails with21,341 differing pixels
(1.447279%). No1:1 claim. Umer explicitly chose the approved spec and asked to record the historical
Owner/For, priority and Copy-for-agent differences; this does not excuse unrelated rendering errors.
Source, actual, diff/overlay and exact report are preserved. Real capture/send/durable-draft/drawing
and in-page entry integration remain open; production toolbar still opens the separate proof.

## Current access — verified 2026-12-09

Figma MCP is now callable in this runtime. Created a file session and successfully retrieved
metadata, detailed design context (with screenshot) and a native-size screenshot for node2:17532.
The access blocker below is historical and resolved. No UI implementation or parity pass yet.

The actual frame is1440×1024, not the1280×910 historical preview. Shared editor frame2:17534 is
1153×679 at135,174; media869×679 and composer284×679. Typeface is Inter Tight Regular/Medium.
The source still has Owner/For, empty Priority and Copy for agent: D20/Medium default/Phase2
conflicts remain explicit. Do not claim a literal whole-frame match while silently changing these.
Metadata archive: [editor-metadata-2026-12-09.xml](editor-metadata-2026-12-09.xml).
Fresh export: [figma-editor-mcp-2026-12-09.png](figma-editor-mcp-2026-12-09.png).
Verified1440×1024/8-bit PNG; SHA256
`2901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a`.
File-version identifier was not returned; this pins the downloaded export/date/node, not a version ID.

## MCP setup follow-up — 2026-12-09

At Umer’s explicit request, registered the official remote Figma MCP server with
`codex mcp add figma --url https://mcp.figma.com/mcp`. OAuth completed successfully. A subsequent
CLI read verifies enabled:true and auth_status:o_auth at that URL. Credentials are managed by
Codex outside this repository; no tokens/config secrets are committed.

The current running turn still exposes zero Figma tool methods. Authentication/configuration is
verified, but file-level design-context/screenshot access is not yet verified here. Do not claim
MCP design data was fetched or proceed as though pixel parity is proved. Next load the configured
MCP tools into the runtime and fetch the actual project node. The earlier plugin-install path below
is historical and remained incomplete; the successful setup used the official MCP directly.
Source: [Figma remote server guide](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/).

## Earlier design access checkpoint (before official MCP setup)

At this earlier checkpoint, no Figma tools were callable and `codex mcp list --json` returned an empty list.
The plugin directory reports the Figma plugin not installed. An install/connect request was opened;
its result says user_confirmed:true but completed:false. Do not describe that as an authenticated
MCP connection. The browser editor now loads the file, unlike the earlier stalled attempt; this
alone does not provide MCP design context/assets/variables.

## Required comparison workflow

1. Once connected, use Figma MCP on file wDPf3PQbym860jK1TwrA6s, screenshot node2:17532 first.
   Fetch current design context/metadata, exact frame dimensions, typography/variables, assets and
   a fresh screenshot/export. Confirm current design before relying on earlier thumbnails.
2. Pin that source node/export, version/date and SHA256 as an immutable baseline. Keep the existing
   recovered previews as history; never overwrite or substitute them with a browser render.
3. Use the same frame viewport, device scale, fonts, assets and deterministic content when rendering
   the actual reusable UI. Do not use a full-frame screenshot as the implementation.
4. Compare full-frame decoded RGBA pixels. Record exact changed-pixel count/percentage, absolute
   channel error, side-by-side/overlay and highlighted diff artifacts. Do not silently resize,
   crop, blur, mask text/assets or increase tolerances to manufacture a pass.
5. Iterate the implementation against those artifacts. The strict1:1 gate is zero differing pixels.
   Report remaining differences, including any font-rasterization/environment limits, instead of
   claiming1:1 or quietly relaxing the gate. A partial shell can be reviewable without being accepted.
6. Verify current labels/controls against frozen SPEC/D20. If the latest source still conflicts with
   Reported by/Assignee or phased features, flag the exact conflict explicitly before final acceptance;
   do not silently copy obsolete semantics or conceal the resulting pixel differences.
7. Commit each completed step and publish real implementation/diff screenshots in the living case
   study, clearly distinguished from reference images. Production capture/send integration and
   permissions retain their separate checks; no new manifest grants are authorized by visual work.

## Earlier recovered exports (history only)

All three are1280×910 source-rendered previews. A fresh MCP baseline is still pending.

| File | SHA256 |
|---|---|
| figma-screenshot.png | `d19e698733efe0726849368ca1059c36c074805987baab25d383712c0a8da209` |
| figma-video-dropzone.png | `b02cb27dcbeb74ee7b835dd94a2ca0c95bcbe58f3acfd515b57f409a997b8133` |
| figma-video-attachments.png | `25ebbe68bb705f75474405069cc9fd2a7958f270c7918e4883137ffe0b64ea80` |

## Runtime check and strict comparison tooling — 2026-12-09

CLI still confirms `figma` enabled with OAuth. The actual session resource probe returns
`unknown MCP server 'figma' for the selected environment`, and its tool registry has zero Figma
methods. There is no callable MCP reload operation here. Authentication succeeded; runtime loading
and design-file access remain blocked. Reload the host MCP connection before the design pull.
No frontend implementation or parity acceptance has happened.

The comparison tool is ready:

```sh
pnpm pixel-diff reference.png actual.png /absolute/path/to/new-output-directory
```

It checks every decoded RGBA sample (including alpha), emits source copies/hashes, exact mismatch
count/percentage and channel errors, magenta-on-black diff, 50% sample overlay, report.json and an
HTML side-by-side at natural size. It refuses unequal dimensions, existing output directories,
malformed images and 16-bit channels (rather than silently losing precision). Exit codes: 0 exact,
1 different, 2 input/tool failure. No perceptual threshold, antialias exclusion or optional mask.
PNG color-profile metadata is not a pixel sample; the check compares decoded samples without a
display color-management transform. Pin the same export/render color space before acceptance.

Five focused tests check encoding-independent equality, a one-level/single-pixel change, alpha,
size mismatch and invalid input. The historical screenshot compared with itself produces zero
differences; screenshot versus video reference produces differences and exit 1. These are tool
controls, **not implementation-versus-Figma evidence**. Temporary control artifacts stay outside
git and are not published as screenshots of the frontend.
