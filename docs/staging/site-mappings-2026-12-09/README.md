# Shared site mappings

2026-12-09. Implements the shared database/project mapping slice of S-1.4/D19. Slack channels,
unmapped-site composer save prompt, guest discovery and general in-page capture remain open.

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
Routine staging deployment is pre-approved; migration/deployment/readback and actual UI proof next.
No production rollout or general Workers Free CPU acceptance yet.

Official Figma MCP session4e2c62b4-b696-4878-9b47-fbf213dbb04e rechecked Page1: no Settings/mapping
frame. Existing functional Settings styles reused; no1:1 reference/diff/pass. Editor styling untouched.

First staging attempt bd710b82 read403 because native extension GET omitted Origin; no mutation.
Authenticated GET now permits an absent Origin, matching native behavior. Foreign origins are
rejected and POST still requires the exact extension origin. Dedicated regression and103 Worker
tests/types pass; repeat staging verification follows.
