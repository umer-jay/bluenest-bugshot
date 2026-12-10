# Slack mapping storage preparation — 2026-12-10

Storage checkpoint505657d. Later [fresh channel verification and atomic access guards](../slack-selection-2026-12-10/README.md) are now prepared. S-1.4/S-1.5/S-6.3 remain incomplete. This step prepares a separate version2 catalog contract and
internal storage helpers. No new write/catalog route or UI consumes them; real channel selection
must be verified against Slack before a future handler calls `saveVerifiedSlackMapping`.
No staging migration/config/grant/secret/deployment or actual provider request occurred.

## Compatibility and safety

- Legacy `mappingCatalogSchema`/`mappingWriteSchema` remain unchanged and strict. New Slack fields
  are not returned on the existing route; old clients can still parse/save its exact response.
- The new channel config stores team/channel ID/name and boolean enabled (default true). Separate
  contracts reject extra workspace/credential/unsupported fields, invalid IDs and new revision0.
- Internal access uses the same configured Notion-workspace gate as channel discovery. Stored
  channels from a previous Slack team are not surfaced as usable after configuration changes.
- Channel and destination edits share the existing mapping revision. One CAS update increments it;
  stale editor writes fail409 rather than silently overriding another teammate's selection.
- Legacy destination edits preserve Slack metadata. Migration0006 adds nullable JSON metadata and a
  deletion trigger; old Worker remove statements clear the channel too. Reviving a deleted mapping
  cannot resurrect it. Existing sources/projects/rows are preserved; there is no media/token column.

## Verification and limits

[Check receipt](checks.json): workspace types/build and257 unit checks pass (47root/88extension/
122Worker). Seven new cases:3 strict contract/default/legacy cases plus4 actual D1 cases spanning
old save preservation, shared CAS/stale writes, enabled-off/clear, legacy remove/revive, workspace
isolation and Slack-team change. Existing mapping and authenticated Slack route suites also pass.
An independent SQLite incremental0005→0006 check preserves an existing revision7 row byte-for-byte
with only a NULL metadata column added. This supplements the real-D1 migration application/tests;
it is not a hosted migration proof. No native browser/full277-suite/live Slack/Free CPU claim.

No UI changed; no screenshot is represented as new Slack UI proof. Earlier actual case-study
screenshots stay retained. Current strict Figma16,913 and full-flow speed gates remain failed.

Next: verify a selected channel with fresh provider evidence, expose the separate contract through
a gated route, then mapping/toggle UI from the approved design. Never write arbitrary typed client
channel IDs/names directly. Apply/verify the additive migration before using new helpers on staging;
retain previous Worker rollback/settings. Slack scope activation still requires explicit approval;
actual posting remains Phase2 and must not fail a successfully created Notion card.
