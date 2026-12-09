# Relay projection staging rollout — 2026-12-10

The locally tested shared identity-projection and relay-client allowlist fix is now deployed to
**chirp-v2-staging** in Axel's company account. Routine staging deployment was already approved.
Production/v1 is unchanged. [Deployment/readback](deployment.json), [native smoke](native-smoke.json).

- Sourcea2c28c8; version05f1c6f3-893f-40c4-834c-42502001d5ca at100%.
- Rollback2b4873cb-5bdf-4ebb-92db-e6785562ed66 remains retrievable after rollout.
- Full238checks/types/builds passed immediately before this slice. Actual company-config dry-run
  passes. Account/script/active version, live vars, D1 binding and compatibility reviewed first.
- After rollout, compatibility date/flags, all bindings (including secret names), observability,
  logpush, limits and tail consumers compare unchanged. --keep-vars used. No secret value was read
  back or changed. No D1 migration, new permission, paid upgrade, version bump or production deploy.
- Direct sending stays enabled; research proof/collector remains disabled. Workers Free requirement
  unchanged; this rollout does not prove a general CPU/quota guarantee.

Native retained-profile ordinary-network smoke passes: health200/80ms, authenticated output200/
265ms and real owned schema compatibility1,196ms. Observed IPv6/HTTP3, no resolver override or
protocol disabling,0captured extension errors. Native auth GET is correctly origin-denied403.
No new card/upload/mapping/schema edit. Browser closed and login/drafts retained.

## Limits and next check

The [direct same-card recovery](../receipt-retry-2026-12-10/README.md) is independently verified.
This deployment/readback/smoke does **not** prove a live legacy lost-receipt recovery. A read-only
[local inventory](legacy-inventory.json) finds5owned frozen relay reports, all already sent with
saved page URLs; no existing failed legacy case is available. No ledger/transport was modified,
completed report reopened artificially, or new legacy capture created to force the path. Local
Worker tests verify the narrow projected-query allowlist; current settings/rollback are verified.

The first raw account API read returned403. After an authenticated Wrangler inventory, the
subsequent account/script/settings reads succeed. The precise cause of that first rejection was
not isolated. No interactive sign-in, new token or permission was requested.

Strict Figma remains failed at16,913pixels, and the earlier intermittent network fault is not
resolved by this successful sample. Broader Phase1 Slack/theme/beta/performance/context gates remain
as [recorded](../phase1-acceptance-2026-12-10/README.md). No UI change applies here; the preceding
[actual recovery screenshots](../receipt-retry-2026-12-10/README.md) remain current.

Next useful bounded native check: direct upload interruption by actual worker termination, then
same-report resume/card uniqueness and exact files. Keep the existing protocol and duplicate guards;
do not generate replacements for failed reports. Future explicit legacy fault proof remains open.
