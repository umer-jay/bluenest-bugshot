# Two-image staging deployment review — 2026-12-09

**Approved and deployed on2026-12-09.** Active version
`e3255be8-84e4-485f-a98e-f4f417944786`, deployment`bac7e64b-a821-4f63-ae95-3e445941d35f`.
Remote bindings, secrets names, compatibility, usage model and unrelated settings match the
pre-deployment snapshot. Previous version`0d04837d-c140-42da-aeca-f3c8673321c1` is the rollback reference.
[Real two-image receipt](DUAL-OUTPUT-LIVE.md) is independently verified with exact downloaded bytes.
Send CPU21ms keeps the project CPU-budget gate open. The prepared review below is retained.
[Implementation/evidence](../DUAL-OUTPUT.md) · [AGENTS.md](../../AGENTS.md)

## Concrete change

Update only `chirp-v2-staging` in company account `5ece423fd08e9afa3c6641223740cd57`, at the existing
`https://chirp-v2-staging.axel-ece.workers.dev` host. Add authenticated `GET /v1/proof/outputs` and
transport-version2 support for distinct annotated/original asset references. Put the annotated image
in the body and the protected original in `screenshot.png`; keep legacy version1/config behavior.

Use [the existing company config](../../apps/worker/wrangler.company.review.jsonc): same company D1,
fixture/workspace/data-source/project gates, compatibility date/flag, OAuth callback and extension
origin. No database migrations, secret changes, new host grants, extension permissions, version
change, R2, custom domain or paid-plan activation. Production v1 Worker is unaffected.

Prepared command from `apps/worker` after approval:

```sh
npx --yes pnpm@10.23.0 exec wrangler deploy --config wrangler.company.review.jsonc
```

Before applying, verify the current remote staging configuration/version and retain its rollback
reference. The last recorded version is0d04837d-c140-42da-aeca-f3c8673321c1; this is historical,
not a new remote version read. Preserve current secrets and any unrelated remote settings.

## Review evidence

- 107 local checks/types/builds pass, including legacy requests, two-role ownership/expiry/identity,
  uncertain-create reconciliation, native original-mask/crop comparisons and byte-stable retry.
- Exact company-config dry-run succeeds825.62 KiB /132.33 KiB gzip; D1 and existing variables only.
- Built manifest retains key/version/activeTab/storage/identity and the single staging host.
- New clients refuse an old Worker before image forwarding. Prepared artifacts are local; no
  new live receipt, Worker CPU result or general IPv6 acceptance is claimed.

## Verification after approval

1. Deploy staging only, check the new capability route and confirm the unchanged legacy config.
2. Use an owned disposable native Chrome profile and actual Notion consent limited to staging.
3. Capture/edit/pixelate/crop; send both outputs. Independently fetch the card and both Notion files.
   Confirm distinct image/file IDs, byte hashes, dimensions, privacy treatment, fields and reporter.
4. Record observed errors and live CPU/wall behavior without upgrading the plan. Preserve and
   report failures; do not infer full S-8/IPv6/performance acceptance from one successful card.
5. Clean up the owned browser/profile/server, update case study and commit/push the evidence.

If the new route fails, retain both local Blobs and the frozen request. A Worker rollback blocks
version2 forwarding at the capability check and keeps old version1 requests compatible. Do not
drop an attachment, erase a draft or change IDs to work around a failed deployment.
