# Actual configured-site timing — 2026-12-10

The first configured-site ordinary-network sample now exists. A unique owned127.0.0.1 path mapping
is saved against owned staging Destination B before timing, then removed with its exact revision.
Native toolbar→visible capture→automatic destination→fields→automated title/self-assignee→create
uses actual deployed staging and Notion, without route mocks/auth seeding/DNS/protocol overrides.
Mapping setup/initial page load and post-send screenshot are excluded; automatic destination/schema
validation is included. This is synthetic local page content, not another client Shopify theme.

[Raw sample/request windows/cleanup](live-evidence.json): popup105.5ms/picker116.4ms,
editor-ready5.35s, submit9.42s, whole path14.804s. Single sample meets15s with only196ms margin;
**not a general performance pass**, median/p95, cold/quota test or multi-user benchmark. Earlier
unmapped Pastael18.34s still fails; sources and image sizes differ, so these samples do not isolate
the effect of destination selection or establish a universal latency gain.

[Independent actual provider verification](provider-verified.json) finds exactly1card with expected
report/person/self-assignee/project/priority and page URL. Both whole61,131-byte image downloads
match exact SHA256. No additional file/context/HAR/guest acceptance is inferred.
Card: https://app.notion.com/p/432d8c3ba71581cc8900e4cbd7eeb196 .

![Actual mapped-flow sent state, outside the timed path.](sent.png)

41previous drafts compared by in-browser whole-record digest including Blob bytes, unchanged.
Personal preference and other active mappings unchanged. Exact owned path removed; its tombstone
remains under normal D1 rules. Browser/server closed; login reused/reloaded and zero extension/page
errors. No customer mapping/data changed, new permissions, Worker deployment, paid plan, release,
manifest/version change or collector activation. Slack inactive; strict Figma16,913 still failed.

`node scripts/mapped-latency-live.mjs` deliberately creates one synthetic source/card and unique
owned path; do not repeat as a success-only check. Post-run helper hardening saves ignored mapping
intent before mutation and can recover only an unchanged initial revision if the save reply is
lost; syntax checked, that lost-reply branch is not a live fault acceptance result. Credentials
remain only in-browser; raw signed download URLs are not saved/published.

Latest hosted [8b18aa7 run48507425121](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48507425121)
passes all326 checks/types/build/staging-template dry-run. This does not close historical Close/
cancel causes, visual differences or broader beta/release gates. Next meaningful gate should add
new fault/performance/beta evidence, not rerun this receipt until green.
