# Figma design previews

**Current access,2026-12-09:** official Figma MCP now reads the source file. Metadata and detailed
context confirm1440×1024 source dimensions, Inter Tight fonts and1153×679 editor. The older
1280×910 previews below were scaled. See [current parity/access record](PIXEL-PARITY.md),
[fresh native export](figma-editor-mcp-2026-12-09.png) and
[layer metadata](editor-metadata-2026-12-09.xml). The first isolated shell/composer now exists: [actual UI and pixel report](editor-review-2026-12-09/README.md). Real controller/in-page integration and strict fidelity remain open.

Recovered2026-12-08 from the actual BlueNest Bug Reporter frame-preview endpoints in the user's
browser session. These are source-rendered previews, not generated reconstructions.

| Screen | Figma node | Saved preview |
|---|---|---|
| Screenshot and annotation toolbar | 2:17532 | [Screenshot](figma-screenshot.png) |
| Video filmstrip and attachment drop zone | 2:17667 | [Video/drop zone](figma-video-dropzone.png) |
| Video filmstrip and attached files | 2:18903 | [Video/attachments](figma-video-attachments.png) |

[File](https://www.figma.com/design/wDPf3PQbym860jK1TwrA6s/BlueNest-Bug-Reporter?node-id=2-17532).
All saved images are1280×910. The browser exported the already-rendered pixels to PNG at their
natural size; no visual edits or invented elements. CDN output capped dimensions at1280; a1920
request was rejected. No expiring signed CDN URLs or login/session credentials are retained here.

The supplied link first showed sign-in, then reached the editor shell, but both editor and prototype
stayed on Loading. The node-specific `/thumbnail` route with `in-better-link-exp=true` supplied real
previews despite that. Thus visual reference recovery succeeded; editable layer names, fonts,
variables, measurements and interactions have not been fully crawled/verified. No Figma MCP tools
were connected in this session. Original design was not edited.

The common layout is a rounded light in-page editor, close button at top left, large media area,
and a narrow right composer. Screenshot tools sit in a floating bottom toolbar. Video uses a play
button and trim filmstrip with yellow handles. The composer includes destination/Change, title,
description, files/drop zone, project, priority, deadline and people, with Copy for agent/Create card.

The source's Owner/For fields are historical: the frozen SPEC/D20 requires automatic Reported by
from OAuth and the Assignee People field. Follow that settled behavior while implementing the
visual design. Previews are not a new spec sign-off or permission to copy obsolete field semantics.


## Implementation handoff after preview review

Reviewed 2026-12-08. This refines the implementation plan within the frozen SPEC; it adds no
feature or phase. The three previews are states of one editor, rather than three separate screens.

| Slice | Build from the previews | Verification before moving on |
|---|---|---|
| Phase 1: shared shell | Style-isolated in-page overlay, close control, large left media area and right composer; replace the temporary toolbar preview as the product entry flow | Compare the implemented layout with the screenshot reference; test open/close/Esc and style isolation on at least three client Shopify themes (S-2.1) |
| Phase 1: screenshot tools | Floating annotation toolbar in the media area; region/visible/full-page capture and the complete tool set from S-3 | Real capture/zoom/retina, undo/redo and irreversible pixelation checks; original and annotated outputs verified (S-3) |
| Phase 1: shared composer | Destination/Change, editable database fields, empty attachment drop zone and attached-file/remove states; reuse these states for later video | Required/default fields, database switching, attachment add/remove, keyboard submit and Slack toggle checks (S-6.1–3, S-6.5) |
| Phase 1: send states | Loading/sending, recoverable error/Retry, restored draft and sent confirmation, even though these states are absent from the recovered previews | Failed send and close/reopen preserve media/annotations/fields/context; double submit creates one card (S-6.5/S-8) |
| Phase 3: video controls | Plug playback and yellow-handled trim filmstrip into the same media area, retaining the composer and attachment states | Navigation/lifecycle, optional microphone, trim range, seekable output and large upload checks (S-4/S-8) |

Start Phase 1 with the shell/composer visual review, then integrate screenshot editing and real send
states in small slices. Settings/OAuth and destination mapping remain part of Phase 1; Phase 0's
minimal real-send proof remains its own prerequisite. Copy for agent is delivered in Phase 2 as
already planned, not as an inert button claiming to work in Phase 1.

Use automatic Reported by and editable Assignee, as required by SPEC/D20, instead of copying the
historical Owner/For labels. Exact fonts, spacing, colors, responsive rules and interaction details
remain unverified from the editable file. Treat preview-based styling as provisional and compare
again when full Figma access works; do not describe it as an exact token or pixel match.
