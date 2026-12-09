# Remaining rendering blocker — 2026-12-10

The download and sticky/full-page blockers are fixed and independently verified in the linked
[download evidence](../../staging/download-verification-2026-12-09/README.md) and
[once-only capture evidence](../../staging/sticky-full-page-2026-12-09/README.md).
This step continues the exact Figma comparison; it does not accept or waive it.

## Authoritative source and change

Official MCP session 4e99f296-2300-414b-b8a5-18dfc5c67fc4 reads the original 2:17532 and focused close,
toolbar and thumbnail nodes. Fresh 1440×1024 export decodes to the exact same RGBA SHA256 as the
previous source:ee3f83bac185e92a10963b3eb6a466b3ce433ba0112d57aa67b321a3b59c57ae. Encoded file hash
changed because export bytes differ; source pixels did not. No Figma edits or reference changes.

Source fonts are Inter Tight Medium, 20/14px, 20px leading, -.1px tracking and .2/.3 opacity. Read-only
paint inspection confirms the thumbnail's visible fill is the existing 792×310 source; the second
396×155 image returned with the subtree is not a second visible thumbnail fill. No wrong bitmap was
substituted. Exporting the entire attachment tile would include its remove control and was rejected
as an implementation asset. The actual thumbnail and controls stay dynamic/native DOM.

Chromium shadow sampling is now calibrated separately: close blur 3.5px and toolbar 3.9px preserve
source geometry and lower both exact changed count and absolute channel error. These are explicit
renderer compensation values, not source design values (source radius 4). Source assets/fonts and
all control/text semantics stay intact. [Read-only source audit](source-audit.json),
[actual visible asset slots/bounds](asset-bounds.json).

## Strict rebuilt result

![Actual native-size rebuilt editor; approved spec choices retained.](comparison/actual.png)

| Result | Changed pixels | Absolute channel error |
|---|---:|---:|
| Before |19,754|3,118,724|
| Rebuilt source |18,967|3,115,204|

[Raw report](comparison/report.json), [every changed pixel](comparison/diff.png),
[overlay](comparison/overlay.png), [native-size comparison](comparison/index.html).
The comparison covers every decoded 8-bit RGBA sample, with no masks, resizing, thresholds,
excluded controls or antialias tolerance. CLI exits 1. **Exact equality remains failed.**

Approved Reported by/Assignee, Medium, destination model and Phase2 Copy choices differ from the
unchanged historic frame. Native text/shadow/icon sampling, thumbnail rendering, the source's
static caret and functional Add attachments also differ. Not every residual is an approved
exception, and the experiments do not prove that every remaining mismatch is unavoidable.
The code change improves the gate; it does not resolve the full raw gate.

[Experiments](experiments.json) retain unchanged/worse alpha, text positioning, font weights/features,
editable-block rendering, thumbnail quality and shadow alternatives. Only the shadow combination
that improves both metrics is promoted; controls/text are not rasterized or hidden to lower the count.
Full captured media content retains its previously verified native source image, not a UI screenshot.

Full 238 checks/types/builds passed with the completed capture/download fixes. After this CSS-only
change, extension build and both native editor/proof regressions pass, including dense assets,
keyboard/date controls, original attachments, close/reopen and retry. No new behavior test mirrors
CSS values; final pixel evidence comes from the rebuilt extension's actual native test screenshot.
No browser errors, provider send, deployment, permissions, billing, version/key or production change.
All owned browsers close; login/drafts remain private.

## Reference consistency decision

Zero against the old frame is mathematically incompatible with the approved content choices.
The exact [separate-frame proposal](reference-alignment-proposal.md) is prepared for review; it
changes only those approved semantic choices and preserves the original. No Figma design edit has
been made. The user's choice is pending because earlier instructions authorized recording source
conflicts, not changing the reference. Even a consistent reference still needs rendering verification;
it cannot be called a pass just by replacing the comparison source.

No unrelated product feature work should advance while this user-prioritized gate remains open.
