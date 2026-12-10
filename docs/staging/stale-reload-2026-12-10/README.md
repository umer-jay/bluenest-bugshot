# Saved reload screenshot URL — 2026-12-10

## Observed cause

[Hosted b991e58 failure](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48474088424)
contains a GET image blob ERR_FILE_NOT_FOUND. Its [safe diagnostic stream](hosted-failure-diagnostics.json)
shows the same document assigning screenshot Blob label 1 at 7269 ms, revoking it at 7270 ms,
then failing its image request at 7274 ms. Compiled callsites map to AnnotatedEditor source assignment
and SavedEditor load-effect cleanup. The parent increments the child key while retaining old media;
the new decoder therefore gets the source owned by the previous effect.

![Actual hosted mocked-provider end state; console failure still makes the run fail.](hosted-end-state.png)

The screenshot records the end state, not the instantaneous lifecycle race. No real Notion card or
customer content is involved. The event sequence and regression establish the resource issue.

## Change and verification

Clear media when explicitly reloading saved edits, before incrementing the load key. The existing
loading guard withholds AnnotatedEditor until the fresh source URL is available. Report identity,
revision/conflict checks, saved fields, screenshot bytes and upload behavior remain covered.

The native regression tracks the previous screenshot label, waits for a new Blob, and refuses any
new decoder assignment of the old label. [Before-fix run](before-regression.txt) fails: expected 0,
received 1 old-source assignments. After the reset, [full check](full-check.txt) passes type checks,
build and all 248 cases: 44 root, 84 extension, 103 Worker and 17 native. Native cases take 53.3 s.
[After diagnostics](local-after-diagnostics.json) contain no console/request/page error and confirm
browser closure. Existing errors[], exact upload/privacy/one-card and stale-conflict assertions stay
strict; no masks, retries or timeout increases. Only a comment changed after that build.

Hosted validation of this fix is pending. The earlier intermittent region RGBA failure remains open
although this run passes all region cases; no region implementation changed. Strict aligned Figma
still differs 16,913 pixels and full-flow speed remains over the target. Retained login/drafts,
Worker deployment, grants, billing, version, collector and design reference are unchanged.

Next: inspect hosted result; preserve raw region baseline/crop on its next failure.
