# Metadata invalidation safety — 2026-12-10

The remaining repeated schema reads cross three deliberate boundaries: in-page destination preview,
confirmation and saved-editor field load. Sending independently validates the current schema too.
`SavedEditor` starts field and catalog loads together, but background flow locking and fresh queued
provider permits serialize trusted operations. A long-lived schema/person/token cache could make
old choices appear valid after schema repair, project removal, disconnect or workspace switch.
No runtime cache/concurrency/authorization change is made in this step.

Three new regressions in `apps/extension/src/direct-send.test.ts` establish the required boundaries:

1. Load valid editor options; remove the selected project in the subsequent provider schema reply.
   Send performs a fresh schema GET and stops before reserve/upload, keeping the draft and files.
2. Load valid editor options; remove Assignee. Send refuses to discard the saved assignee and
   stops before reserve/upload, preserving that choice and screenshot.
3. Load options; switch the connection to another workspace with the same person. Both a second
   field load and send refuse before any new provider/control fetch; identity and files are kept.

All **84 extension tests**, including all **15 direct-send tests**, and extension typecheck pass:
[tests](tests.txt), [types](types.txt). These are deterministic mocked-provider safety checks,
not a claim that a real client's schema/permissions were changed. Product/browser behavior is
unchanged, so no redundant native send/full-suite rerun. Existing local full243 baseline remains;
this adds3 focused passing checks (246 combined, not a new full246-run claim).

[Hosted full check at036f78c](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48448191187)
is green: [recorded job/head](hosted-ci.json). This verifies the previous self-assigned optimization
on hosted CI; no claim about future heads. The preceding dfeab78 run was canceled by the newer
push, while036f78c completed successfully.

The [actual prior sent screen and exact files](../same-person-2026-12-10/README.md) remain the
runtime evidence. No new screenshot or live card created for these nonvisual regression tests;
no fabricated UI evidence. Actual full flow22.19s and strict Figma16,913-pixel failures stay open.
No deploy/new permission/paid/production/version/collector change; retained profile untouched.

Next meaningful live gap: inspect existing direct multipart evidence and, only if absent, verify a
large synthetic attachment over ordinary networking with exact provider/download checks. Do not
repeat another successful screenshot-only card or introduce a global cache to chase the target.
