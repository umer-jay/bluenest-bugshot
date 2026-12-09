# Real direct Chrome → Notion receipt

2026-12-09. **Isolated feasibility proof passes; product migration is not complete.**
Umer approved the direct-send test to keep Chirp on Free. No billing, release/key, production Worker,
tracked manifest, D1 schema or editor send-path change.

## Result

Retained real staging OAuth reused without a prompt. The research bundle prepared an owned synthetic
640×360 PNG and valid22,020,523-byte PDF in separate IDB, reloaded the extension and verified saved
metadata unchanged. Chrome called Notion directly for all media and card requests. The PDF used3parts;
no file bytes traversed Cloudflare. Exactly1 card was independently found in the owned proof source.
Reporter matches the saved person; Chirp ID and both independent file downloads match exactly.

[Actual Notion card](https://app.notion.com/p/431d8c3ba71581a9aef0fce62e99b538).

![Real Notion receipt after direct browser sending; owned synthetic content, retained real session.](notion-card.png)

| File | Bytes | Download SHA256 |
|---|---:|---|
| direct-screenshot.png | 18,283 | e7a5e33f152290849ca1fc6c48f75c74ccf10d91def0b86ce3e9e22815eebc6c |
| direct-large.pdf | 22,020,523 | 855aad71012178db3be314b3ef3727c2bc503aaa7179749f12b9395c73a26832 |

Both files completed with part counts1/3 and no in-flight part. After another reload, repeat returned
that same card with0 provider requests.0 new browser console/page errors. No injected provider failures
in this live run: unknown part, lost completion/create, definitive429 and empty-query holds are covered
separately by automated tests. The test card deliberately contains a minimal schema/body, not all
product context/fields or a screenshot from a client site.

## CPU: smaller remaining bridge, not faster media processing

Tail records15 successful `/v1/direct-proof/access` requests on versiona9cd4a4a, all outcome`ok`,
CPU **8/4/4/2/3/2/3/2/2/2/2/2/2/2/3ms**. Each obtained a person-bound access token after the shared
rate queue and primary authorization check. Values fit10ms in this sample, with small headroom at8ms.
File hashing/body construction runs in Chrome; media/card requests never invoke the Worker sender.
This is an architectural workload change, not a claim that the old158/163ms media work now takes2ms.

OAuth consent, provider token refresh, cold-region/wider traffic and daily D1/request quota usage
were not measured. No universal Free-plan reliability or full S-8/production acceptance.

## Deployment and cleanup

- Precheck: reviewed variables and D1 match. Original rollback9e5a892b retained; no migration.
- Initial broker deployment874a6a2b returned400 at the empty-network-POST guard before any provider
  request. No direct report was prepared. Corrected in5a7757f with empty/nonempty workerd regressions.
- Successful proof source5a7757f enabled temporarily asa9cd4a4a. Default-off final build deployed as
  **def1306f-6636-48c7-a0d7-309e9ca43ddf**. All settings bindings match the initial readback; export
  flag absent. Authenticated original-build check returns404, research bundle absent, only original
  staging host granted. Browser and tail stopped; saved profile/local records retained privately.
- Product manifest/key/version and built background restored and reloaded. No api.notion.com grant
  remains in the installed product build. Signed URLs and raw trace/private results stay ignored.

## Checks and next step

171 checks remain valid:27root/47extension/94Worker/3Chromium. Full169 suite passed before the final
empty-body/test-only additions; Worker94, sender6, research/tools types and restored-manifest checks
were rerun for those changes. No runtime UI change, so prior Figma failure remains unchanged.

Next prepare the product credential/revocation/refresh and SPEC/host-policy change, then migrate the
saved editor’s send orchestration while preserving fields, both output roles, attachments and retry
safety. A full provider bearer is not a scoped Chirp capability; disabling the bridge cannot invalidate
an already stolen/copied provider token. Current access stays in request memory, with refresh/client
secret server-side. Automatic401 refresh, reliable distributed revocation/cross-device coordination,
Settings/catalog migration, full schema/context and broad recovery remain open. The existing product
send path is intentionally unchanged. [Research design](../../../spikes/direct-notion/README.md).

[Sanitized evidence and trace metadata](evidence.json). No credentials or signed downloads included.
