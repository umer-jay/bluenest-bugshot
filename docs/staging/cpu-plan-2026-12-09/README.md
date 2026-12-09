# Keep Chirp on Workers Free

2026-12-09. Umer explicitly chose to keep Chirp on Free. No upgrade, billing, runtime,
permission or deployment change. This document changes the work order, not the frozen SPEC.

## Confirmed plan and baseline

The user-supplied dashboard screenshot for Axel’s account marks **Free — Current plan**:
100,000 requests/day and 10 ms CPU/request. This resolves the earlier inconclusive API audit:
account/script settings said `standard`, subscriptions returned403 and shared preview was signed out.
The dashboard label is the plan evidence; `standard` alone was misleading.

![User-supplied Axel account Workers plans dashboard, 2026-12-09; Free marked Current plan.](workers-free.png)

Previous real receipt: large parts158/163/26ms; send30ms. No new measurements here.
Successful requests did not demonstrate Free reliability; no observed exceededCpu error is claimed.
[Baseline receipt](../attachments-live-2026-12-09/README.md). [Sanitized audit](evidence.json).

## Next work: compare two architectures before a rewrite

1. **Keep current credential boundary:** profile baseline CPU stages (auth, body copies, digest,
   multipart encoding, schema/ledger/card creation). Test a bounded streaming relay and smaller
   durable send steps against the same owned fixtures. Streaming alone does not remove hashing CPU
   and must not forward unverified bytes as trusted completed assets. Preserve ownership, immutable
   retries, primary revocation checks, privacy, exact bytes and conservative unknown-create recovery.
   Stop this approach if representative deployed requests cannot fit10ms with useful headroom;
   do not repeat blind micro-optimizations or remove protections to make a number pass.
2. **Evaluate Umer’s suggestion: remove Cloudflare from file/card sending.** Chrome would call
   Notion directly and hold each user’s provider credential, local progress and rate-limit queue.
   This removes the Worker CPU budget from media/card requests, not Notion limits or browser lifecycle
   risks. A small Free Worker could retain OAuth exchange/refresh (must also measure its CPU).
   OAuth client secret must remain server-side; never package it or a shared integration token.
   Fully removing the backend would require a different credential/setup flow; manual per-user
   tokens are a candidate with setup/admin and security tradeoffs, not an approved replacement.

Notion’s documented upload endpoint requires bearer authorization, so its upload URL is not a
credential-free presigned bypass. No direct-path feasibility, refresh/revoke, local token security,
permissions, real retry/restart or per-person attribution acceptance is claimed yet.

Direct calls conflict with SPEC S-8.1 (all Notion calls Worker-side), S-11 host policy and D11/D25/D27
credential/coordination choices. Present a concrete security/permissions/retry comparison and obtain
required product/spec approval before implementing that option. Umer’s question authorizes evaluation,
not a new host permission, token export or silent requirement change. Keep existing v1 available.

## Acceptance and work order

First complete the architecture comparison and smallest representative feasibility proof. For a retained
Worker send path, measure cold/warm uploads and sends on the actual Free deployment, with a range of
file sizes, exact downloaded hashes, no resource-limit errors, restart/expiry/429/unknown-result safety,
and daily request/D1 quota accounting. If direct sending is selected, require the corresponding real
browser lifecycle/security/recovery proof and verify any retained OAuth Worker fits Free.
No finite sample guarantees every request; record sample count, maxima and remaining risks.

Then resume Settings/mappings/guests and in-page integration. Figma remains a separate open gate:
strict whole-frame comparison, approved semantic differences recorded, no1:1 claim. No features,
file limits or acceptance checks are silently cut. If neither option is viable, return measured scope
tradeoffs for approval rather than upgrading or weakening privacy/retry safety.

Sources checked2026-12-09:
- [Cloudflare CPU limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Streaming guidance](https://developers.cloudflare.com/workers/best-practices/)
- [Notion authorization and client-secret exchange](https://developers.notion.com/guides/authorization/overview)
- [Authenticated file upload](https://developers.notion.com/reference/upload-file)

This is a documented plan/evaluation, not an implemented redesign. The dashboard above is genuine
user-supplied infrastructure evidence; no new product UI screenshot applies.
