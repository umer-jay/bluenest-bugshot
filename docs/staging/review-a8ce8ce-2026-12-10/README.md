# Current staging review candidate — 2026-12-10

Pinned extension source: **a8ce8cebedeca413a8ceb509550e9409ae55ac41**, including the corrected picker
hint. [Hosted full250/types/build/dry-run](hosted.json) passes:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48487726516 .
This is a review candidate, not distribution, release approval or deployment.

Local ZIP: `dist/staging-review/a8ce8cebedec/chirp-staging-review.zip`
49 files / 730,435 bytes. [Inventory](inventory.json), [SHA256SUMS](SHA256SUMS).
SHA-256: `c1ea66fee5fd2a259c9866f3c79f54cbbf8eb10fecf3770c7ce5018307555d5f`.
Older6e68fc3/8f988c4 archives remain pinned history; use this candidate for current review.

[Guarded packager build](build.txt) verifies clean runtime inputs, builds, rechecks source/HEAD and
round-trips each ZIP member. [Actual extracted native check](install.txt) loads this exact archive
in a disposable Chromium profile and verifies expected ID, toolbar activation on an owned synthetic
page, disconnected in-page heading, Open Settings navigation and overlay removal. Settings Connect
is enabled and the real worker responds. Zero provider requests/console errors; no sign-in/card.
Browser/server close and temporary extracted profile is removed. Retained staging profile untouched.

![Actual extracted candidate’s disconnected toolbar flow.](disconnected-toolbar.png)

## Review locally

Unzip the archive, keep its extracted folder in place, then use Load unpacked in an isolated Chrome
profile with Developer mode. Select the folder containing manifest.json. Verify SHA256SUMS from
the ZIP directory (`shasum -a256 -c SHA256SUMS`). Follow [current onboarding](../../ONBOARDING.md#current-v2-staging-in-page-flow).
It uses the same extension ID/version as team v1, so retain a separate profile. To rebuild another
committed runtime source, run `python3 scripts/package-staging.py`; its JSON gives the new directory.

Version1.6.0/key/approved grants unchanged. Diagnostic pages remain in staging; font license included.
This is not full environment attestation, exhaustive secret scanning or independently observed
teammate onboarding. No permissions/billing/Worker/collector/reference/publication changes.
Strict Figma16,913 pixels, full-flow speed, Slack integration, broader client/teammate beta, legacy
relay fault and intermittent close/region/cancel reliability remain open despite current hosted green.
