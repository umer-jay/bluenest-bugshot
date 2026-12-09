# Separate screenshot outputs — 2026-12-09

Implemented, deployed as e3255be8 and [verified with a real two-image receipt](staging/DUAL-OUTPUT-LIVE.md).
Both downloaded image hashes match exactly; privacy checks pass. CPU reliability remains open.
[Evidence](dual-output-evidence.json) · [Deployment review](staging/DUAL-OUTPUT-DEPLOYMENT.md)

The Notion body uses the annotated/cropped PNG. Its separate `screenshot.png` attachment uses the
full captured image without drawing annotations. Privacy pixelation is applied to both images.
When no pixelation exists, the attachment preserves the exact original captured PNG bytes. Cropping
affects the annotated image only; the editor and Notion page explain that the attachment is full-size.
Raw source pixels and editable history remain local for undo; the JSON sent to the Worker contains
neither the original source Blob nor the annotation document.

![Actual native editor before sending, including the full-capture attachment notice. Session and staging HTTP are synthetic.](case-study/assets/2026-12-09-dual-output-editor.png)

![Full original attachment with privacy pixelation and no drawing annotations.](case-study/assets/2026-12-09-dual-output-original-protected.png)

## Contract and persistence

- Transport version2 requires distinct annotated/original asset IDs and explicit original privacy
  metadata. The existing version1 schema remains strict and accepted for old saved/frozen requests.
- `GET /v1/proof/outputs` advertises version2 support under the same identity/workspace gates. The
  old config response is unchanged. The client checks support before capture and before any upload;
  an older/rolled-back Worker cannot silently receive a partial two-image report.
- Each completed edit saves both PNGs and the current crop/shape history atomically under the shared
  report revision. Source dimensions, output dimensions, PNG headers, size and privacy-state flag
  are checked. Zero-area pixelation/crop gestures are discarded. No IndexedDB migration is needed.
- Editable version1 drafts upgrade when reopened. Frozen version1 drafts keep their original
  payload and retry behavior. No already-uploaded asset is rewritten to introduce another role.
- First send freezes both references and Blobs. Uploads run sequentially, each with verified byte
  count and digest. A failure on the second upload keeps both outputs and fields for the same-ID retry.
- The Worker checks ownership, Chirp ID, length, expiry and Notion upload UUID for both references
  before page creation. Its request hash binds both roles and privacy metadata. The existing lease,
  receipt and uncertain-create reconciliation path remains; no D1 migration or new storage binding.

The protected original is rendered from the raw local source using only the current privacy masks,
in full-image coordinates. Redactions outside the annotated crop remain applied in the attachment.
It contains no arrows, text, other drawing marks, hidden layers or recoverable source metadata.

## Verification and limits

`pnpm check` passes **107 checks** plus types/builds:16 root,33 extension,55 actual workerd/D1 and3
native Chromium checks. Full native suite9.6s, screenshot flow6.6s. Final zero-area-mask guard rerun
passes7.2s; final crop-hidden-redaction assertion passes7.8s. Native worker/page console errors are empty. Provider/session responses are synthetic.

The native test verifies original captured bytes are unchanged before pixelation, then verifies
the protected original changes only inside its privacy rectangle. The annotated output is792×562;
the original stays1100×780. Both uploads exactly match their saved byte hashes across3 send attempts
(6 PUTs): an original-upload503, a subsequent uncertain-create503, and extension reload/retry.
The raw original is never forwarded after pixelation. A legacy draft upgrades, stale edits are
refused, double submission stays blocked, and both output references/request bodies remain stable.

Worker tests independently verify the body image and screenshot attachment resolve to distinct
Notion file IDs with the correct bytes, missing/expired/foreign originals are refused, changed roles
are rejected, and ambiguous create retries reconcile to one provider page creation. Legacy tests
still pass. The live diagnostic helper can privately dump the protected original and both digests.

Company-config Wrangler dry-run passes825.62 KiB/132.33 KiB gzip. No remote mutation occurred.
Exact source-size Figma review still differs by21,339/1,474,560 pixels; its reference/actual hashes
match the [previous recorded comparison](design/annotation-review-2026-12-09/report.json). No masks,
resizing or tolerance; no1:1 pass. The dynamic attachment notice has no supplied Figma source frame.

The two-image contract is verified live on the owned fixture under the linked conditions. General fields/
files/destinations, in-page/client capture, DPI/zoom/performance, GitHub CI and full recovery/beta gates
remain open. Native IPv6 and Workers Free CPU remain unresolved; the measured PUT/PUT/POST CPU is10/7/21ms, with send above the project budget.
The approved staging deployment changed the Worker code; no permission, version, identity,
auth-secret, paid-plan or R2 change was made.
