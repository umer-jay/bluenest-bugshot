# Notion database setup

2026-12-09. Implements S-1.1–3 and saved personal default selection for new direct captures.
Shared site mappings, guest discovery, Slack setup and general in-page capture remain separate work.
No Worker, permission, key or release-version change; existing direct staging remains the target.

## Current result: repair verified after approved staging capability

Umer explicitly approved **Update content for Chirp staging only**. Enabled that single capability
on staging client430d872b-594c-8180-8c19-0037b199361d through the Notion developer settings and
verified persistence after page reload. Existing Read/Insert content remain enabled; comments stay
disabled and basic user access unchanged. Production connection untouched. [Capability readback](staging-capability.json).

Actual extension Settings repair returned200 and added all11 missing fields to the existing owned
fixture. Independent readback confirms all12 fields and expected options: [repaired schema](repair-schema-readback.json).
The repaired database was selected; preference survived full browser restart. All8 existing reports
stayed unchanged,0 new browser errors, retained login used without new consent. [Live result](repair-live-evidence.json).
Creation was verified in the earlier attempt below and reused, not repeated. The helper now preserves
its original creation screenshot on reruns; syntax validation passes.194 existing checks remain valid.
No Worker deployment, paid upgrade, production activation, manifest permission/key/version change.

![Actual successful repair and saved destination.](repaired.png)

Database creation/selection/repair slice verified; shared mappings, guests and remaining teammate
setup are open. Functional Settings design still has no Figma reference or parity acceptance.
The denied403 attempt below is historical evidence, superseded by this successful repair.

## Behavior and safety

- Native Settings entry and proof-screen link show the connected person/workspace and support
  connect/disconnect through existing OAuth, without a provider credential UI. The exact Settings
  document role gates messages; mutations also pin the displayed person/workspace to reject stale
  windows after an account switch. Access stays in background request memory.
- Discover accessible sources and ordinary parent pages with explicit pagination. Inspect missing
  columns, wrong types and required options. Only compatible sources/projects can be saved.
- Create an inline database with all12 Bugs fields and custom Select workflow options. Save the
  creation intent before mutation. Definitive rejection can retry; unknown creation never blindly
  repeats. A known database ID resumes verification, not creation. Rechecking automatically selects
  the verified source; connecting an existing database resolves an uncertain setup explicitly.
- Repair only absent columns after comparing a fresh schema fingerprint. Never rename, convert,
  remove or replace an existing property or option list. Title/case collisions require manual
  correction; unrelated/custom columns are preserved. Re-read after patch before reporting readiness.
  Notion has no general schema compare-and-swap here: another editor can change the schema between
  the last read and PATCH. The preview check reduces stale writes but cannot eliminate external races.
- Missing Status/Priority options and wrong types are named for manual correction. The current
  Notion API now supports full Status option updates, unlike the historical D17 assumption; Chirp
  deliberately retains the approved manual flow, avoiding option-list replacement/deletion.
- Save preferred source/project per connected person/workspace. Only new direct captures consume
  that choice; existing/frozen reports are untouched. Shared domain/path mappings are not implemented
  by this personal default. Parent/database changes use the real Notion token's existing grants.

## Design reference

Official Figma MCP session849ce2de-dcd0-495b-9d4d-af7e66db4471 read the complete Page1 metadata
and fresh high-fidelity editor context. The only top frames are2:17532/2:17667/2:18903; no Settings
frame exists. Settings reuses bundled Inter Tight, current neutral surfaces, purple focus and button
styles. It is a functional setup layout, **not a claimed1:1 Figma implementation**. No matching Settings
reference exists for pixel comparison; review/design acceptance remains open. Editor CSS/layout is
unchanged and its previous strict comparison remains failed. No source Figma edits or new assets.

## Validation

Local194 checks/types/builds pass:32root/59extension/100Worker/3Chromium. New tests verify full schema,
manual-only types/options/title collisions, fresh additive patch, lost patch/create replies, known-ID
resumption, per-person mutation guards, trusted sender, auto selection and capture-default pinning.
Existing native capture/editor/send regressions pass. `scripts/settings-live.mjs` syntax checked.
Actual Settings creation, existing-database selection and full browser restart passed with the real
retained login. All8 existing reports stayed unchanged;0 new browser errors. The product created
[the owned staging database](https://app.notion.com/p/431d8c3ba715818aa143cdb3b51cf186), automatically
selected project Setup QA, and kept that selection after restart. Independent connector reads
confirm all12 fields and expected options: [schema readback](schema-readback.json).

![Actual Settings after database creation and automatic selection.](created.png)

Repair found11 missing columns on a deliberately incomplete owned staging fixture. That fixture
was seeded through a background diagnostic, not the product create UI. Actual product repair PATCH
returned403 restricted_resource; an empty properties PATCH also returned403 with “Insufficient
permissions for this endpoint.” Independent readback still shows only Name. This is a permission
blocker, **not a live repair pass**. The endpoint documents Update content capability as required;
the response itself did not name that capability. Staging-only permission approval is pending;
no grant was added. Existing saved selection remains the successfully created database.

![Actual missing-column repair blocked by Notion permissions.](repair-blocked.png)

[Sanitized live evidence](live-evidence.json) includes statuses and wall times, which are not CPU
measurements. Source420b09f; no Worker deployment. The browser was closed and its private login
retained outside Git. Full teammate setup remains open: shared mappings, guests and design review
are separate work. Preserve these original screenshots on any rerun; they document this attempt.

Sources checked2026-12-09:
- [Create inline database and initial schema](https://developers.notion.com/reference/create-a-database)
- [Add properties and preserve omitted columns](https://developers.notion.com/reference/update-data-source-properties)
- [Search visible pages/data sources](https://developers.notion.com/reference/post-search)
