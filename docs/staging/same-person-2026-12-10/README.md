# Fresh same-person verification — 2026-12-10

The [request profile](../request-timing-2026-12-10/README.md) showed two person GETs during a
self-assigned report. Both roles refer to the same immutable Notion user ID. `sendDirect` now
calls the shared strict `workspacePerson` verifier once for the reporter; a different assignee
still receives its own fresh lookup. There is no token/person cache or cross-message state.
Every retry revalidates, every actual provider request retains its fresh queued access permit,
and schema, duplicate lookup, immutable reserve/claim/receipt, uploads and recovery stay intact.

New checks verify self-assignment makes exactly one user lookup, retry does another lookup,
and bot/mismatched-ID/inaccessible reporters fail before reservation or upload with the screenshot
kept. Existing different-guest and wrong-identity cases remain. Two new assertions fail against
prior code (two lookups instead of one); all 12 direct-send tests pass with the change.

## Verification and actual result

Full `pnpm check` passes: 44 root + 81 extension + 103 Worker + 15 native = **243 checks**,
including typecheck/build and native reload/recovery. [Full log](check.txt), [before regression
log](before-regression.txt), [machine summary](validation.json).

One actual ordinary-network retained-login region flow, after rebuilding/reloading the extension,
observes **one** reporter/assignee GET and 11 permits: 25 submit requests versus the prior 27.
All observed requests finish HTTP200. No manual/fake permit or seeded auth. [Native trace](live-evidence.json).
Send takes 13.43 seconds; full automated unmapped-site path **22.19 seconds**, still above15 seconds.
Prior samples were 13.95/22.17 seconds and 13.93/23.70 seconds. These single-run values do not
establish a median/p95, causation or general speed acceptance; all samples remain available.
The observer and driver overhead remain included; initial browser/site load and human time excluded.

[Independent provider/file verification](verified.json) finds exactly one card:
https://app.notion.com/p/432d8c3ba71581d9aa55fdb0def85d7c

Both 310,452-byte PNGs match saved SHA256
`a38a911c4604b553d182763221e4e5cc01bbd4514b2e310e14768ff647b190a1`.
 Browser closed, private login/
drafts retained. All 34 prior report summaries unchanged; zero extension / two separate site errors.
The reporter change does not affect rendered UI, nor attempt to remove the distinct screenshot
outputs or context JSON. Remaining UI metadata duplication is separate future work.

![Actual sent screen from this verification, captured after timing.](sent.png)

No frontend visual/manifest/permission/Worker deployment/billing/production/version change.
Strict Figma 16,913-pixel mismatch remains open. Preserve both prior slow samples; this change
alone does not establish the 15-second card target or a general benchmark.
