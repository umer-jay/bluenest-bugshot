# Send profiling and first-gesture diagnosis — 2026-12-09

**Approved/deployed; real receipts and saved-profile connection verified. CPU gate remains open.**
Source4e1ac6d is active as`7fba9d17-9896-467c-9776-b020ba33429d`, deployment
`23a4fdc4-63df-4e17-9615-3b4f19645073`. Settings readback is unchanged; previous73e90a8f
is the rollback reference. [Deployment evidence](../d1-deployment-evidence.json). [Live result and profile controls](../d1-live-2026-12-09/README.md): send CPU34/24ms remains above budget.
Native health200;23ms startup is not request CPU. The local preparation below remains historical.

Fresh two-image sends use19 D1 statements instead of21; single-image sends use19 instead of20.
The6 provider calls,1 token decryption and all per-call authorization checks remain. This is an
operation reduction, not a new live CPU result. Last deployed send CPU remains34/23ms above the
recorded10-ms budget; no Free-plan acceptance or paid upgrade.

## What the profile established

`scripts/profile-send.mjs` runs the actual bundled Worker in the pinned Wrangler/Miniflare workerd,
with a local D1 database, synthetic encrypted credentials/assets and a synthetic Notion upstream.
It samples the **user isolate** with V8 Profiler at100µs. Provider/D1 service execution lies outside
that isolate; their client serialization and runtime work appears inside it. Upstream resets the
queue clock after each response to remove wall waits; the real queue and authorization queries still
run. The fixture pre-seeds uploaded assets and profiles sends, not image upload/large live responses.

Four200-send runs complete (1,200 provider calls each), with both baseline→candidate and reverse
order. The first pair overlapped routine checks and is not a clean timing comparison. The reverse
pair ran without those checks. Raw profiles are preserved; sample counts and local wall times are
not Cloudflare billed CPU milliseconds. D1 client work is substantial relative to WebCrypto in the
control profiles; this supports targeting redundant database round trips rather than guessing that
further token caching would solve the live budget.

| Reverse-order control | D1 client stack samples | WebCrypto stack samples | Total samples |
|---|---:|---:|---:|
| Candidate first |925|43|2455|
| Baseline second |1034|34|2745|

Categories use the full sampled call stack, with D1 precedence over WebCrypto; other runtime,
idle, program and GC samples remain in the total. Do not convert the difference into a claimed
CPU saving. Baseline is source04c20ca; bundle hashes/ordering/medians and all four category counts
are in [profile-evidence.json](profile-evidence.json). The copied bundles stay private; their hashes
pin exact sampled bytes. Profiles contain synthetic function stacks, no captured credentials.

## Runtime change

- Reserve the immutable ledger row with `INSERT … ON CONFLICT DO NOTHING RETURNING …`. A fresh
  insert supplies the row directly. A conflict still reads the existing owner/hash/state and runs
  the same checks before any provider action; no overwrite or second blind create is introduced.
- Read both screenshot asset records in one parameterized `IN` query, then validate each reference
  by ID in role order. Owner, Chirp ID, bytes, upload ID and expiry checks remain independent.
- Authorization/refresh/rate limiting and retries are untouched. Existing fresh/retry, wrong owner,
  mismatched hash, missing/expired/foreign original and uncertain-create reconciliation tests pass.
  Instrumented actual-workerd checks confirm19 statements and6 provider calls for both image paths.

## First gesture: immediate cause reproduced

A headed repeat reproduced the missing Rectangle once in3 runs. [Captured pointer trace](gesture-failure.json)
shows stable canvas bounds, pointerdown/gotpointercapture, then **lostpointercapture midway through
movement**, followed by more movement/up. The editor's existing cancellation discards the unfinished
mark; no annotation revision is stored. The OS/browser event that caused capture loss is not identified.
There is no evidence here that saving a completed drawing lost its bytes.

![Actual failed headed test: the unfinished Rectangle was cancelled.](gesture-failure.png)

The driver now brings the editor forward and checks focus/visibility before each drag. Three headed
repeats then pass. A further headed run passes after the controlled regression below. This reduces
activation ambiguity; it does not prove native capture loss can never happen again. Cancellation in
the product is preserved rather than ignoring a lost pointer.

- The native regression starts a real drag, explicitly releases its pointer capture, verifies
  the resulting loss event, then checks unchanged history and saved PNG bytes. It then exercises
  all tools/crop/pixelation/Undo/Redo and the existing two-output/reload/retry checks.
- The interactive live diagnostic marks verification pending before attempting annotation. Both
  send entry points refuse a report with unfinished/failed verification until that same report
  passes. A fresh intentionally unannotated report is allowed; it cannot clear the older failure.
  Three guard regressions cover interruption, wrong-report completion and failure after success.
- Bounded canvas-only traces now record pointer events and before/after bounds on a future failure;
  listeners are removed afterward. No page input text/network credentials are captured.

![Actual native regression after cancellation recovery and successful annotation. Synthetic session/provider; not a new live receipt.](native-editor.png)

## Checks and deployment review

Final121 checks/types/builds pass (19 root,33 extension,66 Worker,3 native Chromium). The new
controlled-loss check compares with the already migrated saved PNG, since legacy preparation may
re-encode PNG bytes before any gesture. Native reload/console/draft/retry checks pass without errors.
Worker company-config dry-run succeeds826.51 KiB /132.62 KiB gzip. No UI implementation, manifest,
version, permission, migration, secret or paid-plan change; Figma differences are unchanged.

Next concrete action: after explicit approval, deploy only this committed Worker change to
`chirp-v2-staging` using the unchanged
[company config](../../../apps/worker/wrangler.company.review.jsonc). Last recorded active version
`73e90a8f-e267-47c8-ac34-2047129ca779` must be reread before deploying and retained as the rollback
reference. Preserve current bindings/settings/secrets and production v1.

```sh
# From apps/worker, only after explicit approval:
npx --yes pnpm@10.23.0 exec wrangler deploy --config wrangler.company.review.jsonc
```

Then repeat real owned-fixture sends with independent receipts/downloads and version-matched tail
CPU. No new live CPU, cold-isolate guarantee or provider reliability claim is made by this local step.
All owned local profiler/test runtimes are disposed after completion.

Reproduce local profiling from the repository root, using a new output directory:

```sh
npx --yes pnpm@10.23.0 --filter @chirp/worker build
node --experimental-strip-types scripts/profile-send.mjs /tmp/chirp-profile-new 200
```

Optional third argument selects a prebuilt baseline bundle. Pin its source and record its SHA256;
never supply live secrets or switch the synthetic upstream to live Notion for this profiler.
