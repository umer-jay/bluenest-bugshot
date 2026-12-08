# P0-D screenshot path: local preparation and activation review

_2026-12-08. Approved isolated grants and native capture/storage/retry verified; live Notion consent and staging send remain unverified._

This is a narrow developer proof of one screenshot through the new extension and Worker. It does
not implement the final Figma editor, Phase1 annotation/settings flows or the held context collector.
Umer approved the exact isolated-test grants with "commit and go ahead" after reviewing the patch.
The v2 test build now has activeTab/storage/identity and only the proposed staging host, and its
toolbar opens the proof screen. Production v1, extension identity/version and SPEC are unchanged.
No cloud resource was provisioned, real credential entered, Worker deployed or push performed.
Prepared foundation checkpoint:6576f08; this activation is committed separately.

## Prepared path

- `apps/extension/entrypoints/proof/` is the developer screen; the toolbar opens it after the approved activation; the existing readiness page remains at popup.html. The background accepts proof commands only from that exact extension page,
  rejects content-script senders and extra message fields, and serializes operations with Web Locks.
  No flow or credential state lives in worker globals; UI replies contain status, not bearer tokens.
- `src/auth.ts` restricts local/session storage to trusted contexts, saves the verifier/state before
  consent, validates the fixed return/state and redeems the one-use handoff. Interrupted completion
  can retry while its handoff is valid. A consumed/lost reply needs fresh consent; a stale credential
  can be omitted for that start while the expected workspace/person stays pinned locally. A changed
  identity is refused and the unwanted new session is revoked. Disconnect keeps screenshot drafts.
- `src/proof.ts` captures only `http://127.0.0.1:4173/fixture.html`, checks for tab/navigation changes
  and saves PNG bytes, report fields and reporter identity together in IndexedDB. Unsent drafts are
  not replaced. Send/retry reuses that screenshot, asset ID and Chirp ID and requires the same person.
  Browser/OS family, viewport and PNG-derived pixel ratio are included. Query/fragment, referrer,
  inputs, page title and custom logs are not collected. This omission test is not a collector masking pass.
- The [owned fixture](../tests/fixtures/fixture.html) has synthetic shapes/text and hidden personal-data
  markers; nothing personal is visible. `node scripts/proof-fixture.mjs` serves only that file on
  loopback port4173. It was not started for a live capture in this slice.
- `PUT /v1/assets/{id}` authenticates and checks the configured workspace, PNG type/signature/dimensions
  and5-MiB byte limit. Immutable owner/Chirp ID/hash bindings prevent replacement with another image.
  A private staging-only R2 object temporarily holds the PNG; D1 holds its metadata. R2 is used so
  Notion file uploads happen after the duplicate check and screenshot bytes do not occupy D1 rows.
- Gated `GET /v1/proof/config` and `POST /v1/chirps` accept only the configured staging workspace,
  data source/project and owned fixture. The sender checks Notion access, the complete SPEC §4.1
  property types, project/priority/required status options and provider-person identity. It uploads
  the image and a truthful version2 `chirp-context.json`, then creates properties and all proof body
  blocks in one request. Reported by comes from the session, not the submitted report. Empty context
  sections explicitly say they were not captured; this is not full S-5 acceptance.
- A D1 send ledger binds the request to its owner/destination/Chirp ID. A lease permits one create
  attempt. Known failures before creation safely release the lease. Unknown create outcomes query
  by Chirp ID on retry; they never blindly create another page. Matching saved receipts return the
  same URL. Original PNG bytes remain local on failure, and successful sends delete the temporary
  R2 object. Recovery via a duplicate query may retain an object until the bucket lifecycle removes it.
- All Notion operations use the person's encrypted Worker-side OAuth token and fixed Notion paths.
  A D1 integration-wide queue reserves400-ms request slots and persists Retry-After blocks on429.
  No access token or arbitrary upstream error is returned. This is the first screenshot slice, not
  a general Worker proxy, video uploader or Slack implementation.

## Current native verification after approval

`pnpm check` passes types/builds and75 tests:10 root,20 extension,43 workerd/D1/R2 and2 actual
Chromium tests. The native proof uses the new extension in a disposable profile, an owned loopback
fixture server and mocked staging HTTP responses. It verifies capture is refused before invoking
Chrome's action, then succeeds after the native action on the tab target. The resulting PNG has
fixture background pixels, correct dimensions and a retained SHA256. Real IndexedDB stores the
bytes; a failed upload preserves them, an actual extension reload restores them, and explicit retry
uploads exactly the same PNG and Chirp ID. Query/fragment/input marker strings are absent from the
serialized report. No observed console/page errors; owned browsers, server and profile are cleaned up.

Chrome's native storage access-level setters and `identity.getRedirectURL` run in this test. The
opaque session is synthetic and seeded only in that disposable profile; Notion consent, provider
sessions and Worker send responses are not live. The earlier workerd sender tests remain separate;
this does not prove the complete deployed new-extension→Worker→Notion flow or P0-D acceptance.

The first native runs exposed harness/action routing issues: use the CDP **tab** target, include
Chrome's popup `other` targets in the owned Playwright driver and set the final generated action via
WXT's late manifest hook. WXT's popup metadata had overridden the configured proof action. The
real capture then exposed Tab.height693 vs PNG height780 under the test viewport. Logical capture
height now derives from PNG pixels and the measured horizontal scale; a regression test covers it.
No new scripting or all-sites grant was needed. The final two browser tests pass in3.7s.

The generated manifest and policy tests enforce exactly the three approved permissions, the one
staging host and proof.html action. Bundle size is219.47 kB; no S-11 latency/memory claim. Native
capture APIs/IndexedDB are now verified for this owned fixture; full form, privacy, zoom/retina,
real consent/reconnect, provider API behavior, live card bytes and lifecycle breadth remain open.

## Preparation evidence before approval (checkpoint6576f08)


`npx --yes pnpm@10.23.0 check` passes types, builds and73 tests:10 root (2 manifest +8 shared),
19 extension (5 prior draft +8 auth +6 proof),43 workerd/D1/R2 (30 prior +13 screenshot), and1
actual Chromium popup/worker/reload smoke. The real browser also opens the compiled proof screen,
checks all buttons disabled and observes no console/page errors. It does not run privileged capture
or identity APIs. Extension APIs and IndexedDB are mocked (`fake-indexeddb6.2.9`); provider responses
are mocked. Storage access-level mocks and callback-overload typing were corrected during development.

Screenshot tests cover byte/hash preservation, failed-send retention, wrong identity/target/tab,
forged callback, reconnect/retry, immutable uploads, expiry/ownership/corruption, schema checks,
concurrent sends,503-after-save reconciliation, receipt-persistence loss and persisted Retry-After.
These exercise real local D1 migrations and R2 bindings, not a live Notion workspace or new Worker
process restart. The pre-existing real Chromium worker reload remains a separate smoke.

Frozen/offline install and staging dry-run pass. Wrangler4.171.1 reports824.21 KiB/131.90 KiB gzip
with dummy D1 and the proposed R2 binding; no deploy. Extension bundle219.36 kB, Worker esbuild
bundle792.3 KiB unminified; no S-11 timing/memory or production-readiness claim. Original v1 folders,
frozen SPEC, identity/version and WXT grant configuration are unchanged.

An uncertain create with no visible Notion match deliberately remains pending. The system cannot
prove an absent result means the create never happened; manual resolution may be needed rather than
risking a duplicate. This conservative behavior is not full automatic recovery acceptance for S-8.
Real Notion body/media bytes, API-version behavior, fresh consent/reconnect and the P0-D receipt still
need independent live verification. Full form/annotation/context/privacy acceptance remains in its phase.

## Approved isolated extension activation

The [reviewed permission patch](approvals/phase0-proof-permissions.patch) records the approved intent.
It has been applied, with a late WXT manifest hook to preserve the generated proof action:

| Change | Reason |
|---|---|
| `activeTab` | Capture the user-invoked owned test tab; no persistent all-sites access |
| `storage` | Trusted-context-only opaque session and temporary login state |
| `identity` | Open Notion consent and receive the fixed chromiumapp return |
| `https://chirp-v2-staging.umer-626.workers.dev/*` | Communicate only with the proposed staging Worker |
| Toolbar popup → `proof.html` | Run proof actions from the toolbar's active-tab grant |

The hostname is proposed from the existing account's public workers.dev suffix, not a verified
staging deployment. Use only a disposable Chrome profile with this v2 build; the shared key/version
remain unchanged. This approval concerns the isolated test build, not distribution or Worker deployment.
[AGENTS.md](../AGENTS.md) required the explicit permission approval; it is now recorded. Exact
manifest-policy/Chromium expectations were updated and native capture/storage/reload/retry verified.
Real identity consent remains part of the live staging check.

## Staging prerequisites before deployment approval

The closed template leaves `SCREENSHOT_SEND_ENABLED` unset, so default valid sends still501.
It proposes `chirp-v2-staging`, D1 `chirp-v2-staging-auth` and private R2 `chirp-v2-staging-media`.
Before a live test, review the concrete account/IDs, enable only the proposed staging route, apply
both D1 migrations, and enforce a one-day R2 object lifecycle with public access disabled. Add the
real approved workspace/data-source UUIDs, project select option and flag `phase0-proof`; do not reuse
production IDs or tokens. R2 orphan/failed assets are private but need that lifecycle because an
application expiry check does not delete bytes. No R2 resource or lifecycle has been created here.

Use a separate staging Notion OAuth integration, exact callback
`https://chirp-v2-staging.umer-626.workers.dev/v1/auth/notion/callback`, its Worker secrets and a
fresh dedicated Bugs database with SPEC §4 schema. These concrete integration/resource values and
approval are still pending; the template alone is not deploy-ready. Then run the **new extension**
through real consent/capture/send and independently verify properties, owner, image/context bytes,
privacy markers, one card per Chirp ID and the real URL. Only that evidence completes P0-D.
