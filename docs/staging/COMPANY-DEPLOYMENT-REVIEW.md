# Company staging deployment review — 2026-12-09

Approved by Umer on2026-12-09 and deployed as version726bb56e-4696-4566-9505-37537c3ced8e.
The original review below is retained as the approved scope. [Live attempt](LIVE-RESULT.md) records
the current browser transport blocker; no live card acceptance yet. [AGENTS.md](../../AGENTS.md).

## Already prepared

- Account: Axel@bluenestagency.com, `5ece423fd08e9afa3c6641223740cd57`.
- Workers dashboard verifies `axel-ece.workers.dev`; Workers Free is current plan.
- New isolated D1: `chirp-v2-staging-auth`, `f6a863d2-65ce-4968-9515-0a23e8b9fd77`.
  Dashboard SQL console applied migrations0001/0002/0003 and the Wrangler-compatible migration
  ledger. Readback verifies all3 names,8 application tables, and notion_upload_id column.
  No existing databases were present; unrelated R2 buckets remain untouched.
- Separate Notion Chirp staging OAuth connection already exists. Added the company callback
  `https://chirp-v2-staging.axel-ece.workers.dev/v1/auth/notion/callback`.
  The old unused staging callback remains registered; production connection unchanged.
- Dedicated BlueNest staging Bugs schema/data source and Project=Chirp proof retained.
- [Exact proposed config](../../apps/worker/wrangler.company.review.jsonc) contains public IDs/vars
  only. Private default staging config targets the company D1 but keeps routing/sender disabled.
- Cloudflare has not received the OAuth secret/encryption key. Both are available in ignored local
  private storage, never in this review/config/git. Existing Cloudflare API token is old-account scoped
  and lacks deployment access; company-account deployment authentication is still required.

## Approval requested

1. Deploy only the new `chirp-v2-staging` Worker in the company account, exposing
   `https://chirp-v2-staging.axel-ece.workers.dev` on workers.dev. No custom-domain routes,
   preview URLs, production Worker changes, paid plan activation or R2 binding.
2. Supply `NOTION_CLIENT_SECRET` and `TOKEN_ENCRYPTION_KEY` as Worker secrets, and activate
   `SCREENSHOT_SEND_ENABLED=phase0-proof` with the fixed workspace/data source/project/fixture gates.
3. Apply [company-host.patch](company-host.patch) to the isolated v2 test build: replace only
   `https://chirp-v2-staging.umer-626.workers.dev/*` with
   `https://chirp-v2-staging.axel-ece.workers.dev/*`, and update the fixed API and native test URL.
   Same activeTab/storage/identity permissions, public key and version; no additional host retained.
   This is a new host grant and therefore requires explicit permission approval.
4. Run the real owned-fixture extension→Worker→Notion proof after deployment: consent access to the
   dedicated staging parent, capture/send, independently verify media/properties/reporter/Chirp ID,
   retained draft/retry behavior and observed service-worker errors. Measure/check free-plan runtime;
   if its10-ms CPU limit fails, report it instead of silently upgrading.

## Verification before approval

- Prior runtime check passes82 tests/types/builds, including50 no-R2 workerd/D1 and2 actual Chromium
  tests. Provider responses/native session remain synthetic; live v2 Notion card is still unverified.
- Company-config dry-run succeeds:824.05 KiB /131.83 KiB gzip, only D1 and the intended variables.
- `git apply --check docs/staging/company-host.patch` passes; patch is deliberately unapplied.
- No remote Worker, new extension host grant, secret upload, commit or push performed.
- Dashboard screenshot archive attempt failed: browser is not producing screenshot frames. Schema
  verification was read from the rendered console result table; no screenshot is fabricated.

## Reversal and practical limits

If the test fails, disable the new staging Worker’s workers.dev exposure/sender flag and revoke the
staging extension session. Preserve local drafts and the isolated D1 for diagnosis; delete nothing
in production. No charges or plan upgrade are approved by the deployment request.

The screenshot relay remains bounded to5 MiB. Transient memory buffering and unused Notion uploads
on interruption/concurrency are documented in [DIRECT-UPLOAD](../DIRECT-UPLOAD.md). Unknown card
creates stay conservative; complete S-8 automatic recovery is open. Native test host changes must
be applied and rechecked after approval. The frontend redesign follows the live P0-D gate in Phase1.
