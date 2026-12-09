# Ordinary-network full-page screenshot to Notion — 2026-12-10

The actual native extension captures the public Pastael product page, restores its source scroll/
styles, survives a real service-worker stop/reopen and creates one owned staging card without
DNS overrides or disabling HTTP/2/QUIC. This is a successful ordinary-network sample, not resolution
of the earlier intermittent network failure or broad Phase1/beta acceptance.

[Actual Notion card](https://app.notion.com/p/431d8c3ba715818694bcd446cb14545d),
[live evidence](live-evidence.json), [independent query/downloads](verified.json),
[independent Notion MCP read](notion-read.json).

![Actual full-page composer after native worker restart.](editor.png)

## What passed

- Retained login reused after explicit extension reload. Real native ServiceWorker.stopWorker was
  observed stopped; changed execution-context marker on reopen and exact field/annotation/both-image
  hashes confirm recovery. No flow state was moved into service-worker globals.
- Full-page1440×3972 source capture3,341,083bytes. Source URL/scroll/inline html/body styles restored;
  actual storefront gallery remains clickable after closing Chirp. No Shopify data/theme/cart/order write.
- Exactly1provider card for the Chirp ID, correct title/source URL, Destination B, Medium priority,
  selected Assignee and automatic Reported by. Separate Notion MCP read confirms Triage, readable
  description/agent callout/fact sheet, annotated body, original screenshot and context file.
- Both complete downloaded PNGs match saved byte length/SHA256 independently:3,341,083bytes each,
  SHA2569d0e7ed0e5b3b1eba5bc820d2a074661be7c8a94ad07b23ff08f6cb64f7f3f5e.
  Both use complete whole-file downloads. This run makes no drawings/crops, so the two roles have
  identical pixels; earlier separate-image/privacy tests remain their own evidence.
-28prior report summaries (ID/state/destination/fields/page) unchanged. This does not re-hash every
  prior blob.0captured extension errors;5separate storefront/third-party errors (CSP,403,CORS,
  ERR_FAILED,QUIC) remain recorded. No claim that all site requests succeeded.

![Actual sent screen from the same normal-network run.](sent.png)

## Scope and remaining gates

The helper now accepts CHIRP_NETWORK_MODE=ordinary or diagnostic-ipv4; existing diagnostic defaults
are preserved. The independent verifier uses the same explicit ordinary mode. Both record it in
receipts, retain credentials only in the browser and close owned browsers. The verifier's date now
uses actual execution time. Node syntax and Git whitespace checks pass; product code is unchanged,
so the full238regression suite was not repeated for helper-only mode selection.

No paid upgrade, permission, Worker deploy, production, main, version, mapping edit or collector
change. Workers Free remains required. This run does not sample Worker CPU, prove new OAuth/guest/
Slack/beta/performance acceptance, validate context file bytes or complete captured diagnostics.
The card explicitly says collection is disabled. Exact Figma parity still fails at16,913pixels;
no mask/tolerance/reference edit or exact-match claim.

## Reproduce in owned staging only

Use a new private output folder and do not rerun a potentially-sent report to generate another ID:

```sh
CHIRP_NETWORK_MODE=ordinary CHIRP_PASTAEL_MODES=fullPage CHIRP_PASTAEL_DIR=secrets/chirp-staging/<new-run> node scripts/pastael-live.mjs
CHIRP_NETWORK_MODE=ordinary CHIRP_VERIFY_DIR=secrets/chirp-staging/<new-run>/fullPage CHIRP_VERIFY_SAVE_FILES=1 node scripts/verify-teammate-setup.mjs
```

Next: reconcile remaining Phase1 acceptance checks and prioritize a concrete error/retry/recovery
or schema/UI gap without repeating completed provider receipts. Preserve this successful sample
and the earlier failed normal-network diagnostics together.
