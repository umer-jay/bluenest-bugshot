# Staging review bundle — 2026-12-10

A locally prepared ZIP makes the current build portable for review. It has not been distributed,
uploaded to a store, released or deployed. Source extension head: 6e68fc32a240; version/key/grants
unchanged. Generated ZIP stays in ignored dist; packaging script, exact inventory and evidence are
in Git. The current [source guard](../bundle-source-2026-12-10/README.md) rebuilds and checks clean runtime
inputs before packaging another head; this is not independent toolchain attestation.

Local archive: `dist/staging-review/6e68fc32a240/chirp-staging-review.zip`
Size: 730,460 bytes / 49 files. [Exact inventory](inventory.json), [SHA256SUMS](SHA256SUMS).
SHA-256: `76766f92adc0d85bcf2b8ed457bd0f41b1fa59deb937afc9422e292fa538b23c`

## Prepare and install

1. From the repo run `python3 scripts/package-staging.py`. It checks runtime inputs and invokes
   the pinned pnpm extension build; Python uses only its standard library.
2. The script prints its output directory. From there, `shasum -a 256 -c SHA256SUMS` checks the ZIP.
3. Unzip it and keep the extracted `chirp-staging-review` folder. In an isolated Chrome profile,
   open `chrome://extensions`, enable Developer mode, choose Load unpacked, select that folder
   containing manifest.json. Keep the folder in place; Chrome loads it from disk.
4. Open Details → Extension options. Connect your own Notion identity only for the staging test
   pages, then follow [the current staging flow](../../ONBOARDING.md#current-v2-staging-in-page-flow).
   Existing team v1 stays in its separate profile; this uses the same extension identity.

## Verified boundaries

[Fresh build](build.txt), [two manifest policy tests](policy.txt), and [native extracted-ZIP install](install.txt)
pass. Archive members round-trip byte-for-byte against every built input; two packaging runs of the
same inputs have identical archive checksums. This is not a cross-platform reproducible-build claim.
Actual extracted build loads in a disposable Chromium profile, derives expected extension ID,
Settings is visible/Connect enabled, and the actual worker responds. Zero console errors; no provider
requests or sign-in. Browser closes and temporary extraction/profile are removed.

![Actual Settings from the extracted ZIP, disconnected synthetic review profile.](extracted-settings.png)

The first packaging attempt refused the .txt font license; corrected allowed file types to preserve
it rather than omit it. All49 files now include licenses/Inter-Tight-OFL.txt. No private profile,
.env/maps/db files or symlinks are accepted. Policy/filename checks are not an exhaustive secret-string
audit. Diagnostic proof/editor/popup pages still ship in this staging artifact. No production label,
version bump, permissions, publication, teammate onboarding or real OAuth pass is claimed.

Latest prior [6e68fc3 hosted full249/dry-run](previous-hosted.json) passes:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48482672161 . Intermittent close/region/cancel
causes remain open despite this pass, as do strict Figma16,913, speed/Slack/beta/release gates.
Next use this candidate for an independently observed teammate setup when available; remaining
unattended checks must add evidence rather than repeat receipts. Retained login/drafts untouched.
