# Native request timing — 2026-12-10

One further healthy Pastael region capture on ordinary networking, retained staging login, headless
1440×1024/DPR1. No injected failure/restart or screenshots inside the timing path. The first
[23.70-second sample](../healthy-latency-2026-12-10/README.md) remains unchanged; this is a diagnostic
sample, not a replacement or an improvement claim. Product code is unchanged.

[Raw boundaries and 41 normalized requests](live-evidence.json), [aggregate durations](summary.json),
[independent provider/files](verified.json), [chart](timings.html).

| Phase | Requests | Notion durations | Staging durations | Observed wall time |
|---|---:|---:|---:|---:|
| Capture and fields | 14 (6 Notion / 8 staging) | 3.53 s | 2.76 s | 8.21 s from toolbar |
| Submit | 27 (12 Notion / 15 staging) | 8.51 s | 5.27 s | 13.95 s |

Popup attached 105 ms; picker ready 116 ms; capture-ready 1.62 s; fields ready 8.21 s;
whole automated flow **22.17 seconds**, still over the signed-off 15-second card target. Initial
browser/site load and human think time excluded. Unmapped destination discovery, automated fields,
driver observations and hashing included; no overhead subtracted. Two samples are not a p95/median
benchmark, nor proof of reliability across client themes. All 41 observed requests completed HTTP200;
Notion used h2 and staging h3. Durations are CDP network time, **not Worker CPU**.

## What the trace shows

- Before submit: three schema GETs, two search POSTs, one users-list GET, each preceded by fresh
  direct-access authorization (six permits, 2.17 s); two other staging reads total 0.58 s.
  Resource IDs and query values are intentionally normalized/omitted; do not infer equal IDs from
  equal route labels. Source inspection is required before deduplicating anything.
- Submit: twelve permits total 4.29 s, plus reserve/claim/receipt 0.98 s. Notion performs schema,
  two person lookups, two existing-card queries, three upload creations/three file sends and one
  card creation. Screenshot pair plus context JSON explain the three uploads. File-send durations
  total 3.06 s. The two screenshot outputs are retained even when byte-identical.
- Submit request durations sum to 13.78 s of 13.95 s wall time. The trace is largely serial; summed
  durations are not generally additive if future requests overlap, and are not guaranteed savings.
  Staging authorization, current identity checks, retry/backoff, both duplicate queries and the
  immutable reservation/claim/receipt ledger must remain. No safety checks removed to meet timing.

Next: inspect repeated metadata reads for safe request-local reuse or concurrent UI loading with
identity/destination invalidation tests. Keep fresh send-time validation and every actual provider
attempt's authorization. Parallel uploads would require separate durable-progress/rate-limit review;
no concurrency change is authorized by this diagnostic finding alone.

## Functional receipt and privacy

Exactly one actual owned staging card:
https://app.notion.com/p/432d8c3ba71581ba9c92e4bad7fc3308

Both 310,452-byte files independently match SHA256
`a38a911c4604b553d182763221e4e5cc01bbd4514b2e310e14768ff647b190a1`.
All 33 earlier report summaries unchanged; zero extension / two separate site CORS/resource errors.
Browser closed; login/drafts retained. [Actual sent screen](sent.png), captured after timing ended.

Diagnostic observer never intercepts requests or reads/persists headers, bodies, query values,
credentials, report contents or signed asset URLs. Only allowlisted origins/routes are represented;
unknown staging paths use a fixed label. It attaches to the existing worker for one flow; worker
replacement is outside this no-restart measurement. CDP event timings have small header/completion
ordering differences; use loadingFinished durations consistently. Observer syntax/diff and actual
native/provider verification pass. No product change/deploy/new grants/paid/production/version or
collector changes. Existing hosted 239-check baseline remains green at e14fe6c.
