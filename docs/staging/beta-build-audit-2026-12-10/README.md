# Staging build and installation audit — 2026-12-10

[Artifact inventory/checks](artifact-audit.json), [existing manifest-policy tests](manifest-policy.txt),
[hosted7758dfe status](hosted-ci.json). This is read-only inspection of the current local unpacked
artifact, not production packaging, a reproducible-build proof or an exhaustive secret-string audit.

- MV3 version1.6.0/public-key identity preserved; derived Chrome ID matches
  `gmknjfdedebmobcefndohefichghmdfj`. No version/key changes.
- Exactly activeTab/storage/identity/scripting/notifications and two hosts: staging Worker/Notion API.
  No optional grants, persistent content scripts, external messaging or debugger permission.
  CSP remains self-only scripts/objects; declared background/launch/settings/in-page files exist.
-48files/1,308,450bytes. Filename inventory contains no source maps, database files, private profile,
  secrets folder, node_modules or .env files. This does not prove absence of all secret strings.
- proof.html/editor.html/popup.html diagnostic documents remain in this **staging** build. No ZIP,
  private store upload, new install/profile/account grant or production release is produced here.
- Broad HTTP(S) patterns exist only for declared web-accessible frame/static resources, not a broad
  host permission or always-on content script. Actual injection uses the approved user action grant.

The two existing policy tests pass. Hosted7758dfe full246 checks/type/build/staging dry-run is green:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48464801055
No extra full suite/build/native/provider run is justified for documentation-only corrections.

## Installation guide corrected

[ONBOARDING](../../ONBOARDING.md#current-v2-staging-in-page-flow) now names the built WXT directory,
isolated profile/identity preservation, Settings connection only when needed, approved staging test
pages/database, real toolbar modes/shortcut, field Retry and saved-draft send Retry. It removes stale
Check Chirp/proof-action, live-sends-unimplemented/501 and CI-not-executed statements. It distinguishes
the closed dry-run/test configs from deployment, preserves collector OFF and all current gates.
The contribution step now reflects Umer's standing feature-branch commit/push authorization.
[Root README](../../../README.md) points v2 users to that guide while preserving v1 instructions.

This is source/artifact review, **not another teammate's README-only setup pass**. Another tester,
three real client themes, visible OS notification, Slack setup, exact Figma, full-flow speed and release
acceptance remain open. Existing actual UI screenshots live in the linked [acceptance matrix](../phase1-acceptance-2026-12-10/README.md);
none are fabricated for this nonvisual step. No runtime/deploy/new permission/paid/production/version/
collector changes. Retained staging login/profile untouched.
