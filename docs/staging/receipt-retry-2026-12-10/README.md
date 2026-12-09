# Real lost-receipt response test — 2026-12-10

The native driver drops exactly one successful HTTP200response for the owned report's staging
receipt. It does not intercept/create another page or alter request fields. Real card remains:
https://app.notion.com/p/431d8c3ba7158181b786ce5b512b891e

![Actual saved report after receipt response loss.](retry.png)

The draft's fields/both image hashes survive and reopen shows Retry. Retry fails to reach Card
created within180seconds. [Initial failure](initial-failure.json), [same-ID resumed failure](resume-failure.json).
No success/duplicate-safety completion is claimed; no new report is generated to work around it.

The independent [owned query audit](query-audit.json) isolates the problem: unprojected query
returns1page with only Name; explicitly requesting Reported by and Chirp ID returns both with
correct identity. The existing receipt validator correctly refuses the incomplete projection.
All transport requests in the resumed failure return200, then validation stops before saving a
new receipt. Notion MCP independently confirms the original card/ID/Triage. The guard holds at
1card in both audit queries, but normal native recovery is broken.

Next narrow fix: explicitly request receipt identity properties in the existing-page query, permit
only that exact bounded projection in direct/relay clients, add a provider-shape regression, then
reload the extension and recover this same report/card with exact downloads. Keep all identity,
source, duplicate and frozen-request guards. No new permission or paid/production change.

Fault state/network metadata exist only in diagnostic driver memory. No credentials/headers or
unrelated response bodies are exported. The diagnostic browser is closed and login/draft preserved.
Worker stopped/reopened before sending;0extension/2site errors recorded. No ordinary-network
root-cause/strict Figma acceptance claimed. Product code has not changed in this checkpoint.
