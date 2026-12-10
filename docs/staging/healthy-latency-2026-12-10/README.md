# Healthy direct screenshot latency sample — 2026-12-10

The corrected [hosted CI run at e14fe6c](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48439630384)
is green, including 239 checks and staging dry-run. [Recorded status](hosted-ci.json). This resolves
the previous hosted saved-editor decode failure for that head; no future-head guarantee.

One actual ordinary-network, retained-login Pastael region flow completes without injected failures,
worker stops/reopens or in-path evidence screenshots. [Native timings/state](live-evidence.json),
[independent provider/files](verified.json), [timing chart](timings.html).

| Explicit clock boundary | Observed wall time |
|---|---:|
| Toolbar trigger → frame attached |104.42ms|
| Toolbar trigger → capture picker ready |114.80ms|
| Toolbar trigger → fields ready to submit |9,768.66ms|
| Create card → sent screen |13,934.07ms|
| Toolbar trigger → sent screen, complete automated flow |23,703.58ms|

Signed-off S-11.1 targets are popup<1s and screenshot card<15s. Popup/ready picker and submit-only
samples are under those thresholds; **the entire automated path exceeds 15s**. No overall speed
acceptance is claimed, and the older 30-second preference is not substituted. The helper deliberately
exits 1 for this conservative complete-path comparison, while recording functional success separately.

## Conditions and limits

- Node performance.now monotonic wall clock, one headless native run, 1440×1024/DPR 1, region 864×615.
  Initial browser/site load and startup extension reload are outside the timer. Retained real login;
  no fresh consent. Normal DNS/HTTP protocols; no diagnostic address mapping.
- This public site is unmapped in owned staging. Destination discovery/selection, automated title/
  description/Assignee entry and waiting for saved fields are included. Human think/typing/annotation
  time is absent. This is not a configured-site or normal-office p95/median benchmark.
- Timer begins immediately before native toolbar dispatch and ends at Card created visibility.
  Browser-driver observations/local saved-output hashing add some overhead; no time was subtracted.
  Evidence screenshots occur after timing. No artificial fault/restart/sleep inside the timed flow.
- This first sample lacks a separate capture-ready boundary. The helper now records it for future
  profiling; it is not retroactively inserted into this raw result. Primary start/end timers are intact.

The actual report creates exactly 1 card and both 310,452-byte PNGs independently match their saved
SHA256 a38a911c4604b553d182763221e4e5cc01bbd4514b2e310e14768ff647b190a1. All 32 earlier report
summaries stay unchanged; 0 extension / 2 separate CORS/resource errors. Source restores and remains usable.
No provider send is repeated to replace this slower sample. Browser closed, login/drafts retained.

![Actual sent screen from the measured flow; timings are in the native report, not this screenshot.](sent.png)

Only diagnostic helper code changed. Node syntax/whitespace checks pass; no redundant product suite
rerun or deploy/grant/paid/production/version/collector change. Strict Figma remains failed at 16,913.

Next: profile pre-submit metadata and submit request durations/counts before changing product code.
Keep every actual provider attempt's authorization/queue checks and immutable/create ledger. A
configured owned fixture may help separate one-time destination setup from repeated use, but all
conditions/samples must remain visible; do not hide a slow sample or narrow the requirement silently.
