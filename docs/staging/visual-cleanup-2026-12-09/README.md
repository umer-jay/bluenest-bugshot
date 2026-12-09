# Visual cleanup and actual date/file flow — 2026-12-09

This checkpoint continues visual refinement, then verifies the real capture→edit→Notion path.
**Raw Figma parity remains failed**; it is not a release or complete beta acceptance.

## Visual change and strict result

Official MCP refreshed2:17532 and inspected PDF, caret, calendar and remove-control renders using
session0731c9a1-5229-4a4b-89fc-4a811eb501a0. Reference remains the exact1440×1024 export with SHA256
2901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a. No design node edited.

Only the PDF/remove source PNG samples were selected at DPR1; both reduce changed pixels and
channel error. Original SVGs remain for dense screens at24px. Calendar PNG worsened both measures;
caret made no changed-pixel improvement. Both stay SVG. No text/control/screen flattening or hiding.
[Audit](source-audit.json), [independent icon experiments](icon-experiments.json).

Final rebuilt review: **19,754 /1,474,560 changed pixels**, channel error3,118,724. Previous19,935/
3,144,829. [Raw report](static-comparison/report.json), [diff](static-comparison/diff.png),
[overlay](static-comparison/overlay.png), [native-size comparison](static-comparison/index.html).
No masks, tolerance, excluded controls or resized reference. CLI exits1 for mismatch.

This comparison uses the query-free review fixture, not the live screenshot below. Approved
Reported by/Assignee, Medium, destination content and Phase2 Copy differences remain. Font/effect/
thumbnail/caret/control rendering differences also remain; not all residuals are intentional or
proved unavoidable. The prior [visual investigation](../../design/fidelity-priority-2026-12-09/README.md)
retains that distinction. The original design was not altered to fit the app.

## Real connected verification

The actual retained-login staging toolbar captured an owned synthetic page. The unmapped source
was explicitly selected, with no shared mapping created. Title/description, Medium, self-assignee,
Deadline2026-12-12, PNG and PDF attachments survived Escape/close and reopening. Empty date focus
uses native editable segments. Reopened48×48 thumbnail displays separately from original512×192
PNG bytes. Field metadata finished loading before the screenshot; no seeded auth or new consent.

![Actual connected editor after reopening the date, member and both files.](editor.png)

Created [one owned staging card](https://app.notion.com/p/431d8c3ba71581f29f32ea9786f0e503).
Independent filtered query confirms exactly1 Chirp ID in Destination B with the exact title,
Medium, Deadline, member Assignee/Reported by and sanitized source URL. Both screenshot roles and
the extra original PNG/PDF were downloaded independently without a provider bearer in the download
request; all byte lengths and SHA256 values match. No annotation was added in this send.

| Download | Bytes | Exact match |
|---|---:|---|
| Screenshot |219,670|Yes|
| Protected original |219,670|Yes|
| visual-original.png |62,009|Yes; original512×192 file, not the48×48 thumbnail|
| visual-notes.pdf |597|Yes|

[Evidence](evidence.json), [independent fields/hashes](verified.json). All19 prior saved report
summaries stayed unchanged;0 browser errors. Source host removed after success, browser/server
stopped. Private login, synthetic drafts/files and owned Notion receipt retained. The verifier now
accepts optional expected title/deadline/files and requires each expected download role exactly once.
No generic guest, normal-networking, client-theme, CPU/quota or PDF-viewer acceptance is claimed.

## Checks and scope

229 checks pass:39 root,77 extension,103 Worker,10 native Chromium, plus types/builds. Native editor
regression now checks dense-screen PDF vector source and24px sizing, alongside cursor/date/focus/
attachments/reload behavior. Live helper and independent verifier pass syntax checks and actual run.
No Worker deployment, new permission, production, paid plan, key or version change. No collector
integration; its research acceptance is still Inconclusive. Broader themes/context/privacy/timing/
network/recovery/CI/beta and Slack remain separate work. Exact Figma acceptance is not waived.

Repository and Notion case study updated with the actual connected screenshot and verified outcome.
