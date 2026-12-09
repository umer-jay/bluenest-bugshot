# Ordinary-network staging check — 2026-12-10

The first overnight slice tests native extension connectivity with the retained profile, without
DNS overrides or disabling HTTP/2/QUIC. No new reports, uploads, mapping/schema edits, login prompts,
permissions, deployment or paid change. Existing Figma differences remain failed at16,913 pixels.

## Result

[Final native report](report.json): ordinary-network authenticated output capability returns200
in200ms; the real Settings read confirms the owned staging source is compatible in1,932ms. No
captured extension errors. The retained connection remains usable without reauthentication.
However, /health fails with native TypeError after4,269ms. The IPv4/HTTP1 diagnostic comparison
passes all checks, including health47ms, output182ms and schema1,015ms. These are wall times, not
Worker CPU samples. Ordinary networking is **not accepted**. Successful authenticated reads show
that a failed public health call must not be treated as proof of invalid login.

Native extension GET omits Origin; /v1/auth/session deliberately returns403 ORIGIN_DENIED. The
initial helper wrongly expected200. The production origin guard remains intact; authenticated
/proof/outputs plus the actual owned schema read establish the saved connection instead.
A second helper error added an unsupported expected field to strict SETTINGS_INSPECT. Removing
that diagnostic field permits the actual schema read; no product schema/trust rule was relaxed.
[Earlier driver attempt](driver-attempt.json) preserves both issues before that correction.

The first probe reached health200 on the normal network before later probes failed, so the
condition is intermittent. The raw first probe is retained in the chat tool transcript; subsequent
reports above are saved. No broad IPv6, protocol-family, cold OAuth, reliability or send claim.
No repeated reconnect prompt, credential clearing or fallback flags were added to product code.

## Next bounded check

Diagnose the normal-network transport failure with safe browser network metadata (error code,
protocol and remote address, never headers/tokens). Then test one owned screenshot-to-Notion send
without DNS/protocol overrides if viable, with independent receipt/hash checks and preexisting
report preservation. Continue recording external failures rather than forcing acceptance.

Run `node scripts/staging-network-check.mjs`. It returns exit1 while ordinary connectivity fails,
keeps credentials in the browser, limits each fetch to15 seconds and the schema check to45 seconds,
closes its browser, and saves safe status/timing results under gitignored secrets. It does not
edit production extension or Worker code. No UI change applies, so no new screenshot is needed;
[current actual editor screenshot](../../design/aligned-button-2026-12-10/aligned-comparison/actual.png)
remains the latest UI evidence.
