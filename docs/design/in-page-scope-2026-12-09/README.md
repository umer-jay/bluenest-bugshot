# In-page screenshot and composer slice

2026-12-09. S-2.1 and unmapped-site part of S-1.4. Implement visible screenshot→existing saved editor
on the source page, plus explicit database/project confirmation and optional shared domain mapping.
Region/full-page modes, capture telemetry integration and full S-2/S-3 acceptance remain separate.
Collector acceptance remains Inconclusive; do not silently enable the research collector.

## Concrete permission proposal

Before this slice, v2 permissions were activeTab/storage/identity. Approved additions:

- scripting: inject the on-demand host after a toolbar/keyboard action, using activeTab. No broad
  host grants, persistent content scripts or automatic injection while browsing.
- notifications: show the required “Chirp can’t capture this page” message for restricted pages.

The existing extension key/version, Notion/staging hosts and production/v1 build remain unchanged.
Umer explicitly approved both for v2 staging on2026-12-09; the built manifest now includes them.
No broad host grant or persistent content script was added. Key/version and existing hosts match.

## Isolation and safety

Keep provider credentials and report/file IndexedDB in the extension origin. On-demand isolated
host mounts a closed shadow root and extension iframe. Its session is bound to source tab/top
frame document, expected HTTP(S) origin/URL and one iframe document ID. The iframe never exports
credentials/report data via window.postMessage. No page-supplied destination/API URL is accepted.
The same durable report and revisioned background operations handle edits/send/retry. Closing or
Escape waits for saved edits, removes the host, and never sends. Full-document navigation cannot resume a frame
session; same-document, same-origin navigation can save the already-pinned report, while capture
requires the exact URL before/after pixels. Duplicate toolbar actions focus the existing frame
instead of replacing unsaved editor work. reopening explicitly establishes a new binding while keeping the saved draft.

Capture before mounting the host; recheck tab/document and URL around screenshot. No research
console/network/action collector is enabled. Native proof uses owned synthetic pages only. Real
client/theme and full privacy/performance acceptance remain open. Mapped sites pin the shared
choice; unmapped sites require explicit database/project before send and offer to remember the
root domain mapping without silently overwriting a teammate’s change.

## Review/acceptance

Official Figma context must be reused for the composer; strict pixel comparison remains required.
Preserve the known failed parity result until exact comparison passes. Test source/iframe spoofing,
navigation, duplicate opens, close/escape, pending destination and revision conflict safety. After
permission approval, run actual Chrome injection/capture/edit/mapping/send/reopen on owned fixtures,
archive screenshots, update repo/Notion case study, and commit/push each completed step.

## Local checkpoint

217 checks/types/builds pass (39root/71extension/103Worker/4native Chromium). Native toolbar opens
and closes the real embedded frame on an owned page with hostile CSS and frame-src none, without
a new report/tab when disconnected. Unit checks cover spoofing, source document replacement,
same-document edit/capture distinction, pending destination and teammate mapping conflicts.
Legacy relay/recovery native tests explicitly select the developer proof action in their disposable
profiles; the production-default toolbar is tested separately and remains launch.html.

The first connected run exposed an invalid empty transport title before persistence; the draft now
keeps a valid placeholder envelope and a separate blank editable title. Required title still blocks
send. A later helper incorrectly looked up a tab URL before activeTab access and then a sent report
after its per-tab slot had been reused; these are diagnostic fixes, not permission relaxations.
The connected native flow is being repeated for final receipt/readback and screenshots. No Worker
deployment, production activation or capture-collector integration. Strict Figma still open.

## Live verification completed

[Actual receipt/screenshots/strict diff](../../staging/inpage-live-2026-12-09/README.md) now verifies
the connected visible flow.218 current checks valid; remaining modes/collector/themes/timing/Figma
are not accepted. The prior local checkpoint and failed helper attempts above remain historical.
