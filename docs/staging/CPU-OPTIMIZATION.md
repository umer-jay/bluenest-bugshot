# Send CPU optimization prepared — 2026-12-09

**Approved deployment and real two-image receipts verified; CPU gate still fails.**
Source3c113d7 is active as`73e90a8f-e267-47c8-ac34-2047129ca779`, deployment
`a7bfceb9-3b20-40a4-8912-d8209a6bf653`. Direct settings readback matches before deployment;
previous version`e3255be8-84e4-485f-a98e-f4f417944786` is the rollback reference.
[Deployment evidence](cpu-deployment-evidence.json) · [actual live result](cpu-live-2026-12-09/README.md).
Actual send CPU34ms first/23ms repeat exceeds the recorded10-ms budget. No demonstrated CPU
improvement; cold isolate status is unverified. Wrangler22ms startup is a separate metric.
The first gesture failed and sent an unannotated pair; the repeat exercised tools/pixelation/crop
and both downloaded files match exactly. The review below records the original preparation.

Before this optimization, the last real send used21ms CPU. Removing repeated cryptographic work does not establish a new
CPU value or pass the recorded10-ms project budget.

## Problem and change

An actual-workerd test on the prior implementation confirmed2 token decryptions for one new PNG
upload and6 for a fresh send. Every Notion call imported the AES key, decrypted the same envelope
and validated the same token pair again. The new request-scoped Notion client reuses its decrypted
access token only while the encrypted pair and encryption-key configuration remain identical.

Each new incoming upload/send constructs its own client. Nothing is cached across requests or
sessions, and nothing is persisted as plaintext. Each provider attempt still waits for its queue
slot and then reads primary D1 to check session expiry, revocation, generation, connection status
and refresh lease. A changed envelope is decrypted again. A401 performs the existing serialized
refresh; the retry reads the newly persisted envelope. API validation, upload bytes/roles, destination
schema/person checks, immutable request hash, send lease and uncertain-create reconciliation are retained.

This removes redundant decryptions, not authorization checks, rate limiting or provider calls.
The normal send still makes6 provider calls. Both single- and two-image local flows pass with1
send decryption; each new image upload uses1 instead of2. Token rotation can legitimately add more.
No claim is made that this work is the sole cause of the prior21ms CPU measurement.

## Verification

- Baseline workerd test:2 upload decryptions /6 send decryptions; full56 Worker checks passed
  before implementation. This was operation counting, **not CPU timing**.
- Final `pnpm check`:118 checks (16 root,33 extension,66 Worker,3 actual Chromium), all type checks
  and builds pass. Native extension reload/console/drafts/dual-output/retry checks pass.
- Added regressions cover both image paths; logout, expiry, generation changes, disabled connections,
  active refresh lease, encrypted-pair rotation, fresh-client isolation, key changes,401 refresh,
  and logout while waiting for a queue slot. The latter proves cached plaintext cannot bypass the
  authorization read after the wait.
- Existing company-config deployment dry-run passes:826.27 KiB /132.53 KiB gzip, existing D1 and
  variables only. Dry-run exits without deploying. No UI/manifest/version/migration/secret change.

[Structured evidence](cpu-optimization-evidence.json). Runtime files: `apps/worker/src/notion.ts`
and `screenshot-send.ts`; tests: `apps/worker/tests/screenshot.test.ts`.

## Concrete staging action for approval

Deploy this committed optimization only to `chirp-v2-staging`, company account
`5ece423fd08e9afa3c6641223740cd57`, existing host
`https://chirp-v2-staging.axel-ece.workers.dev`, using the unchanged
[`wrangler.company.review.jsonc`](../../apps/worker/wrangler.company.review.jsonc).
No plan upgrade, R2, new permission, host, key, variable, secret or database migration is proposed.
The last recorded active version is`e3255be8-84e4-485f-a98e-f4f417944786`; this is not a new remote
read. Before deployment, read back current settings/version and retain the actual rollback reference.

From `apps/worker`, **after explicit approval**:

```sh
npx --yes pnpm@10.23.0 exec wrangler deploy --config wrangler.company.review.jsonc
```

Then verify health/capabilities, run real owned-fixture two-image reports and independently verify
card identity and both downloads. Record cold/warm deployed CPU separately from wall time, provider
errors and IPv4 diagnostic conditions. A single successful report does not guarantee Free-plan
reliability. Do not change the recorded budget or declare acceptance without actual measurements.
Keep synthetic local operation counts distinct from live CPU evidence.

AGENTS.md: “Never do any of these without the user's explicit approval: … deploy the Worker.”
Deployment was subsequently approved and completed as recorded above. Production v1 remains separate.
