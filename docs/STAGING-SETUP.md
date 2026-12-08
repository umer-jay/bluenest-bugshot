# Concrete staging setup — 2026-12-08

Status: partially provisioned; R2 account activation blocks the remaining setup. No Worker deployment or push.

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
