# Attachment preview URL lifetime — 2026-12-10

Hosted2c2c0e4 passes all248 checks/dry-run; failure-only upload produces zero artifacts on success.
[Exact previous hosted head/job](previous-hosted.json):
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48471375370
This does not resolve the earlier intermittent cancellation/navigation/missing-resource failures.

Source review found a testable attachment URL lifetime hazard. After a failed send, SavedEditor
reloads attachment File objects from storage, while the same keyed AttachmentTile remains mounted.
The old effect releases its original/thumbnail URLs before its replacement state has updated the
image's src. The native instrument records only whether a URL is still referenced, never blob IDs;
original revokeObjectURL calls are forwarded untouched. [Before fix](before.txt) fails because a
released URL is still referenced by the displayed image after the failed-send transition.

The earlier [project-change probe](project-probe.txt) reached no releases: changing project keeps
File objects stable, so that first test assumption did not exercise replacement. It is not described
as a product failure. The failed-send fixture supplies the actual replacement transition instead.

The fix detaches the displayed old owned src before releasing URLs and removes the decoder's src
attribute rather than assigning an empty URL. Existing active/stale-effect guard, thumbnail sampling,
URL cleanup, File/blob upload source, privacy pixels and normal rendering remain unchanged. No cache,
error suppression, delay, permission or auth changes. Native regression checks references are gone
before releases, attachment descriptors unchanged, then continues existing exact upload/privacy/
receipt/duplicate assertions. No blob IDs/credentials are saved in evidence.

This is a reproduced lifecycle hazard, **not a verified cause of the earlier hosted ERR_FILE_NOT_FOUND**;
that run had no resource location/artifact. Diagnostics remain enabled for an actual failing run.
No Figma source/reference change or strict-parity claim; last aligned16,913/speed gates remain open.
## Validation and remaining failure

[Final full-check log](check.txt): typecheck/build and all231 unit tests pass;16 of17 native tests
pass, including the extended exact upload/privacy/same-card proof and preview release assertion.
The full check **fails** on the first DPR1/zoom1 region pixel comparison. No full248 pass is claimed.
[Region failure diagnostics](region-failure-diagnostics.json) are retained. This code path creates no
AttachmentTile; it is a separate capture/baseline failure to investigate, not ignored or rerun away.
The other region cases and all cancellation/navigation/identity checks pass in this sample.

![Actual credential-free attachment fixture used for failed-send file replacement.](native-fixture.png)

This picture illustrates the fixture before sending; the lifecycle invariant after failure is proven
by assertions/log, not by a fabricated screenshot of an instantaneous cleanup. File descriptors and
all existing screenshot/privacy/upload hashes remain asserted. No live Notion/profile or Figma state.
 No live profile/card/deploy/paid/production/version/
collector changes; fresh credential-free fixture only.

Compilation caught two test/cleanup typing issues (nullable src and missing DOM iterable support);
they were corrected before the final full check. No failing compile was treated as validation.
