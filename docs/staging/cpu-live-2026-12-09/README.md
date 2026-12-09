# CPU optimization: real staging result — 2026-12-09

**Deployment and real two-image transport pass. CPU-budget acceptance remains open.**
Source3c113d7 runs as`73e90a8f-e267-47c8-ac34-2047129ca779`. Actual deployed-version tail records
send CPU **34ms first /23ms repeat**, both above the recorded10-ms project budget. The prior version's
last measured send was21ms. These runs differ in time/image sizes and are not a controlled benchmark;
there is no demonstrated CPU improvement. First-after-deployment does not guarantee a cold isolate.
Wrangler's22ms startup metric is separate from request CPU.

[Sanitized evidence](evidence.json) · [deployment/settings verification](../CPU-OPTIMIZATION.md).

## Real native flow and limits

Umer completed fresh Notion consent in an owned disposable Chromium profile. No session was seeded
and no provider response mocked. The existing staging-only IPv4 resolver diagnostic was reverified;
general IPv6 remains open. Source118 local checks/types/builds already pass; runtime source is unchanged
since3c113d7. The helper only gains a separate private live-cpu directory (syntax checked).

The first attempt's Rectangle gesture failed to persist, with no alert or new console error.
That report sent an unannotated pair, each60,139 bytes/2200×1560 with identical content but distinct
file IDs. Both downloads match saved exports. This is not an annotated/privacy success; the cause
of the gesture failure is unresolved. Its6 provider/auth errors predated capture and did not increase.

The repeat exercised all tools, text, Move, pixelation, nested crop, Undo/Redo and real send. Saved
revision16/history index10 is frozen/sent. Annotated image is1588×1120; original remains2204×1556
with privacyRedacted=true. Both independent downloads match the exact local output bytes. The
original's full mask geometry was independently tested in the earlier [privacy receipt](../DUAL-OUTPUT-LIVE.md);
this CPU run verifies exact output bytes/roles and metadata rather than repeating that source-pixel analysis.

![Actual repeat native editor before send; tools, pixelation and crop persisted.](editor-ready.png)

![Actual native sent screen for the repeat CPU report.](sent.png)

## Independent Notion verification

- [First report](https://app.notion.com/p/431d8c3ba715818a8cbfcc587bdd47a9), Chirp ID
  `717887a53dd54b6e82279751feb19b6d`, High priority, unannotated/no privacy mask.
- [Repeat report](https://app.notion.com/p/431d8c3ba71581129076cf55e87f575a), Chirp ID
  `e198a9e6c55e495bac47b59e6f4d4a32`, Medium priority, annotated/protected original.
- Independent database query finds exactly1 row per Chirp ID. Reporter matches Umer's actual OAuth
  identity; priority, Chirp ID, context title and privacy metadata match the saved request.
- Repeat [annotated download](annotated.png):109,727 bytes, SHA256
  `d31007a851a0e70a790b02e0010a61d87cd83d12b9eb7d07c3141c90cb9370e7`.
- Repeat [protected original](original-protected.png):91,380 bytes, SHA256
  `1baa00f03b5b74877830d46a6c696a56845e9920b2a96e5bd05d62996c8f4c7a`.
- Distinct Notion file IDs in both reports. No new capture/editor/send console errors;6 auth/provider
  errors remain unchanged. This does not imply every automation step succeeded: the first gesture failed.

## Measured runtime

| Run | Annotated PUT CPU /wall | Original PUT CPU /wall | Send POST CPU /wall |
|---|---|---|---|
| First observed |18ms /1852ms|12ms /1805ms|34ms /4945ms|
| Repeat |13ms /4134ms|13ms /1859ms|23ms /5017ms|

All six events report outcome=ok and the expected deployed version. Tail paths are redacted by the
provider; role/run association follows sequential native requests. Client wall times differ from
server wall time and are recorded privately; they are not CPU measurements.

## Cleanup and next step

Owned browser/profile/fixture server and tail are stopped; credentials and signed download URLs stay
in ignored private files. Repository/Notion case studies updated and checkpoint committed/pushed.
No paid upgrade, permission, migration, secret or production-v1 change. Staging keeps the approved
optimization; no rollback or further deployment was performed. Profile the remaining work before
further CPU changes; do not guarantee Workers Free or claim the10-ms gate passed. Figma1:1, initial
live gesture reliability, general fields/files/in-page capture and broader beta gates remain open.
