# Database and project selection — prepared staging review

2026-12-09. Prepared review below preserves the local checkpoint. **Subsequently approved, deployed
and independently verified:** [actual selected-source receipt and CPU limits](../../staging/destination-live-2026-12-09/README.md). This extends the saved composer
within the configured staging workspace and owned screenshot fixture, using the existing OAuth
connection. It does not enable arbitrary client capture or finish Settings/site mapping/S-6.1.

## Behavior and validation

The existing Figma **Change** control now loads accessible Notion data sources (shown as databases)
and their Project select options. Discovery is paginated, at most20 pages of100 sources, and only
installs a complete result. Database names/project options come from Notion; unsupported databases
show exact missing/wrong-type columns or required options and cannot be selected. The same schema
is freshly checked by the background when selecting and by the Worker when sending.

Required write/identity columns remain Name, Project, Status, Reported by, Page URL, Environment,
Console errors, Failed requests and Chirp ID. Status must include Triage and In review; the Worker
accepts select or status types and never creates missing options. Existing Priority/Deadline/Assignee
columns require correct types; absent optional columns hide their controls and are omitted from page
properties. Priority remains Medium by default in the saved report/context even if its column is absent.

Selection is saved atomically with the editor revision; fields, annotations, reporter and image bytes
are retained. Incompatible saved Deadline/Assignee choices disable a new candidate until explicitly
cleared. If columns disappear after saving, choices stay local and an explicit **Clear unsupported
fields** action is available. Directory/search outages keep the saved database and report; retry does
not erase work. Stale editors and frozen retries cannot move the destination. The Worker atomically
prevents replaying one Chirp ID into a second source after reservation, including a legacy downgrade.
This guard uses the existing send table; larger-ledger query cost remains a performance concern to
measure, not an accepted optimization. No migration or additional D1 statement per fresh legacy send.

Legacy field-free requests retain their shape/body and fixed default path. Explicit selections use
`destinationVersion:1` and negotiate the new metadata route before image forwarding; older Workers
leave them editable with no uploads/create. Older editor builds reject the extended request; upgrade
instead of deleting local work to downgrade. Existing ambiguous-create/reconciliation behavior stays.

New authenticated routes: GET `/v1/destinations`, GET `/v1/destinations/{id}` and
GET `/v1/destinations/{id}/fields`. Search/provider requests use the current connection's token and
existing per-attempt D1 authorization checks, with the pinned workspace gate retained. No shared
metadata cache. Options lists are bounded to100 options per property. Search results are what Notion
currently indexes, not a guaranteed complete workspace inventory; inaccessible/unindexed sources may
need sharing/retry. No schema mutation occurs.

Primary API references: [search/filter/pagination](https://developers.notion.com/reference/post-search),
[data source retrieval](https://developers.notion.com/reference/retrieve-a-data-source).

## Verification and visual evidence

All145 checks pass (20 root,41 extension,81 Worker,3 native Chromium), plus type checks and builds.
The native test uses the real extension/service worker, actual capture/reopen/reload and retry; its
session/provider are synthetic. It selects Client Bugs → Client B, preserves fields/images, recovers
from directory failure and removed optional columns, then retries identical frozen bytes after restart.
There is **no new actual Notion receipt or CPU measurement**. The helper's new destination command
is syntax checked; its new live branch awaits deployment. [Machine-readable evidence](evidence.json).

![Actual native saved editor after database/project selection; synthetic provider and identity.](saved-destination.png)

Fresh official Figma MCP: file wDPf3PQbym860jK1TwrA6s, node2:17532; native1440×1024 source SHA256
`2901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a`. Existing component/assets reused;
no CSS, asset, font or manifest change. Native visible asset/geometry audit passes and is archived.
[Final strict full-frame diff](comparison/report.json):21,196 differing pixels (1.437446%), absolute
channel error3,245,240. Actual SHA256 `f4834f3712cddda3e1358020b507a2b2ef08ff3700556d33b59bddad2f427731`,
matching the previous source-size demo. No masks/rescale/tolerance. **No1:1 acceptance.** The filled
saved editor is separate functional evidence, not a source-parity result.

## Concrete staging deployment for approval

Company-config dry-run passes:838.54 KiB /135.30 KiB gzip. After explicit approval, from `apps/worker`:

```sh
npx --yes pnpm@10.23.0 exec wrangler deploy --config wrangler.company.review.jsonc
```

Same company Worker/D1/host/config; no secret, permission, version, migration or paid-plan change.
Last recorded active version/rollback candidate: `efaf6706-fec8-4c0e-abf4-f9e59c9bb4c0`. Reread
live settings/version and stop on failed access or unexpected drift before deployment.

Then reuse the retained private browser login, reload the unpacked extension with its replacement
worker listener armed, discover databases, and select a compatible owned staging database/project.
Use a second owned staging Bugs fixture if needed, leaving client databases untouched. Verify one
real report's source/project/reporter/date/person/context and both downloaded images independently,
plus CPU for discovery and send. Prior deployed send19ms still exceeds recorded10ms; no causal
performance claim. Remaining work includes Settings creation/repair, shared site mappings, guest
assignment, additional files, in-page capture, strict Figma, IPv6 and broader beta acceptance.
