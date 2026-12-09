# Real lost-receipt response test and fix — 2026-12-10

**Current result: direct native Retry recovered the original card after the projection fix.**
Initial failures below remain preserved. No additional report was allocated during recovery.

## Verified fix

Existing-page queries now explicitly project Reported by and Chirp ID. Direct and relay client
allowlists admit only that exact POST projection; identity/source/duplicate/frozen-request guards
stay intact. The provider fixture now reflects title-only default results:1of8direct tests fails
before the fix, and the full238checks/types/builds pass after it. [Validation](checks.json).

After rebuilding and explicitly reloading the extension, native Retry reaches Card created with
the original page URL and the same Chirp ID. [Native trace](recovered.json) has no page-create or
file-upload request during recovery. [Independent query/downloads](verified.json) find exactly
1card; both complete3,340,711-byte files match SHA256
006294ca90eacc78b427fd1ce77a0e8bd3ebf576dca057d2e207506ab491a8ab.

![Actual successful same-report recovery after rebuilding/reloading.](recovered.png)

Direct recovery is verified against the existing deployed broker; no Worker deploy was needed.
The matching relay-client allowlist/shared fix passes local Worker tests and is now [deployed/readback verified](../relay-projection-2026-12-10/README.md).
A fault-specific live legacy recovery check remains unverified. No paid/new permission,
production/main/version change. Existing Figma and broader networking/Phase1 gates stay open.

## Initial failure, retained for evidence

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

The prepared fix was: explicitly request receipt identity properties in the existing-page query, permit
only that exact bounded projection in direct/relay clients, add a provider-shape regression, then
reload the extension and recover this same report/card with exact downloads. Keep all identity,
source, duplicate and frozen-request guards. No new permission or paid/production change.

Fault state/network metadata exist only in diagnostic driver memory. No credentials/headers or
unrelated response bodies are exported. The diagnostic browser is closed and login/draft preserved.
Worker stopped/reopened before sending;0extension/2site errors recorded. No ordinary-network
root-cause/strict Figma acceptance claimed. This describes the initial checkpoint; the verified fix is recorded above.
