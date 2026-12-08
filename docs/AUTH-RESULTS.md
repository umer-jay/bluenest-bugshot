# Local OAuth and session lifecycle

**Follow-up:** [screenshot proof preparation](SCREENSHOT-PROOF.md) now implements the extension auth
path and gated sender locally. Native capture/storage/identity redirect/reload/retry now pass under approved test grants; real
Notion consent and live send remain unverified.
The evidence below preserves the earlier Worker-only slice.

_2026-12-08. Worker implementation verified locally; Notion consent and extension sign-in remain unverified._

The v2 Worker now implements the [staging auth design](STAGING-PREP.md#oauth-session-implementation)
using D1 primary queries, conditional updates and transactional batches. There is no KV fallback.
The production v1 Worker/extension and frozen SPEC are unchanged. No resource was provisioned,
secret entered, permission added, version bumped, commit made or deployment/push performed.

## Implemented

- `POST /v1/auth/start`: exact extension origin, bounded strict input, ten starts per IP hash/minute,
  hashed random state with10-minute expiry and client verifier challenge. An existing credential
  can pin reconnect to its workspace/person, including after inactivity expiry; it does not authorize
  sends. Unknown/revoked/superseded credentials cannot start that pinned reconnect.
- `GET /v1/auth/notion/callback`: fixed configured callback, atomic one-use state claim, provider
  denial, bounded/timed token exchange, validated provider workspace/person identity, no bot attribution.
  Fresh consent tokens are encrypted into a two-minute verifier-bound handoff; they do not replace
  the active connection until redemption. Return is fixed to the existing extension's chromiumapp URL,
  with handoff/state in the fragment, no bearer or provider tokens and no-referrer/no-store headers.
- `POST /v1/auth/complete`: atomic one-use handoff redemption, token-pair promotion and opaque bearer
  issuance. Concurrent redemption creates one session; a failed batch rolls back and can be retried
  while the handoff is valid. Reconnect creates a new generation, invalidating old sessions.
- `GET/DELETE /v1/auth/session`: safe display metadata or immediate local revocation. Credentials are
  hashed server-side. Protected use slides a30-day inactivity expiry. Last-session disconnect clears
  the stored token pair; it does not call Notion's provider-side revoke API.
- Internal `refreshNotionToken`: conditional per-connection lease, paired token rotation and persistence
  before access is returned internally. Concurrent refresh refuses to race. Uncertain outcome or a
  stale interrupted lease requires reconnect; logout/reconnect during refresh cannot restore the old
  generation. No raw-token or public refresh endpoint exists.
- AES-GCM token envelope with fresh nonce, explicit format/key ID and connection/generation-bound
  associated data. Wrong keys, context, envelope version or tampering fail. Current support is one
  active key; old key IDs require reconnect. A seamless multi-key rotation procedure is not implemented.
- Checked-in [D1 migration](../apps/worker/migrations/0001_auth.sql). Both test and closed staging
  templates now bind `AUTH_DB` with dummy IDs; staging secrets/callback remain unset and routes off.

## Verification

`npx --yes pnpm@10.23.0 check` passes types, builds and46 tests:2 manifest,8 shared transport,
5 extension draft mocks,30 actual workerd/D1 tests (8 send-boundary +22 auth),1 actual Chromium
popup/worker/reload smoke. No observed browser console/page errors. Provider responses are mocked;
there is no external Notion authentication in this run. D1 migrations run through Cloudflare's
migration test helper; the initial multiline `D1.exec` harness failed before tests and was replaced.

Auth checks include origin/input/config bounds; concurrent start limits, callback and handoff
replay; wrong/expired verifier/state/handoff; provider denial, malformed identity and timeout;
callback/completion persistence failures; inactivity and same-person reconnect; different-person
rejection; revocation; encrypted storage/no-token responses; refresh concurrency, uncertain outcome,
persistence failure, stale lease and logout/reconnect during an outstanding refresh. The runtime
HTTP binding also verifies session retrieval and the protected send boundary. Worker interruption
is represented by a stale persisted lease, not a newly claimed live restart experiment.

Wrangler4.171.1 staging dry-run passes with D1:793.60 KiB bundle/125.26 KiB gzip; no deploy.
GitHub/Linux CI execution remains unverified. v1 folders/SPEC have no diff; manifest checks preserve
identity/version and empty grants. This is local lifecycle evidence, not complete S-1/S-8 acceptance.

## Remaining work

The toolbar preview still has no Connect UI, identity/storage permission or staging host access.
Implement the extension-side verifier/state persistence and reconnect identity handling before a
real browser OAuth test; do not expose the opaque bearer to content scripts. The existing draft
helper is still unwired, so full close/reopen/reconnect draft behavior has not been demonstrated.

Next prepare the narrow Phase0 screenshot sender and extension auth flow, asset/destination
ownership and actual Worker send/idempotency. Make the exact manifest/staging diff reviewable before
requesting the required permissions/deployment. Then verify fresh consent, same-person reconnect,
provider revocation, real owner attribution and the complete P0-D new-extension→staging→Notion card.
These gates still need a staging-only OAuth integration, approved resources and a dedicated Bugs
database with SPEC §4 schema. Existing v1 grants/tokens are not a shortcut.

The start path removes expired attempts/handoffs when a subsequent start occurs; there is no
scheduled cleanup or complete retention/key-rotation operations runbook yet. The application
inactivity policy is enforced locally; real provider lifetime/refresh behavior remains a live check.
Send requests still return501 after authentication: no card or fake success is produced. Capture
integration stays held by its separate Inconclusive result; final Figma UI remains Phase1 work.
