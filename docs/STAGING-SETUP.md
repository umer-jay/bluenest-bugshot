# Concrete staging setup — 2026-12-08

Status as of 2026-12-09: original staging resources remain in Umer’s account. Access to Axel’s company account (`5ece423fd08e9afa3c6641223740cd57`) is verified and R2 is already enabled there. Review direct-to-Notion upload without R2 before more provisioning. No migration, Worker deployment or push. The inventory below records the original setup.

## Verified live receipt — 2026-12-09

[Actual native screenshot-to-Notion result](staging/LIVE-SUCCESS.md) is verified, including downloaded
image hash/properties/reporter. Current version0d04837d-c140-42da-aeca-f3c8673321c1 includes the
required fetch_redirect_error flag.83 checks pass. General IPv6 compatibility and free-plan CPU
remain open: successful sends needed an isolated IPv4 diagnostic and measured above10-ms CPU.
No paid upgrade/R2. Earlier blocked statuses below are historical.

## Live status — 2026-12-09

Umer approved deployment and the exact new host grant. Staging is deployed with its two secrets and
proof gate at https://chirp-v2-staging.axel-ece.workers.dev, version726bb56e-4696-4566-9505-37537c3ced8e.
HTTP/1.1 health/auth-start pass; the actual native Chrome flow fails before consent with a connection
reset. [Observed result and real screenshot](staging/LIVE-RESULT.md). No real v2 card or CPU acceptance.
Preparation50c5487, hostc09c9bb, deployment1e2dc81 and live diagnosticfa07868 are committed; no push.
The earlier review/pending-deployment notes below are historical. No R2 or paid-plan activation.

## Company setup ready for review — 2026-12-09

The company staging D1 now exists: `f6a863d2-65ce-4968-9515-0a23e8b9fd77` in account
`5ece423fd08e9afa3c6641223740cd57`. All3 migrations and ledger names were applied/verified through
the dashboard console. Workers suffix `axel-ece.workers.dev` is verified. The company callback was
added to the separate Notion staging connection. No existing resource was migrated or deleted.
The old-account D1 remains separate; the previous inventory below is retained as history.

[Concrete deployment and host approval review](staging/COMPANY-DEPLOYMENT-REVIEW.md) includes
public config and an unapplied host patch. Company dry-run passes824.05 KiB/131.83 KiB gzip.
Private staging config now targets the company D1 and keeps routing/sender disabled. No R2 binding.
Worker secrets remain local; company deployment credentials and explicit deployment/host approval
are pending. Live consent/card/free-plan CPU remain unverified. No billing/deploy/permission change.

## Current design — 2026-12-09

[Direct Notion relay](DIRECT-UPLOAD.md) is implemented locally and passes82 checks/types/builds.
No R2 bucket or lifecycle is needed for this screenshot proof. The private config now
has company D1 only and remains closed; the separate review config proposes activation. Migration0003
is applied in the new company D1, while the old-account database remains unchanged. Company D1/Workers hostname/callback and exact extension host access still
need a concrete review before deployment. The inventory and original resume list below are historical;
R2 activation and bucket setup are no longer prerequisites.

## Resource inventory

| Item | Value / verified state |
|---|---|
| Cloudflare account | Umer@bluenestagency.com’s Account, `626468f43907cfd5742053e19db9eec5` |
| D1 | `chirp-v2-staging-auth`, `2be1813d-f5e4-41c6-b31c-3ac0024c5945`; newly created, both migrations applied remotely |
| R2 | Proposed `chirp-v2-staging-media`; not created. API403/code10042: “Please enable R2 through the Cloudflare Dashboard.” |
| Retention | Pending: private bucket, no public domain, lifecycle `proof/` deletion after86400 seconds |
| Notion staging parent | [Chirp v2 staging — P0-D](https://app.notion.com/p/430d8c3ba715818f8aaac45e0e74145d) |
| Bugs database | [Bugs — Chirp staging](https://app.notion.com/p/430d8c3ba715811fb983c6e5d2d7518c) |
| Data source | `430d8c3b-a715-8107-8800-000b3681e3c8`; all12 property types and select options verified against SPEC §4 |
| Workspace | BlueNest, `d6caf3b2-2c7d-453e-a7b3-091050cda9ac` |
| OAuth connection | Chirp staging; client ID `430d872b-594c-8180-8c19-0037b199361d`; installable only in BlueNest |
| OAuth capabilities | Read/Insert content and user information without email; Update content and comments off; persisted after reload |
| Callback | `https://chirp-v2-staging.umer-626.workers.dev/v1/auth/notion/callback` registered on the new connection |
| Route | Proposed staging host only; not deployed. Account-subdomain API read denied by restricted token; suffix matches existing v1 public host but remains to verify in dashboard |

Secrets are stored only in ignored private local files. No credentials are in this record, config,
command arguments or git. The supplied Cloudflare token has staging preparation scopes, not Worker
script deployment scopes. Existing production connection, QA database, v1 Worker and SPEC unchanged.
OAuth consent/install and granting this integration access to only the staging parent remain pending.

## Prepared configuration and verification

Ignored `apps/worker/wrangler.staging.jsonc` holds the actual account/D1 binding and public Notion
IDs/callback. It keeps workers.dev and preview URLs disabled, routes empty, and the sender flag unset.
Its R2 binding names a bucket that does not exist yet. The checked-in example remains credential-free.
Wrangler4.171.1 concrete-config dry-run passed:824.21 KiB /131.90 KiB gzip. This bundles locally;
it does not verify the nonexistent R2 binding or live OAuth. Both D1 migrations passed remotely.
No runtime code or manifest changed; previous75-test native/local result remains the last full run.
No new extension reload is needed for this documentation/resource-only slice; live verification is open.

## Resume

1. Browser sign-in via the existing Google session succeeded. R2 activation page is open in the
   shared browser, with $0 due now, free monthly limits and metered overage, automatically renewing.
   Umer approved activation and the subscription button was clicked. Cloudflare redirected to
   `/r2/checkout/payment` and requires a card plus billing address before the final Activate R2 step.
   Checkout is open in the shared browser for Umer to enter payment details. No subscription is
   activated yet. Then finish bucket setup.
2. Create the private staging bucket, verify public access off, apply and read back the one-day
   `proof/` lifecycle. Verify account Workers subdomain from the dashboard.
3. Review concrete deployment changes: staging-only workers.dev route, the two Worker secrets,
   `SCREENSHOT_SEND_ENABLED=phase0-proof`, and the real D1/R2 bindings. Keep logs/previews off.
   Obtain explicit Worker deployment approval under AGENTS.md before publishing anything.
4. After deployment: real extension consent selecting only the staging parent, capture the owned
   fixture, send, and independently verify the real card/media/properties/identity/Chirp ID.
   P0-D and full S-8 unknown-create recovery remain incomplete.
