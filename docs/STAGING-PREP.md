# P0-C: CI, staging and OAuth preparation

_2026-12-08. CI/staging prepared and OAuth implemented locally; GitHub execution, provisioning and live sign-in/send are unverified._

Current concrete provisioning status: [STAGING-SETUP](STAGING-SETUP.md). R2 activation is blocked;
the resource table below is the earlier preparation baseline.

Current auth and sender implementation/evidence: [AUTH-RESULTS](AUTH-RESULTS.md),
[SCREENSHOT-PROOF](SCREENSHOT-PROOF.md). The latter supersedes the earlier next-slice/status notes below.

## Credential-free PR checks

[Foundation checks](../.github/workflows/ci.yml) runs on PRs, pushes to main/the current publication
branch and manual dispatch. It installs the frozen pnpm lockfile, bundled Chromium with Linux
libraries, runs `pnpm check`, then bundles the staging template with Wrangler's `--dry-run`.
Actions are pinned to resolved commit SHAs. The job has read-only repository access, no persisted
checkout credential, no environment secrets, no deployment step and no uploaded browser profiles,
traces or screenshots. Credentialed acceptance is explicitly reported as **Not run**.

Local reproduction (Node/pnpm from [ONBOARDING](ONBOARDING.md#v2-foundation-development)):

```sh
npx --yes pnpm@10.23.0 install --frozen-lockfile
npx --yes pnpm@10.23.0 exec playwright install chromium --no-shell
npx --yes pnpm@10.23.0 check
npx --yes pnpm@10.23.0 --filter @chirp/worker staging:dry-run
```

GitHub additionally uses `playwright install --with-deps` on Ubuntu 24.04. Local macOS results
cannot prove that Linux job passes. A real GitHub run requires an authorized push/PR; none made here.

## Reviewable environment diff

| Area | Current prepared configuration | Change needed before a live v2 test |
|---|---|---|
| Worker | Separate `chirp-v2-staging` [template](../apps/worker/wrangler.staging.example.jsonc), existing foundation entry point | Approved Cloudflare account and staging-only endpoint; current boundary still returns501 |
| Routing | `workers_dev: false`, `preview_urls: false`, empty routes | Proposed endpoint `https://chirp-v2-staging.<account-subdomain>.workers.dev`; replace placeholder with verified account and review enabling only that staging route |
| Transactional auth | D1 binding `AUTH_DB`, proposed database `chirp-v2-staging-auth`, dummy ID and local migration | Locally tested; add approved staging-only resource ID and apply migration after approval; no production binding |
| Temporary media | Proposed private R2 binding `MEDIA`, bucket `chirp-v2-staging-media`; not provisioned | One-day lifecycle, public access off and reviewed staging-only binding before live use |
| Notion | No IDs or tokens in template | Separate staging OAuth integration and dedicated test parent/Bugs database; schema exactly SPEC §4.1 |
| Extension | Existing ID `gmknjfdedebmobcefndohefichghmdfj`; no manifest changes | Review exact staging host plus required Phase0 test permissions when real test sender is prepared; user approval required |
| Production | Original `worker/` and v1 extension unchanged | No change; no production migration or deployment in this slice |

The template is not deploy-ready: its dummy binding and closed routing are intentional. No root
Wrangler default or deploy script is supplied. `staging:dry-run` only bundles; it does not validate
account access, create resources or prove OAuth works. A future ignored `wrangler.staging.jsonc`
will hold reviewed concrete configuration, not copied production resource IDs. Secrets belong in
staging Worker secret storage, never config, command arguments, chat or CI artifacts.

## OAuth/session implementation

This implements S-1.1, S-7.2 and S-8 under D11/D20; it does not reuse v1's `/token` endpoint.
Worker endpoints below are implemented and locally tested; the extension flow is still unwired.
See [verification and limits](AUTH-RESULTS.md).

1. Extension creates a random login verifier and retains it in session storage; sends only its
   SHA-256 challenge to `POST /v1/auth/start`. Require the exact extension origin and bounded JSON;
   rate-limit starts. Worker generates an independent random state and stores its hash, challenge,
   expiry (10 minutes) and fixed return destination. Return only the Notion authorization URL; the extension records its returned state before opening consent.
2. Notion redirects to the fixed staging Worker `/v1/auth/notion/callback`, registered on the
   separate staging integration. Check state, expiry and provider denial; atomically claim the login
   before exchanging the code. No caller-controlled callback/redirect URL. Notion client secret,
   access token and refresh token stay on the Worker. Validate workspace and `owner.user.id` from
   the provider response; never accept reporter identity from the extension or use the bot ID.
3. Store the connection and an expiring, hashed, one-use handoff code. Redirect only to
   `https://gmknjfdedebmobcefndohefichghmdfj.chromiumapp.org/chirp-auth` with that handoff and state.
   Extension validates its pending state, then `POST /v1/auth/complete` presents handoff + verifier.
   Atomically consume it and mint a random32-byte/base64url bearer, compatible with the existing
   43-character format. A stolen redirect alone cannot redeem without the verifier. The bearer
   and Notion tokens never go in redirect URLs. Auth responses use no-store; no credential logging.
4. Persist only bearer hashes server-side, scoped to connection/workspace/person. Extension stores
   its opaque credential privately; content scripts never receive it. Successful authenticated use
   advances a30-day inactivity deadline. Revocation/expiry are checked against primary storage on
   every protected route. On expiry return RECONNECT_REQUIRED and preserve the draft. Reconnect
   proves the same workspace/person before retrying the original draft; account changes require
   explicit destination review and must not silently send as another reporter.
5. `GET /v1/auth/session` returns safe workspace/person display fields, never raw Notion tokens.
   `DELETE /v1/auth/session` revokes the current local session atomically. Reconnect replaces the
   affected connection generation so stale sessions cannot authorize uploads or sends. Provider
   revocation/invalid_grant fails closed. Disconnect/reconnect behavior must have local tests.
6. Serialize refresh per connection with a transactional lease/generation. Store the rotated token
   pair together before resuming callers. Provider refresh success followed by persistence failure
   is an uncertain outcome: block that connection and require reconnect rather than racing/reusing
   an obsolete refresh token. Do not hold an SQL transaction open during a provider network call.

Implemented persistence: D1 primary reads and conditional writes/transactional batches for
`oauth_attempts` (state hash/challenge/expiry/claim state), `handoffs` (code hash/attempt/expiry),
`connections` (workspace/person/generation/encrypted token pair/refresh state), and `sessions`
(credential hash/connection/generation/last-use/expiry/revocation). Unique hashes and conditional
updates prevent replay. Encrypt token pairs with AES-GCM, a fresh nonce and connection-bound
associated data; staging-only `TOKEN_ENCRYPTION_KEY` is a32-byte key stored as a Worker secret.
Also require staging `NOTION_CLIENT_ID`/`NOTION_CLIENT_SECRET`; the fixed callback URL is configuration.
The local migration and key/version checks pass; provisioning remains pending.

KV is eventually consistent and cannot provide atomic single-use state or immediate revocation.
The P0-B KV tests prove only the local boundary, not this lifecycle. The implementation now uses
transactional storage for issuance; do not treat an origin header as identity. Sending must
independently authorize the destination and asset ownership. Durable card idempotency remains a
separate S-8 implementation gate; an auth database alone does not solve ambiguous Notion creates.

## Verification and remaining gates

- Frozen/offline install passes. `pnpm check` passes types, builds and46 tests, including the real
  disposable-Chromium worker reload smoke with no observed console/page errors.
- Actionlint1.7.12 validates the workflow (release checksum verified; shellcheck unavailable).
  Wrangler4.171.1 staging dry-run passes:793.60 KiB upload bundle/125.26 KiB gzip, dummy D1 binding,
  explicit dry-run exit. No live credentials or resource creation used. GitHub/Linux execution is unverified.
- Verified local auth tests: success and provider denial; tampered/expired/replayed state; wrong verifier;
  concurrent callback/handoff consumption; malformed identity; failed persistence; session expiry,
  revocation and reconnect; concurrent refresh and uncertain provider outcomes; secret-safe errors.
- Before deployment approval: wire extension auth and implement the real screenshot sender, supply concrete
  account/host/resource IDs, exact callback/manifest diff and SPEC §4 database schema checks. Review
  the complete staging-only change. Provision/deploy only under explicit approval.
- P0-C is prepared locally, not complete in GitHub or deployed. P0-D needs the real authenticated
  new-extension→staging→Notion screenshot, independent properties/media/privacy checks and proof URL.

## Sources checked on 2026-12-08

- [Playwright CI](https://playwright.dev/docs/ci-intro) and [extension testing](https://playwright.dev/docs/chrome-extensions).
- [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) and
  [environment isolation](https://developers.cloudflare.com/workers/wrangler/environments/).
- [Notion authorization](https://developers.notion.com/guides/authorization/overview): provider state,
  token exchange, OAuth owner identity and token refresh.
- [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/) and
  [D1 primary/session behavior](https://developers.cloudflare.com/d1/worker-api/d1-database/).
