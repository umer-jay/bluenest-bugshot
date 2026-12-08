# P0-B — local contracts, draft recovery and Worker boundary

**Follow-up:** [local OAuth/session implementation](AUTH-RESULTS.md) supersedes this slice's KV-only
session lookup and pending-issuance status. Current runtime uses D1; this document preserves P0-B
evidence and transport/draft limits. Real send and extension auth wiring remain open.

_2026-12-08. Local boundary checks verified; real OAuth issuance and sending remain unavailable._

The screenshot transport now has a shared strict runtime schema: stable Chirp ID, destination/project,
title/description/priority, page URL/title and screenshot asset metadata. It rejects unknown fields
(including client-supplied Reported by), invalid IDs, unsafe URL credentials and bad media metadata.
This transportVersion1 envelope is not SPEC §5's full chirp-context.json version2 schema.
Optional composer fields/full captured-context transport follow their feature slices.

Draft helpers preserve fields, annotations, captured context, media references and the same Chirp ID
through network errors, reconnect errors and uncertain/interrupted sends. Corrupt stored records are
reported without deletion. Success requires a valid Notion receipt with the original ID. These
helpers use chrome.storage.session through WXT browser mocks in tests; they are not wired into the
preview and its manifest still requests no permissions. Actual blob storage, storage permission,
UI reopening and draft concurrency/double-submit acceptance remain to be implemented/approved.
Session storage survives service-worker restart, not full browser restart. No global flow state.

The separate new Worker implements a fail-closed POST /v1/chirps boundary:

- A43-character opaque bearer credential is looked up by SHA256 in a session KV binding. Missing,
  unknown or expired credentials return401 RECONNECT_REQUIRED. The session supplies a Notion-user
  binding/connection reference; a caller cannot set Reported by in the report.
- Origins/preflight are restricted to the configured extension origin. Configuration errors fail
  closed; metadata is bounded by bytes actually read (64 KiB), not a trusted Content-Length header.
- Invalid MIME, JSON or schema are rejected before any sending side effects. Responses are no-store
  and use readable error codes without reflecting credentials, KV contents or arbitrary exceptions.
- A valid request currently returns501 UNAVAILABLE. No card is created, no receipt fabricated and
  no Notion or other upstream called. Session issuance, rotation/revocation, OAuth reconnection,
  destination/asset ownership and durable send/idempotency are pending real implementations.

Tests seed synthetic sessions only in local Miniflare KV. `wrangler.test.jsonc` has an all-zero dummy
namespace ID, no secrets/resources and no staging/production environment. It is a test configuration,
not an approved deployment target. No new KV namespace was provisioned or production token reused.

## Verification

`npx --yes pnpm@10.23.0 check` passes type-checks, builds and24 tests:

- 2 generated-manifest identity/version/grant checks.
- 8 shared transport validation/receipt checks.
- 5 WXT fakeBrowser draft restoration/retry/corruption checks.
- 8 actual workerd/KV auth/origin/JSON/size/no-upstream boundary checks.
- 1 isolated Chromium popup/worker/reload smoke.

The browser extension remains16.87 kB with the same identity/version and no grants. Worker bundle
is approximately747 kB unminified after adding runtime schemas; no runtime/memory/speed acceptance
is inferred from this size. Validation code uses a separate shared package subpath and is not loaded
into the unused foundation popup.

Dependencies: Zod4.6.6, @cloudflare/vitest-plugin1.10.4, Worker types5.20261207.1 and its local workerd
runtime. Vitest5.1.2 failed to initialize the workerd runner despite satisfying the plugin peer range;
using5.0.4, the plugin's own development version, resolved it. All suites then passed together.
Added Web URL types and the Worker main-module type mapping during type-check integration.
Pinned install/lockfile updated; esbuild and workerd dependency build scripts are explicitly allowed.

Next is P0-C CI and staging preparation, while completing the real OAuth/session issuance design
before P0-D live sends. CI, deployed staging, a new Bugs database, real v2 sends and full SPEC
S-1/S-6.5/S-8/S-10 acceptance remain open. Capture integration stays held. Figma is not needed for
this backend work. All changes remain uncommitted; no deploy/push/new grants/SPEC changes.
