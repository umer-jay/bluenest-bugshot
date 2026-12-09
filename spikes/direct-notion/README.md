# Direct Chrome → Notion feasibility proof

2026-12-09. Umer approved testing direct sending after choosing Workers Free. This isolated proof
is **not wired into the editor** and does not replace the deployed product send path or amend SPEC.

## Credential and execution boundary

- A new `/v1/direct-proof/access` broker is disabled unless `DIRECT_NOTION_PROOF_ENABLED=1`.
  It requires the configured extension origin, active session/generation, the owned proof workspace,
  no body/query and the existing integration-wide queue. Primary authorization runs after waiting.
- Only the individual provider access token is released, with pinned person/workspace/destination.
  Provider refresh token and OAuth application secret stay server-side. Access token exists only
  in the background request closure; it is absent from local/session storage, IDB, errors and output.
- **This is a full provider bearer, not a scoped/expiring Chirp upload capability.** A copied token
  can access every page granted to that Notion connection until Notion invalidates it. Worker logout
  cannot retroactively revoke an already copied bearer; the broker is a cooperative client check.
  Credential theft, extension compromise and post-disconnect revocation require a production review.
- The driver temporarily adds only `https://api.notion.com/*` to the ignored built manifest and adds
  an isolated background bundle. No tracked/product grant, key or release version changes. Restore
  and reload the original manifest/background in `finally`; the retained private profile stays intact.
- No runtime message handler or token UI exists. Only the controlled trusted-background diagnostic
  calls the proof. Never expose the sender to content scripts. Do not log authorization headers.

## What it tests

Local IDB holds immutable owned synthetic blobs, SHA256, multipart progress and one Chirp ID.
The sender hashes locally, calls the fixed Notion API origin directly, denies redirects, and obtains
a fresh broker permit for every provider request. Files over20MiB use10MiB parts. An unknown part
starts a new provider upload; a lost completion response is reconciled by GET. Retry-After persists.
Every create is durably marked uncertain first; retry queries the same Chirp ID, returning an existing
card or holding an absent result, never blindly creating a second card. Web Locks serialize the proof.
This conservative hold preserves safety but is not full automatic S-8 recovery.

The real diagnostic prepares a generated PNG and valid22MB PDF, reloads before sending, uploads
without file bytes traversing Cloudflare, reloads after success, and checks repeat causes no provider
request. Independent page/query/download checks verify one row, reporter, exact lengths and hashes.
The screenshot of the owned Notion card is evidence of the receipt, not a Figma UI change.

## Checks and guarded live procedure

`pnpm check`; `pnpm exec tsc -p spikes/direct-notion/tsconfig.json`;
`node --check scripts/direct-notion-live.mjs`.
Six root sender tests cover multipart bytes, lost-create/empty-query safety, unknown parts, durable429,
identity/revocation and frozen-file guards. Four real-workerd broker tests cover default-off/explicit
origin/auth/workspace/input gates, no refresh/client-secret export, post-queue revocation and errors.

Before running live: verify company target/settings and retain rollback; deploy with the temporary
proof flag enabled. Start a metadata-only Wrangler tail, then run from the repository root:
`CHIRP_FORCE_IP=104.21.90.161 node scripts/direct-notion-live.mjs`.
The IP is the existing isolated IPv4 diagnostic, not a normal networking solution. No fresh login is
requested automatically. Private results go under ignored `secrets/chirp-staging/direct-notion`.
Disable the broker flag after the experiment and verify settings/readback and original build restoration.

## Not accepted by this proof

No full editor migration, Settings/catalog direct API, automatic401 refresh, revoked-provider-token
semantics, cross-device coordination, comprehensive ambiguous-create recovery, Slack, video, broader
file limits, full beta acceptance or Figma parity. Current local proof is limited to3 files/32MiB each;
this does not reduce the signed-off product limits. Provider401 pauses with files retained rather than
rotating credentials unsafely. Active/auth/refresh route CPU must be measured separately: removal
of Worker file traffic is not evidence that all remaining auth routes meet10ms.

Sources: [Notion OAuth](https://developers.notion.com/guides/authorization/overview),
[authenticated file upload](https://developers.notion.com/reference/upload-file).

## Verified live result

[Real receipt and remaining limits](../../docs/staging/direct-notion-live-2026-12-09/README.md):
exact PNG/22MB PDF, one card, reload/repeat safety and15successful broker samples2–8ms.
Temporary export disabled and original installed build restored; product integration remains next.
