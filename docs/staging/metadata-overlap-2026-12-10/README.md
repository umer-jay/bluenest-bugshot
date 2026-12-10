# Independent send metadata overlap — 2026-12-10

Schema validation and reporter/distinct-assignee verification are readonly independent checks.
They now start together and **all settle** before reservation or return, including failure paths.
This prevents unfinished reads/backoff writes outliving the send lock or racing a retry. Schema
result remains available to card construction; schema failure retains error priority. Same-person
lookup deduplication and fresh verification on every retry stay intact.

Every actual provider request retains its own queued access permit, primary revocation/identity
checks and refresh/backoff handling. Worker queue stays400ms per slot. No upload concurrency or
reservation/query/claim/receipt ordering changes. Local concurrent429 backoff now keeps the maximum
retryAt, matching the server’s existing MAX queue behavior; a short response cannot shorten a longer wait.

## Tests

[Before overlap](before.txt) fails because reporter does not start while schema is held.
[Before max-backoff fix](backoff-before.txt) reproduces shortening of a5s wait by a1s response.
That early run also catches the schema result scoped too narrowly; [type check](initial-type-failure.txt)
identifies the later use. Returning the typed schema result fixes that implementation mistake.
[Final full check](check.txt) passes types/build/all254:44root/88extension/103Worker/19native,
native57.6s. Four new cases cover overlap/barrier success, schema failure, reporter failure and
concurrent429 preservation. No reserve/upload occurs before all checks succeed or on either failure.

## Actual ordinary-network sample

[Trace](live-evidence.json), [summary/windows](summary.json), [independent card query](provider-query.json).
Schema Notion read624ms and reporter read623ms overlap308ms; both get separate access permits.
This verifies the changed execution pattern. Setup12requests/submit25 remain unchanged from lazy
catalog. Actual sample: popup104ms, editor ready7.98s, submit14.47s, whole unmapped flow22.45s.
No fault/restart/network override or screenshots inside timing. Earlier samples remain; this is
not a median/p95 or established latency gain, and still misses15s overall. Exit1 is the failed
performance target, not a failed functional receipt. Driver’s static date label is historical.

Exactly one actual card matches report/people/project/priority/Triage:
https://app.notion.com/p/432d8c3ba71581c98e29cc2baf7ba9f3 .39older summaries unchanged,0extension/
site errors, browser closed. New actual whole-file download check remains blocked by the previously
observed Notion download-URL connector incident; no new download pass claimed. Local native exact
upload/privacy assertions pass. No Worker deploy, new grants, billing, production/main/version,
collector or reference change; pinned ZIP remains oldera8ce8ce.

![Actual sent screen after timing.](sent.png)

The preceding ca385dd hosted run fails the known pending-navigation Close case:
https://github.com/umer-jay/bluenest-bugshot/actions/runs/48492406826 . Its new diagnostics show no
DOM-click marker and page session still present after5s; input did not reach the button in that
sample. This is separate from metadata changes. Next establish bootstrap-popup/input readiness
with a controlled test before choosing a fix. Other region/cancel/Figma16,913/speed/beta gates stay open.

Publication note: the inline image insert was rejected with object_not_found for its uploaded file ID.
The Notion text/evidence section was then saved successfully with the actual repository image link;
repo image remains intact. No inline-image publication pass is claimed.
