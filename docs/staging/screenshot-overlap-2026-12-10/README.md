# Bounded screenshot upload overlap — 2026-12-10

The two frozen PNG roles now upload concurrently, with a maximum of two role operations. Parts
within each role, extra attachments and context remain sequential. Both local PNG formats/hashes
are checked before external upload starts. Every request retains a fresh queued authorization,
identity/credential checks and existing429/refresh handling. No token cache, queue timing or Worker
change. All-settled barrier waits for both roles even after failure, keeping progress/backoff writes
inside the send lock before Retry; original role ordering and immutable card claim stay intact.

## Controlled tests

[Before](before.txt): holding annotated upload prevents original from starting; both new overlap/
settlement cases fail. [Direct-send suite](direct-tests-final.txt) passes22 cases after changes:
original completes while annotated held; no context/create/claim before barrier; reverse completion
keeps correct image roles; failure waits for the other in-flight role; successful role persists and
Retry reuses it, with exactly one page create. Fresh access request count equals provider requests.

[Preflight failure](preflight-before.txt) caught an intermediate issue: invalid original PNG could
allow valid annotated upload. Both files are now locally validated before either provider upload;
new regression confirms zero file uploads on invalid local format. No weakened assertions/retries.

[Intermediate full check](check.txt) passes325. After the final preflight guard/test, [full check](check-final.txt)
reproduces the historical region failure: raw independent reference unexpectedly includes Chirp's
picker, while actual crop shows source. [Exact inputs/diagnostic](region-reference-failure/region-comparison/comparison.json)
are preserved. This is separate from uploads and strict Figma16,913; no clean full-suite claim.

## Actual ordinary-network sample

[Real timing and request windows](live-summary.json), [raw sample](live-evidence.json),
[independent provider verification](provider-verified.json): popup104ms, editor-ready7.91s,
submit10.43s, complete automated unmapped flow18.34s. Whole-flow15s target still fails (script exit1),
while functional receipt succeeds. Observed maximum overlapping file requests2; request count
remains6 for two images/context. Prior metadata-overlap sample was22.45s total/14.47s submit;
these are individual samples, not a controlled latency distribution or established general saving.

Exactly one card: https://app.notion.com/p/432d8c3ba71581639158fdd4e1242543 . Independent query
confirms report/person/assignee/project/priority; whole downloads of both314,138-byte image roles
match exact saved SHA256.40 older summaries unchanged, zero extension/site errors, owned browsers
closed and retained login preserved. No new Worker deployment was needed for this extension change.
The earlier connector download-URL incident did not block this direct native-provider verifier.

![Actual sent screen, taken outside the timed path.](sent.png)

Final full check has types/build/303 units passing and22of23 native passing; stale region-reference
failure remains explicitly open. Earlier b7e45a7 hosted323 checks pass without resolving history.
Controlled overlap is not an established median/p95,
under15s performance pass, CPU/quota guarantee or general reliability/Figma acceptance. CollectorOFF,
Workers Free requirement, Slack inactive, production/main/permissions/version/billing unchanged.
