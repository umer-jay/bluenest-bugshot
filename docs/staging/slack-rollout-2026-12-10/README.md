# Slack-disabled staging rollout — 2026-12-10

Deployed Worker version `6b4f1c49-e455-4f79-b5fb-294294caa375` at100% on company
`chirp-v2-staging`; rollback version `05f1c6f3-893f-40c4-834c-42502001d5ca` retained.
Worker sources match f3209b9, whose hosted checks passed. Actual-target dry-run passed before
migration/deployment. Account, D1, runtime flags/date and all bindings compared before/after;
[readback](rollout-readback.json) confirms unchanged bindings/runtime. Raw private configuration,
Wrangler logs and author metadata stay ignored under secrets/chirp-staging/slack-rollout-2026-12-10.

Applied only additive migration0006: nullable site Slack metadata plus removal cleanup trigger.
Inventory unchanged:2 mapping rows/revision sum14,39 sends,20 screenshot assets,3 attachment assets.
No configured Slack preferences or Slack bindings. No new scopes/token/activation, paid upgrade,
production/team deployment, manifest version/key or collector change. Workers Free remains the
requirement; remote usage_model standard is not an independent billing-plan confirmation.

## Actual native readback

[Retained-profile receipt](native-readback.json): extension reload verified on ordinary network
(no DNS/protocol override); health/capabilities200; both mapping GET formats200 with exactly equal
legacy bodies; both disabled Slack endpoints503 UNAVAILABLE. Real owned Notion source inspection
succeeds with compatible schema. Exact Settings action shows unavailable and no save controls.
40 existing drafts, including Blob contents, compare unchanged by in-browser digest. Zero extension
console/page errors; browser closed. No new cards, mapping writes or schema changes.

![Actual deployed unavailable state, cropped to Slack Settings only.](slack-disabled.png)

The first new helper assertion incorrectly expected not available/not configured rather than the
actual unavailable wording. [Failure retained](initial-driver-failure.json); exact existing UI text
now asserted, without changing application behavior or adding retries. Corrected run passed4.8s.
Reproduce deliberately with `node scripts/staging-readonly-smoke.mjs`; it uses only the retained
staging profile and fails rather than asking for/creating another login. Credentials stay in-browser.

## Rollback and limits

If required, use Wrangler rollback to the retained version with the ignored company review config
and re-read deployment/settings. Do not drop the additive column or delete customer/staging data.
No rollback was necessary. This readback does not prove real Slack discovery/delivery, upload CPU,
new OAuth, send latency, broad reliability or exact Figma parity. Original2:17532/aligned44:14 stay
preserved and the strict16,913-pixel failure remains open.

Latest composer hosted run48503786533 failed the existing full-page style-mutation cancellation
case: expected scrollY>500 after native click, observed0.22 other native cases, types/build/units
passed; this is retained for the next focused input/capture diagnosis, not hidden by rollout success.
