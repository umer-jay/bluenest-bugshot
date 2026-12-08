# Persistent worker and back/forward-cache checks — 2026-12-08

**Latest:** [COVERAGE.md](COVERAGE.md) records the document-start registration follow-up, 24-check
lifecycle run and current performance findings. This report preserves the earlier 22-check build.

**The isolated research build passes 22/22 lifecycle checks. The collector passes 54/54 regression
checks in both normal and isolated Chrome fixtures.** This closes the tested worker-restart and
BFCache feasibility questions. It does not clear performance, earliest-request coverage or production
integration. The installed team extension and its OAuth connection were untouched.

## What changed

- The research [worker](durable/worker.js) registers action, tab-update, tab-close and message
  listeners synchronously at startup. A restarted worker reconstructs consent from per-tab
  `chrome.storage.session` records rather than depending on functions pasted into DevTools.
- Consent has an origin and a fresh epoch per explicit action. A different origin removes consent;
  returning requires a new action. Stop removes consent before attempting page cleanup. Pending
  injections recheck the epoch, and stale stop signals cannot stop a newer session.
- The collector pauses on persisted `pagehide`, excludes time spent paused, and resumes only after
  the worker verifies consent. Its document ID lets history replace a returning document's earlier
  snapshot instead of counting the same page twice. Stop is final for that collector instance.
- The isolated-world [bridge](durable/bridge.js) survives with a cached document and asks the worker
  to reconcile on `pageshow`. It uses messages, not a long-lived port. If access is revoked, a
  one-way, epoch-checked DOM signal lets the cached page restore its native hooks and clear history
  without requiring the worker to regain scripting access. That signal cannot resume capture.

The [builder](durable/build.mjs) creates a disposable extension outside the repository. It preserves
the existing extension key and version, uses only **activeTab, storage and scripting** (all already
approved in v1), and declares **no host permissions**. It contains synthetic-fixture capture only;
no OAuth code, token store or Notion/Worker requests are loaded. This is not a v2 framework decision
or a production release.

## Browser evidence

[Lifecycle JSON](results/durable-lifecycle.json), [normal regression](results/fixture-durable-normal.json),
[isolated regression](results/fixture-durable-isolated.json) and
[source provenance](results/lifecycle-run-metadata.json) are the final evidence.

The test used Google Chrome 158.0.8127.108 in a newly created, owned profile. CDP loaded the unpacked
research build and invoked its actual toolbar action; it did not inject a fake activeTab grant.
The page had no collector before that action. The worker was terminated with Chrome's ServiceWorker
protocol and its stopped state was observed before continuing. No inspector remained attached to
the worker during those tests.

The 22 checks cover:

- permission subset and no host access; capture absent before action; session consent persistence;
- forced worker termination, continuing page capture, a fresh worker waking on navigation with the
  same consent epoch, and two distinct document histories;
- a second worker termination before Back, a replacement worker waking on restore, and actual
  BFCache use proved by the same fixture ID and `pageshow.persisted === true`;
- no duplicate history; Stop removing consent/current hooks; returning to the same cached page
  restoring native fetch without restarting capture;
- a new action receiving a new epoch; an old stop signal leaving it active;
- cross-origin revocation, returning without reconsent, and cached hooks removing themselves even
  when native scripting access is denied;
- tab-close cleanup after another worker death; zero worker error reports during the run and zero
  errors in the final worker's inspected console.

The 54-check suites retain the earlier 48 assertions and add pause/caller transparency, paused
clock behavior, wrapper reuse on resume, persisted-pagehide pause, snapshot upsert and final stop.
The earlier source is archived as [capture.before-lifecycle.js](capture.before-lifecycle.js) and
[fixture-checks.before-lifecycle.js](fixture-checks.before-lifecycle.js); both match the saved prior
source hashes. The first [15-check lifecycle run](results/durable-lifecycle-initial.json) is retained
as intermediate evidence; it did not yet check cleanup after revoked access.

## Reproduce

1. Build outside the repo:
   ```sh
   node spikes/capture/durable/build.mjs /tmp/chirp-lifecycle-extension
   node spikes/capture/fixture-server.mjs
   ```
2. Launch a **new, disposable** Chrome profile with a private debugging endpoint. Never connect this
   runner to a user's or another agent's browser. Example for macOS:
   ```sh
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
     --user-data-dir=/tmp/chirp-lifecycle-profile \
     --remote-debugging-port=18744 --enable-unsafe-extension-debugging \
     --no-first-run --no-default-browser-check about:blank
   ```
3. Run the [lifecycle runner](durable/check.mjs) and [regression runner](durable/regression.mjs):
   ```sh
   node spikes/capture/durable/check.mjs 18744 /tmp/chirp-lifecycle-extension
   node spikes/capture/durable/regression.mjs 18744
   ```
   Results go to `results/durable-lifecycle.json` and `results/fixture-durable-*.json`. Runners exit
   nonzero on failed assertions. The lifecycle runner uninstalls the test build and closes its tabs.
4. Close the owned browser, stop the fixture server and discard the disposable profile when no
   longer needed. Do not copy a real Chrome profile or its credentials into this environment.

The CDP `Extensions.triggerAction` command requires a **tab** target, not its child page target.
The runner finds and activates its owned tab before invoking the action. No keepalive workaround,
Chrome extension permission, debugger permission or production deployment is added.

## Limits and next step

These are controlled synthetic-browser results. The actual client checks in
[URL-FOLLOWUP.md](URL-FOLLOWUP.md) tested the previous collector and runtime navigation probe; this
new persistent build has not been validated on Pastael or Allbirds. Its allowlist intentionally
restricts activation to the loopback fixture. Browser restart/session loss, extension reload/update,
hostile-page tampering, concurrent start/stop stress and every BFCache eviction path are not proved.
`tabs.onUpdated` injection also does not guarantee interception of the earliest new-document requests.

The last real-site performance measurements remain **historical observations of the preceding
build**: Allbirds fetch p95 300–400 µs, above the under-200-µs target. Do not label those numbers as
measurements of this changed collector. Next: a bounded performance/early-request validation slice
and the separate video/multipart-upload spike. Overall capture readiness stays unchecked.

References: [top-level worker listeners](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/events),
[BFCache and page lifecycle](https://web.dev/articles/bfcache), and
[CDP extension testing](https://chromedevtools.github.io/devtools-protocol/tot/Extensions/).
