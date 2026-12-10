# Review bundle source guard — 2026-12-10

The initial packager labeled its Git head but relied on an external rebuild. It now refuses dirty
tracked/untracked extension/shared/manifest/workspace build inputs, rebuilds the extension itself,
and verifies inputs/HEAD again after building. Documentation/tests-only changes do not block it.
This closes a stale-output workflow gap; no runtime UI or extension permission changed.

[Controlled refusal](refusal.txt) puts an owned untracked file under apps/extension, verifies the
script fails before any build/result JSON, and removes the probe in finally. No existing runtime
source was modified. [Clean guarded build](build.txt) then succeeds at source8f988c4.
[Inventory](inventory.json)/[checksum](SHA256SUMS):49files/730,460bytes. Exact SHA-256 matches the
previous native extracted-ZIP install candidate:
`76766f92adc0d85bcf2b8ed457bd0f41b1fa59deb937afc9422e292fa538b23c`.
Local ZIP: `dist/staging-review/8f988c4ec402/chirp-staging-review.zip`.

![Previously observed extracted Settings for the byte-identical archive; no new UI run.](../review-bundle-2026-12-10/extracted-settings.png)

The packager keeps stdout as one JSON result and build logs on stderr, so automation can read its
output. Run `python3 scripts/package-staging.py`; it invokes the pinned pnpm extension build.
No separate pre-build command is required. Uncommitted runtime changes must be committed first.
Existing [unpack/isolated-profile/checksum instructions](../review-bundle-2026-12-10/README.md) apply.

This is not whole-toolchain/environment attestation, cross-platform reproducibility or exhaustive
secret-string scanning. Diagnostic pages remain in the staging ZIP. No publication, distribution,
release approval, new version/key/grants, provider request/sign-in or deployment. Same bytes reuse
previous exact extracted-native-install evidence; no redundant browser/test/provider run.
Latest prior hosted8f988c4 full249/dry-run passes; earlier intermittent failures remain unresolved.
Strict Figma16,913, speed/Slack/beta/release gates are unchanged. Retained profile/drafts untouched.
