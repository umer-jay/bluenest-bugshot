# Native rapid button/keyboard submission — 2026-12-10

A trusted native double-click attempt followed by2Command–Enter presses during sending creates
exactly1owned Notion card. This exercises the actual in-page region composer/direct transport on
Pastael over ordinary networking, with retained login and no product code change.

[Actual card](https://app.notion.com/p/431d8c3ba71581fdad2ffcae70421fe2),
[native input/network counters](live-evidence.json), [independent query/files](verified.json).

![Actual sending state after the repeated native inputs.](submitting.png)

## What was observed

| Counter | Actual count |
|---|---:|
| Trusted Create card clicks from the native double-click attempt |1|
| Trusted Command–Enter keydowns |2|
| Form submit events |3|
| Notion POST /v1/pages requests |1|
| Global reserve / claim / receipt requests |1each|
| Independently queried cards for this Chirp ID |1|

The disabled button suppresses the second native click; the two keyboard actions still reach form
submission. The in-progress guard keeps3form events to1send flow, rather than relying on a single
visible card screenshot. Counters are external test-only DOM/CDP observations. No headers/bodies,
query strings, report content or credentials are exported by the counter helper.

Region864×615,314,138bytes. Both complete screenshot downloads match the separately saved roles
and SHA256 in verified.json. No drawings/crops were added in this scenario, so the roles share the
same pixels; earlier annotation/privacy evidence remains separate. Actual worker stop/reopen before
sending preserves fields/outputs. Source scroll/styles restore and gallery remains clickable after
closing. All31prior report summaries unchanged;0captured extension/2separate CORS/resource errors.

![Actual sent screen after the repeated input.](sent.png)

## Scope and checks

Actual native driver and independent verifier pass, plus Node syntax/Git whitespace checks.
Only diagnostic scripts changed; existing238product checks/types/builds remain valid, without
repeating the suite. No Worker deploy, new permissions, paid/production/main/version, mapping,
Shopify or collector change. Browser closed and saved login/drafts retained.

This verifies concurrent/repeated UI submit attempts on one report. It is not a whole-browser
crash, every multiple-tab race, reconnect/beta/performance/network reliability or strict Figma
acceptance. Current aligned pixel diff remains16,913and Phase2 diagnostics stay disabled.
Use CHIRP_RAPID_SUBMIT=1 with one mode and a fresh private output folder; the helper rejects combining
scenarios. Native request counts and independent provider query both remain required.

Next bounded check: actual restricted-page launch/notification behavior using the already approved
permissions, without OAuth or creating a report. Report any headless/system-UI limits honestly.
