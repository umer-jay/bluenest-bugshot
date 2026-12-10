# Lazy destination discovery — 2026-12-10

Umer’s11:54PKT continuous-work instruction supersedes pacing/noon stop. [Both old schedules disabled](schedules.json);
active work continues. Other permissions/billing/release/reference limits remain.

## Change and safety

The saved editor previously searched all shared databases every time it opened/reloaded, even when
using the already selected destination. It now loads the catalog only on Change, with a deduplicated
in-flight request, bounded pagination/repeated-cursor detection, epoch invalidation and existing Retry.
The header remains usable before discovery; selected destination/field/schema validation stays fresh.
No send-time identity/schema/person validation, per-provider authorization, rate queue, duplicate
query, immutable ledger or upload recovery is removed. No token or cross-request metadata cache.

[Native before regression](before.txt) fails: catalog requests2 where0 required. Updated proof
asserts zero catalog requests through ordinary editing/reloads, then verifies Change discovery,
pagination/invalid destinations, catalog503/Retry and saved field/file preservation. Existing native
identity/privacy/receipt guards continue. [Full check](check.txt) passes types/build/all250 cases,
19native in59.1s. Official Figma metadata read, reference untouched; no new strict-match claim.

## Actual result and limits

[Ordinary-network retained-login Pastael trace](live-evidence.json), [normalized summary](summary.json),
[independent provider query](provider-query.json), [request chart](requests.html).
Pre-submit setup uses12 requests versus14 in the earlier same-person baseline: one Notion search/
fresh permit fewer. Submit remains25 requests/11 fresh permits. Actual popup103ms, editor ready8.97s,
submit13.91s, whole unmapped automated flow22.88s. No injected fault, network override or timing-path
screenshot; boundaries/driver overhead unchanged. The static driver date label is historical; the
provider receipt capture timestamp is2026-12-10T06:58:28Z.

This sample does **not** establish a latency improvement or pass the15s target; earlier22.17–23.70s
samples remain. Reduced request count is verified, network timings vary. Exit1 represents the
failed latency target; functional result is complete with zero extension/site errors,38older report
summaries unchanged and owned browser closed. Independent SQL query finds exactly one owned card:
https://app.notion.com/p/432d8c3ba71581748bbad70ff4114f3f . Reporter/Assignee, project, priority,
Triage and report ID match. Connector rows mode is unavailable, so schema-backed SQL was used.

![Actual sent screen, recorded after timing.](sent.png)

New independent whole-image download verification is **blocked**: Notion’s get-file-download-URLs
tool reports service_unavailable during incident mitigation, including a later correct-reference
attempt. Native exact upload/privacy checks pass, but no new actual download pass is claimed.
Saved expected image pair is310,452bytes each with the prior known hash; this is local evidence only.

No Worker deploy/grants/paid upgrade/production/main/version/collector/reference change. Current ZIP
remains pinned oldera8ce8ce until regenerated. Strict Figma16,913, intermittent close/region/cancel,
full-flow speed and remaining beta/Slack/release gates stay open. Next inspect safe independent
send-time metadata overlap; uploads/ledger ordering remain unchanged unless separately reviewed.
