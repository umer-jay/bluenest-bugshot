# Shared site mappings

2026-12-09. Implements the shared database/project mapping slice of S-1.4/D19. Slack channels,
unmapped-site composer save prompt, guest discovery and general in-page capture remain open.

## Actual result

Routine company staging deployment is active as2b4873cb-5bdf-4ebb-92db-e6785562ed66 (runtime
sourceedfd4c5). Additive0005 applied; vars, secret names and D1 binding match025ced5f exactly.
Rollback025ced5f-3a1d-48c7-a01b-090bcfd4ab96 remains valid with the unused additive table.

Actual Settings saves the owned127.0.0.1/fixture.html mapping to Destination B; a second Settings
view sees it and full browser restart retains it. Native toolbar capture chooses that mapping
instead of the personal Setup QA database. Deleting the test mapping leaves the new draft pinned
to Destination B. All8 existing saved reports and the personal preference remain unchanged;0 new
errors and the saved login needs no consent. No live second-person claim: two different teammate
identities are covered by local D1 tests; this live run uses two views of the same real account.

![Actual shared mapping saved in Settings.](mapped.png)

[Sanitized result](evidence.json) and [CPU samples](cpu.json):16 successful final-version mapping
controls1–8ms CPU, within Free10ms for this sample. No general cold/auth/traffic/quota acceptance.
The test mapping is removed, synthetic draft retained; browser/server/tail stopped and private
login preserved. No client/team database change, production/billing/permission/key/version change.
Initial403 and helper failure described below remain historical, superseded by the native pass.

## Behavior

Settings can load the workspace list, save/update a domain and optional path prefix against a
checked database/project, and remove a mapping. The Worker stores mappings in D1 by authenticated
workspace; callers cannot supply a workspace. Any connected teammate can edit. Exact normalized
domains (subdomains separate), longest segment-bounded path prefix; query/fragment ignored.
`/shop` matches `/shop/item`, not `/shopper`. Unicode domains normalize to ASCII; unsafe path
separators, credentials, port and query input are rejected. Up to200 distinct stored keys per workspace
(including revision tombstones). Path matching follows URL normalization and preserves path case.

Primary D1/no-store reads happen on explicit Settings reload and every new direct capture, without
a stale local cache. Revisions prevent overwriting a changed/deleted mapping from an old window.
Unknown save outcomes require reload; there is no automatic blind retry. Deleted keys retain their
revision; recreating via a new create advances it, so an old positive revision cannot overwrite it.
Shared config is metadata, not an access grant. Settings validates the saving person's live Notion
schema/project; capture validates the receiving person's access before using a mapping. The Worker
stores syntactically valid metadata without relaying Notion schema reads. A teammate without access
gets an error rather than a silent fallback. Worker failure blocks a new capture; saved reports stay.

New captures choose shared mapping, then personal default, then owned staging fallback. The chosen
destination is frozen in that report; existing reports/retries are not remapped. Capture remains
restricted to the owned local fixture. General unmapped-site prompting remains separate work.

## Verification and deployment

202 checks pass (35root/61extension/103Worker/3Chromium), types/builds pass. Actual D1 tests verify
two distinct authenticated teammate identities see the same updated list, workspace isolation,
revision conflicts/delete/recreate, input/origin/auth gates and no Notion relay. Native regressions
pass. Source uses no new host/permission, secret, manifest version/key or billing change.

Additive migration0005 creates only site_mappings. Company staging target/account/D1/vars remain
as configured; rollback Worker025ced5f-3a1d-48c7-a01b-090bcfd4ab96 can ignore the additive table.
Routine staging deployment is pre-approved; migration/deployment/readback and actual UI proof pass above.
No production rollout or general Workers Free CPU acceptance yet.

Official Figma MCP session4e2c62b4-b696-4878-9b47-fbf213dbb04e rechecked Page1: no Settings/mapping
frame. Existing functional Settings styles reused; no1:1 reference/diff/pass. Editor styling untouched.

First staging attempt bd710b82 read403 because native extension GET omitted Origin; no mutation.
Authenticated GET now permits an absent Origin, matching native behavior. Foreign origins are
rejected and POST still requires the exact extension origin. Dedicated regression and103 Worker
tests/types pass; repeat staging verification follows.

The second attempt saved/read the mapping but the helper sent capture from a normal extension tab,
which sender validation correctly rejected. Helper now uses the real Extensions.triggerAction
toolbar popup. The successful repeat proves the native path; no product trust boundary was relaxed.
Root mappings also match long/encoded paths safely; prefixes never treat encoded slashes as separators.
Focused matching tests and final extension build pass. No reference exists for a Settings pixel diff.
