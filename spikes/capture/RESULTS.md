# Capture spike results — 2026-12-08

**Historical baseline.** At this run, `capture.js` was the unchanged original. It is now preserved
as [capture.original.js](capture.original.js); [FIXES.md](FIXES.md) records the repaired working copy's
43/43 passing checks and the still-open performance/client gates. The measurements below are unchanged.

**Verdict: no-go for the current capture prototype.** Four of thirteen controlled regression checks
passed; nine failed. The normal product/cart smoke path worked on two public reference themes, but
privacy, wrapper transparency and complete overhead measurement are not validated. Do not carry this
prototype into v2 or enable it for a client run until those failures are addressed.

[Notion results and attached aggregate reports](https://app.notion.com/p/42fd8c3ba71581c0a3e4f545cdb7ebaf).

The frozen contract remains [SPEC.md](../../docs/SPEC.md), especially S-5.4–6, S-10 and S-11.2.
[D23](../../docs/DECISIONS.md) records the implementation consequence. Reproduction is in [RUN.md](RUN.md).

## Method and evidence

- Browser: Google Chrome 158, macOS. Executed the unchanged capture.js in the real page MAIN world
  using a temporary script element; no new Chrome extension/permissions were installed.
- Original source SHA256: `9be67a186c6c0db046fe56a06153ecd15a34d4e6a640b07ae785a0e10b1c83bf`.
- [Fixture assertions and aggregate telemetry](results/fixture-original.json): local synthetic data;
  20 fetch and 20 XHR requests before injection, then privacy/behavior cases and 100 fresh fetch plus
  100 fresh XHR calls. No fixture assertion contains real customer information.
- [Allbirds aggregates](results/allbirds-original.json), [Dawn aggregates](results/dawn-original.json)
  and [run metadata](results/run-metadata.json). Raw public-store request bodies, console text, cart
  contents and event lists were not exported. Query strings were removed from exported page paths.
- The original untracked spike in the main checkout is unchanged. This working copy is disposable;
  it is not the v2 foundation and has no deployable manifest.

## Controlled checks

| Check | Result | Meaning |
|---|---|---|
| Sensitive keys in a failed JSON request | Pass | Email, phone, address, password, token and card keys are masked in this fixture |
| Masked JSON response stays parseable | Fail | The email regex can damage escaping inside JSON-encoded text |
| Sensitive keys in a failed JSON response | Fail | The fixture's resulting response cannot be parsed; safe structured output is not established |
| Phone/card values in free text | Fail | Masking JSON keys and email-looking text leaves these values exposed |
| Successful request/response bodies omitted | Pass | No body fields on the tested HTTP 200 event |
| Malformed percent escapes in form keys | Fail | decodeURIComponent throws inside capture; a resolved HTTP 422 becomes a rejected fetch for the site |
| Request object with a failed POST body | Fail | The wrapper reads init.body only, missing a Request object's body |
| Reused XHR | Fail | A prior loadend listener remains: the first request is recorded twice |
| Aborted fetch event | Pass | A status-0 failure is recorded |
| Aborted fetch's masked request body | Fail | The rejection branch omits it |
| Sensitive fields in console output | Fail | Console objects retain synthetic email/token values |
| Typed value in a change event | Pass | The tested value is replaced by a mask and character count |
| SPA navigation into /account | Fail | Sensitive-page status was frozen at injection; bodies are still captured after the path changes |

These are thirteen regression assertions, not thirteen independent bugs or a claim to cover all SPEC
acceptance checks. The fixture intentionally includes nested JSON text, sensitive free text and
malformed input, rather than testing only the happy path.

## Public reference-store observations

| Observation | Allbirds | Shopify Dawn reference |
|---|---|---|
| Theme | allbirds-theme 1.231.12, published name [DNAM Theme July 2026] | Dawn 2.0.0 |
| Initial observed script requests | 122 | 32 |
| Initial observed fetch/XHR entries | 81 | 17 |
| Initial observed resource entries | 326 | 336 |
| Pre-open fetch/XHR entries with status at injection | 64 of 82 (78.0%) | 17 of 17 (100%) |
| UI path | Product navigation, size selection, native add-to-cart | Product navigation, color changes, sold-out/available button state, native add-to-cart |
| Cart confirmation | 0 → 1 item; API quantity change to 2 | 0 → 1 item; API quantity change to 2 |
| Cleanup | Original empty cart verified restored | Original empty cart verified restored |
| Recorded console error count | 0 | 0 |
| Prototype partial fetch p95, worst page | 200 µs | 100 µs |
| Prototype partial XHR p95, worst page | 100 µs | No XHR samples in this smoke run |

The cart quantity step was an Ajax API call, not a UI quantity-control test. The fixture separately
covers native XHR. Third-party request failures in aggregate reports were not classified against an
uncaptured baseline and are not attributed to the spike.

Resource Timing supplies useful metadata from before capture, but not bodies or complete status
coverage. Script/transport mix informed store selection; total requests alone would rank the
image-heavy reference differently. These are single observed samples, not a benchmark of the stores.

## Why the performance gate is still open

The prototype records multiple partial timing samples for one request. It times some synchronous
setup and completion work separately, and omits async body reads/masking and parts of XHR setup.
Its p95 is therefore not p95 whole-request wrapper overhead. Comparing these numbers with the
under-200-µs gate would give false confidence. Use one complete cost sample per request, bounded body
work and paired uncaptured/captured runs before deciding.

The prototype also labels any resource count ≥250 as a buffer risk. That is a heuristic; it does not
measure the page's configured Resource Timing buffer capacity or prove which entries were dropped.

## Required next slice

1. Make capture failures unable to change site fetch/XHR behavior; fix malformed decoding and reused
   XHR listeners, preserve Request/Response semantics, and bound body copying/reading.
2. Redact all exported fields before persistence: structured keys, nested/free text, console/errors,
   URL query parameters and typed values. Re-evaluate checkout/account suppression on every request.
   Fail closed when a body cannot be safely processed.
3. Keep masked failed-request bodies for Request objects and network failures without consuming the
   caller's stream or changing rejection behavior.
4. Replace partial timings with complete measured samples. Add a baseline/control run and compare
   responsiveness on the same interaction path.
5. Rerun these checks, then use the actual heaviest BlueNest client theme and a second client theme.
   Validate the intended extension injection/navigation lifecycle separately from this manual bridge.

No approval of broad permissions, debugger access, theme changes, Worker deployment or scope change
is implied by this result. The full capture gate remains open; the video/upload spike is separate.
