# Saved screenshot editor integration — 2026-12-09

The existing owned-fixture capture can now open the Figma-based editor with its actual saved PNG,
report fields and captured identity. Edits persist in IndexedDB, and Create card/Retry uses the
existing background upload/send path. The new path does not depend on the currently active tab
after capture. It remains restricted to the existing staging proof, not arbitrary storefronts.

![Native editor showing the actual captured fixture and durably edited report fields.](case-study/assets/2026-12-09-saved-editor-draft.png)

## Real staging verification

The new editor now also has a [real native OAuth/staging/Notion receipt](staging/LIVE-EDITOR-RESULT.md).
Edited fields survive close/reopen and match the created card; downloaded screenshot bytes match
exactly. The synthetic evidence below remains separate. IPv4 diagnostic required; CPU, IPv6 and
broader acceptance remain open.

## How to use this slice

Build/load the v2 extension, start `node scripts/proof-fixture.mjs`, open the owned fixture at
`http://127.0.0.1:4173/fixture.html`, and activate Chirp. Connect if needed, capture, then click
**Open saved editor**. This opens a tab pinned to the captured source tab and Chirp ID. The toolbar
action still opens the proof controls; no new host grant or injection permission is introduced.

The query-free `editor.html` remains the isolated Figma review with demonstration data. Links with
`tabId` and `chirpId` open saved-capture mode; invalid links show an error with a retry action.

## Supported data

The deployed proof endpoint accepts title (up to200 characters), description (up to2000), priority,
the configured staging project and the saved screenshot. The connected editor exposes those
capabilities. Reported by comes from the saved identity and is checked against the current local
connection; Notion verifies the authenticated reporter again at send time.

The destination/project are fixed. “Staging Bugs” is a UI label for the configured destination,
not a fetched database title or a general schema picker. Deadline, Assignee, extra files and Slack
are hidden in connected proof mode because its transport does not support them. Dropped/pasted
files are refused explicitly. They are not silently accepted then omitted. The separate review
fixture still demonstrates the wider form states for later integration.

## Draft and retry invariants

- The background accepts only exact LOAD/SAVE/SEND shapes from its own top-level editor document,
  with the browser-provided extension ID/origin/URL and matching source tab/Chirp ID. Real extension
  tabs have `sender.tab`; origin/URL/frame checks distinguish them from content scripts. Other
  pages, frames, origins, report targets, unknown fields and unbounded input are rejected.
- The bridge returns view data, not credentials or screenshot bytes. The trusted editor reads the
  matching Blob from local IndexedDB and displays it with a revocable object URL. It neither
  re-captures its own tab nor alters the saved image. Changed person/workspace is refused.
- Saves run through the existing background Web Lock. Each draft has an optional revision and
  editable field snapshot; empty in-progress titles are allowed locally. Legacy records need no
  schema migration or erasure. A stale second editor cannot overwrite a newer revision. Its local
  text stays visible/copyable; discarding it and reloading the saved version is an explicit action.
- Close waits for queued saves. Same-tab reopen and extension reload restore the last confirmed
  saved state. A hard tab/browser termination during an unconfirmed save can still lose those
  in-flight keystrokes; the displayed Saving/All changes saved status makes that boundary visible.
- Before the first upload, the request is normalized and frozen durably. Later retries use exactly
  that title/description/priority, source metadata, asset ID, bytes and Chirp ID. Editing a failed or
  interrupted send is refused. This conservative proof cannot revise/clone a frozen report yet.
- The parent owns pending submission across closing/reopening the component. Reopening while the
  request is in flight stays read-only with submit disabled. A lost bridge response requires an
  explicit saved-state reload before further action. A persisted sending record restores as an
  interrupted retry, without clearing or replacing it.
- The sent state uses a schema-validated HTTPS Notion URL. Repeat sends of a locally sent draft
  do not create another transport operation. This does not complete general S-8 reconciliation.

![Native retry state after a synthetic uncertain-create response. Fields and source capture remain locked to the same report.](case-study/assets/2026-12-09-saved-editor-retry.png)

## Verification and what it proves

Full `pnpm check` passes **97 checks** plus type checks/builds:15 root,28 extension,51 Worker and
3 native Chromium tests (5.3s). The final native test was also run with a serialized-body assertion
and machine-readable evidence output (3.2s). [Evidence](editor-integration-evidence.json).

Eight new focused tests cover strict payload/link parsing, caller identity/origin/frame checks,
redacted views, empty drafts, revision conflicts, normalized freeze, interrupted state, same-body
retry, sent repeats, changed reporter/workspace and frozen snapshot tampering. Earlier upload,
hash and identity controls still pass.

The native test uses actual Chrome action permission, capture, IndexedDB, Preact UI, runtime
messages, worker reload and image-byte hashing. It verifies two simultaneous editors cannot lose
newer changes, close/reopen during an in-flight send prevents duplicates, a double submit sends
once, and reload/Retry preserves edited fields and the exact serialized request body. It checks
that screenshot bytes/hash and report ID remain identical and URL query/fragment markers are absent.
Observed console/page errors: zero. Owned browser profiles/server are cleaned up after the test.

The session and staging HTTP responses in this run are **synthetic**. The first POST receives a
synthetic uncertain-create503; the second receives a synthetic receipt. No new live Notion card,
provider deduplication or general uncertain-outcome recovery is proved by these screenshots.
The earlier [real native receipt](staging/LIVE-SUCCESS.md) remains separate evidence.

![Sent screen from the native integration test, driven by a synthetic receipt. This does not prove a new live Notion card.](case-study/assets/2026-12-09-saved-editor-sent-synthetic.png)

The first native attempt exposed an incorrect assumption that any `sender.tab` meant a content
script; actual extension tabs set it too. Exact browser-supplied extension origin/URL/frame checks
fix the distinction without opening the bridge to web-page callers. The complete suite passes
after this correction. An additional test-source typing error was corrected before acceptance.

## Annotation follow-up

[Annotation tools/crop/history](ANNOTATIONS.md) now work in saved mode and persist the flattened PNG
with the same revision/lock checks. [Real annotated receipt evidence](staging/annotation-live-evidence.json)
verifies shapes/text and exact downloaded bytes. At that checkpoint original/history stayed local and a separate original
attachment was not implemented; the later two-image follow-up below now covers it. Earlier automated evidence above predates this follow-up.

## Separate output follow-up

[Two-image output](DUAL-OUTPUT.md) now prepares the annotated image and protected full original
with immutable references, legacy draft upgrade and capability gating.107 local checks pass. Staging
[real two-image verification](staging/DUAL-OUTPUT-LIVE.md) now passes under recorded conditions;
CPU/fidelity/general acceptance remain open. Earlier single-PNG records above remain historical.

## Remaining work

The initial integration slice had no Worker deployment or route widening. The approved two-image
follow-up now deploys the new capability/transport while retaining legacy support. No new permission,
version or extension identity change.
A real saved-editor receipt is verified under the linked conditions; no free-plan CPU/IPv6 acceptance. Existing capture collector/CI/beta gates remain.
The [known Figma pixel differences](design/editor-review-2026-12-09/README.md) stay explicit; dynamic
fixture content and new send/closed states are not a new whole-screen parity pass.

Next implement the reviewed general destination/schema/field/file transport and remaining fidelity,
then real storefront/in-page capture with its permission review. The narrow live editor receipt
is verified; broader beta acceptance remains pending. Full S-2/S-3/S-6/S-8 remains open.

**Copy for agent remains required in Phase2**, reaffirmed by Umer after its purpose was explained:
copy a report link, summary and captured diagnostics into a prompt usable in an AI coding tool.
It is not a working button in this slice; see frozen SPEC S-6.4.
