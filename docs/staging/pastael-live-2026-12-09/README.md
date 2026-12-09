# Pastael real-storefront check — 2026-12-09

Actual public [product page](https://pastael.co.uk/products/compressible-packing-cubes?variant=51117423788363), retained staging login, native extension action, desktop 1440×1024/DPR1. No auth seeding, Shopify/theme/cart/order writes, shared mapping, collector, new permission, deployment or billing change.

## Result and actual screenshots

All three modes capture, restore source scroll137 and exact inline styles, reopen after a real native service-worker stop, preserve fields/annotations/both saved image hashes, and send to owned staging Destination B. All 24 existing report summaries remain unchanged. No extension-origin errors; the site logs two separate errors (blocked third-party frame/CSP and resource403). Closing Chirp leaves the gallery button clickable; this is not a full storefront regression.

| Mode | Raw capture | Saved output | Real staging card |
|---|---|---|---|
| Visible | 1440×1024 | Annotated/cropped1036×738; protected full1440×1024 | [Visible](https://app.notion.com/p/431d8c3ba71581a481a3d6557a4859aa) |
| Region | 864×615 | Both864×615 | [Region](https://app.notion.com/p/431d8c3ba7158168ab1bef441886c5db) |
| Full page | 1440×3972 | Both1440×3972 | [Full page](https://app.notion.com/p/431d8c3ba7158198a60de85afe4f7298) |

![Actual visible report after annotations, crop, pixelation and worker restart.](visible-editor.png)

Visible exercises rectangle, move, color, circle, arrow, line, pencil, text, undo/redo, nested crops and pixelation. Zero-area mask is refused and pixel blocks are checked. Protected original retains full extent without drawings; masked areas remain masked in both outputs. This narrow exercise does not accept all privacy/context gates.

![Actual region report.](region-editor.png)

![Actual full-page report.](fullPage-editor.png)

Full-page stitching reaches the footer, but the screenshot visibly includes repeated sticky product/header content between tiles. This is the existing fixed/sticky limitation, not seamless full-page acceptance. Lazy/animated content can change while capture scrolls. No independently timed dynamic-page pixel equality is claimed.

## Bug found and corrected

Pastael reserves a stable scrollbar gutter. The iframe's old 100% width became 1425px while captureVisibleTab and the viewport remained 1440px. This shifted the composer and misaligned region pointer coordinates. Viewport units 100vw/100vh now keep the iframe 1440×1024; the composer returns to x135/y174/1153×679. This proves geometry, not literal Figma pixel parity.

The classic 15px gutter fixture reproduces the old failure (expected 800px surface, actual 785px). After the fix, independent raw screenshot crops match every RGBA byte at DPR1/100% and DPR2/125%, including the gutter cases. The fixture explicitly disables Chrome's hidden-scrollbar default so it really reserves the gutter.

Worker recovery now uses ServiceWorker.stopWorker and observes stopped before reopening; a changed diagnostic execution-context marker confirms the native restart. The earlier Target.closeTarget event wait was not valid restart evidence. All-tools helper supports extension Frames and original Page fixtures.

## Verification and limits

Product fix: full 230-check/types/build pass; final capture suite 8 passes after adding the second gutter density case and stronger watchdog; original Page annotation regression passes. Added download verifier tests 42 root/types pass, giving 234 current checks across 42 root/77 extension/103 Worker/12 native. These are combined valid runs, not one full 234 run. Download verification status is recorded separately below.

Independent receipt queries require exactly one card, exact title/URL/Project/Medium/reporter/assignee and both native screenshot roles. Download verification requires each complete expected byte length and SHA256, with distinct annotated and protected-original expectations. Interrupted bodies are never accepted; strict nonoverlapping range reads validate Content-Range and total size before hash comparison. Both Node and a private curl diagnostic timed out against the Notion file host (including a 64KiB range with zero bytes received). File-byte verification remains open; the optional curl attempt is not part of the retained verifier. Metadata-only mode writes a separate receipt-verified.json and cannot emit the complete-file verified.json.

Earlier attempts remain private: a worker-event wait timed out before send; a developerPrivate reload callback stalled; a pre-fix three-mode run sent cards but is not accepted for region geometry. Corrected cards above are the accepted client-flow receipts. Historical cards/drafts/login are retained, not overwritten or deleted.

Screenshots and [sanitized run summary](summary.json) are from the corrected build. Signed file URLs, auth/profile, temporary upload headers and detailed annotation payloads remain ignored. General networking still uses the documented staging IPv4 diagnostic; no new CPU measurement. One storefront/desktop does not complete three-theme, context/privacy, timing, network, CI, recovery, Slack or beta acceptance. Research collector remains disabled. Static Figma baseline remains 19,754 changed pixels and unaccepted; no masks/tolerance/reference edits.

## Independent card metadata — passed; file bytes — open

Fresh provider queries find exactly one card for each Chirp ID. Exact fields/URL and both native
screenshot roles are validated, while signed file URLs remain only in memory. Separate public
receipts: [visible](visible-receipt-verified.json), [region](region-receipt-verified.json),
[full page](fullPage-receipt-verified.json). These files are metadata proof, not download proof.
No complete-file verified.json exists for this run. Node whole-body, strict range and private
curl diagnostics all failed at the signed-file host; no product resend or duplicate card was needed.
Both browser/source run and verification browsers closed normally; retained drafts/login stay local.

## Follow-up — file-byte blocker resolved

[All six full downloads now match](../download-verification-2026-12-09/README.md). The timeouts above
are the historical attempt; bounded smaller parallel ranges and retries resolve the final pair.
Sticky repetitions and Figma matching remain separate work.
