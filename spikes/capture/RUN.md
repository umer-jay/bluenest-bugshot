# Reproduce the capture spike

Latest document-start/measurement runners and evidence are in [COVERAGE.md](COVERAGE.md). Run
Chrome tests sequentially in their owned isolated profile. To enable the previously approved store
origins explicitly, pass `https://pastael.co.uk https://www.allbirds.com` after the builder output
directory. This changes the research allowlist, not Chrome permissions.

For the persistent worker, isolated extension build and BFCache runner, start with
[LIFECYCLE.md](LIFECYCLE.md). The manual/runtime probe instructions below remain useful for
reproducing earlier research but do not themselves test worker persistence.

This is a disposable research harness, not v2 implementation. `capture.original.js` is the archived original
prototype, SHA256 `9be67a186c6c0db046fe56a06153ecd15a34d4e6a640b07ae785a0e10b1c83bf`.
The original checkout's untracked spike is untouched. See [FIXES.md](FIXES.md) for the repaired working copy and [RESULTS.md](RESULTS.md) for the baseline.

## Controlled browser checks

1. Start the local fixture from the repository root:
   ```sh
   node spikes/capture/fixture-server.mjs
   ```
2. Open `http://127.0.0.1:18743/` in an owned Google Chrome tab. The fixture uses synthetic data only.
   Enable View → Developer → Allow JavaScript from Apple Events for that profile. Identify that
   Chrome process, window and tab; never attach to another agent's browser session.
3. The macOS-only bridge requires explicit identifiers. Substitute your own numeric IDs:
   ```sh
   python3 spikes/capture/browser-bridge.py --pid PID --window WINDOW --tab TAB < spikes/capture/fixture-baseline.js
   ```
   Read `return window.__fixtureBaseline;` through the bridge; continue once `ready` is true.
4. Inject into the real page MAIN world, then start the checks:
   ```sh
   python3 spikes/capture/browser-bridge.py --pid PID --window WINDOW --tab TAB < spikes/capture/capture.js
   python3 spikes/capture/browser-bridge.py --pid PID --window WINDOW --tab TAB < spikes/capture/fixture-checks.js
   ```
5. Read `return window.__chirpHarness;` through the bridge after it is complete. Save the JSON if
   needed. It contains assertions and aggregate metrics, not the captured bodies or console text.
   For the finer-resolution run, use `http://127.0.0.1:18743/?isolate=1` and confirm MAIN-world
   `crossOriginIsolated` is true; the server sets isolation headers only for this local fixture.
   A direct Apple Events evaluation runs in an isolated world in this Chrome build; the bridge's
   temporary script element was verified to run in MAIN. A site CSP may reject it.
6. For the paired benchmark, open a fresh normal fixture tab, run the baseline and repaired capture
   script, then `paired-benchmark.js`. Read `return window.__chirpPairedBenchmark;` once complete.
   Native/captured requests alternate within the same run; wall-time differences include noise.
7. To reproduce the baseline assertions, load `capture.original.js` on a fresh fixture, call
   `window.__chirpSpike.clear()`, then run `fixture-checks.original.js`. That script retains the
   original thirteen correctness assertions; the original stored measurements remain historical.
8. Close the owned fixture tab and stop the fixture server. Closing a test browsing context discards
   its sessionStorage. This harness installs no extension and changes no Chrome permissions.

## Public-store smoke checks

The recorded run uses Allbirds and the Shopify Dawn reference store. Neither is a BlueNest client.
The former was selected for its higher script and fetch/XHR load, rather than claiming a known
heaviest client theme. The saved results contain initial sampling metadata and limitations.

- On an owned tab, record native resource counts, then inject the unmodified capture script via
  the MAIN-world bridge. Do not export raw store event/body/console reports: the archived prototype failed redaction and the repaired copy has not cleared client validation.
- Follow a product link. Reinject after document navigation; this manual method does not validate
  the extension's navigation wiring or earliest requests on the new page.
- Record the initial cart's line keys/quantities in page memory. Change a variant and use the native
  add button. Read the cart to confirm one test item was added.
- Use the Ajax Cart API to change that test line's quantity to two, then restore only that line to
  its original quantity. Verify the original cart contents are restored. Do not purchase or checkout.
- Export counts, timing aggregates, sanitized page paths, status coverage and cleanup booleans only.
  Remove query strings from exported URLs. Record product/UI steps separately from direct API steps.
- Close all owned test tabs. No fixture or public smoke result proves the full client-theme gate.

## Separated cost and public-theme probes

- On a fresh **foreground isolated** fixture, run `cost-benchmark.js` without preinjecting capture.
  It fetches the archived before source and current candidate locally, then runs ABBA rounds and
  report/storage checks. Read `return window.__chirpCostBenchmark;` after completion. Keep visibility
  unchanged until complete. Save all runs, including unfavorable ones; see PERFORMANCE.md.
- `storefront-benchmark.js` expects `window.__chirpCandidateSource` to contain the local candidate
  text in MAIN world. It deletes that temporary value, installs/stops its own hooks per phase and
  exports only aggregates to `window.__chirpStorefrontBenchmark`. Run in an owned foreground tab on
  the documented Allbirds or Dawn product. Controls must match the selectors or it fails explicitly.
  It makes read-only locale-aware cart calls and verifies unchanged line/quantity signatures in page
  memory. Native control clicks are scripted; this does not measure trusted-input INP.
- Close owned tabs and stop the local server when finished. These manual probes do not establish
  intended extension injection or navigation behavior.

## Diagnostic profile and existing-extension lifecycle

- `python3 spikes/capture/profile-source.py` prints a diagnostic build. Supply it through the same
  `__chirpCandidateSource` mechanism on an owned store tab. Diagnostic stage totals are exclusive
  elapsed-time approximations; use the normal source for target comparisons. Do not export raw logs.
- Pastael's configured probe selects Citron/Espresso through visible labels and requeries controls
  after theme replacement. It records baseline error counts too. Confirm visibility stays visible;
  this scripted test does not measure INP. Preserve exploratory failures with their limitations.
- `python3 spikes/capture/build-lifecycle-probe.py` prints a static worker-console probe. In the
  existing extension's owned worker DevTools, evaluate it, grant activeTab through the real capture
  shortcut on the owned allowed tab, then call `__chirpLifecycleProbe.start(TAB_ID)`. The allowlist
  is the local fixture and user-approved Pastael origin. No manifest changes are needed.
- Navigate the owned tab, then inspect `report()` and `inspect()` from the worker console. Only
  aggregate state is returned. Call `stop()` before closing the inspector; it removes the runtime
  listener and temporary session record. Never read OAuth storage for this test. Runtime listeners
  are not durable across worker restart. See URL-FOLLOWUP.md for exact results and limitations.
