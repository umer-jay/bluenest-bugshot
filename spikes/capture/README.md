# Spike: capture (throwaway)

**Latest result (2026-12-08): 54/54 collector checks pass in normal and isolated Chrome, and
22/22 persistent worker/BFCache checks pass.** See [LIFECYCLE.md](LIFECYCLE.md) for reproduction,
evidence and limits. The disposable build is generated outside the repository and uses only a
subset of existing permissions in an isolated profile. Never load it over the installed team build.
Performance and earliest-request gates remain open. Earlier [URL/client](URL-FOLLOWUP.md),
[performance](PERFORMANCE.md), [correctness](FIXES.md) and [original no-go](RESULTS.md) records remain.
The operator instructions below describe the untouched original prototype, not the new test build.


**Answers, for [SPEC.md](../../docs/SPEC.md) S-5.4, S-5.5, S-5.6 and S-11.2:**
1. Does patching console, fetch and XHR break or slow a heavy Shopify theme?
2. How much of the browser's Resource Timing list (requests made *before* Chirp opened) is usable,
   and does it carry status codes?
3. Does the masking approach hide common personal-data fields?

The code is deliberately rough. When the spike is done, write the result as a decision in
`docs/DECISIONS.md` and delete this folder; nothing here is reused.

## Run it (about 15 minutes)

1. `chrome://extensions` → Developer mode → **Load unpacked** → select `spikes/capture/`.
2. Open the **heaviest client store** you have (most apps, reviews, upsells). Let it load fully.
3. Click the spike's icon → **Start capture on this tab**.
4. Use the store for 2–3 minutes:
   - Browse a collection and filter it.
   - Open a product and switch variants.
   - **Add to cart**, open the cart drawer, change quantity.
   - If possible, trigger a failure (an out-of-stock variant, or a bad discount code).
5. Click **Get report**, then **Download full report**.
6. Repeat on one more store, ideally a lighter or different theme.
7. While capturing, watch for anything broken: a cart that doesn't update, layout glitches, or new
   red errors in DevTools that start with `chirp-spike`.

## What to send back

The downloaded JSON files (or just the summary shown in the popup), plus a yes/no: **did anything on
the site behave differently while capture was on?**

## How we'll judge it

| Question | Pass |
|---|---|
| Overhead | Wrapper cost p95 under 200 µs per request, and no visible slowdown |
| Breakage | Nothing behaves differently; no errors caused by the spike |
| Resource Timing | Most fetch/XHR entries from before Chirp opened carry a `responseStatus` |
| Masking | Failed-request bodies show `████` for email, phone, address, token and card fields |
