# Current internal staging review candidate — 2026-12-10

Pinned source **0419537b3ee6e080740e73e5a86ba0cc6dec8fdf**, including current Slack setup/toggle
wiring (inactive), bounded screenshot overlap and disconnected-upload regression. Source CI
[48508825045](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48508825045) passes full327
checks (47root/115extension/142Worker/23native), types/build/template dry-run. [Recorded status](hosted.json).
Candidate is internal review, not release approval, distribution or deployment.

Local ZIP: `dist/staging-review/0419537b3ee6/chirp-staging-review.zip`
48 files /733,537bytes. [Inventory](inventory.json), [SHA256SUMS](SHA256SUMS).
SHA256 `346350d5cea3cd74b789ba1c676319e1992e7641486248660cceeca740fd2b26`.
[Old a8ce8ce candidate/evidence](../review-a8ce8ce-2026-12-10/README.md) and earlier archives preserved.
The ZIP stays local/ignored; a fresh clone can run the guarded packager against committed inputs.

[Fresh guarded build](build.txt) checks clean tracked/untracked runtime inputs and stable HEAD,
approved manifest/version/key/host grants, fixed ZIP metadata and every member round trip.
[Exact extracted install](install.json) checks archive checksum and all48extracted member hashes,
loads native Chromium with a disposable profile, checks expected ID, reloads worker, invokes actual
native toolbar and verifies disconnected in-page heading→Open Settings→enabled Connect button/
overlay removal/worker response. Zero provider requests/errors; browser/server/profile/extracted
files closed/removed. Retained staging profile/login/drafts untouched. No authentication attempted.

![Actual extracted candidate opened through native toolbar.](disconnected-toolbar.png)

## Review locally

Unzip into a folder kept in place; use Load unpacked in an isolated Chrome profile with Developer
mode, selecting manifest.json's directory. Verify `shasum -a256 -c SHA256SUMS` in the ZIP directory.
Follow [onboarding](../../ONBOARDING.md#current-v2-staging-in-page-flow). Same extension ID/version
as team v1: keep isolated profile. Rebuild with `python3 scripts/package-staging.py`; independently
check that exact output with `node scripts/review-install.mjs dist/staging-review/<source-prefix>`.
This helper verifies inventory/checksum first and refuses directories outside the pinned review path.

Version1.6.0/key/approved grants unchanged; diagnostic pages remain in staging and font license is
included. Not exhaustive secret scanning/toolchain attestation, independent teammate onboarding,
Store/private-beta distribution or finalized product. No new permission/billing/Worker/collector/
Figma changes. Strict16,913 pixels, broader speed/input-history/live Slack/beta/release stay open.
