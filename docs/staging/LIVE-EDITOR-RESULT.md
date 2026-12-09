# Real saved-editor receipt — 2026-12-09

[Verified Notion card](https://app.notion.com/p/431d8c3ba715817cb6bedce89b6081a8) · [Credential-free evidence](live-editor-evidence.json)

The actual native extension captured the owned fixture, opened the saved editor, persisted an edited
title/description/High priority, closed and reopened it, and created a card through the deployed company
staging Worker. Umer completed native Notion sign-in/consent. No session was seeded and no provider
response was mocked. Only the existing staging scope was used; no client storefront was captured.

![Real editor after close/reopen, before sending.](../case-study/assets/2026-12-09-live-editor-draft.png)

## Independent checks

- Querying the actual staging data source by Chirp ID returned exactly one row, no further results.
  Title `[TEST] Chirp editor live verification — 2026-12-09`, Priority High, Project Chirp proof,
  Status Triage and Reported by Umer Javed match the saved report and actual OAuth identity.
- The fetched page contains the exact edited description and native image/file/context attachments.
  Downloaded context matches the frozen request, Chirp ID and reporter. No diagnostic collectors
  were enabled: empty events and explicit unavailable flags remain truthful.
- Downloaded PNG is **60,139 bytes, 2200×1560**, byte-for-byte equal to the saved capture.
  SHA256: `c94b388dd7310b76d1ecaa656045bc857784011b70d3deb81ab8a73d4a91b91f`.
- Saved record is sent, revision 3, requestFrozen=true. A successful single send is verified;
  live ambiguous-failure/retry recovery is not claimed by this run.

![Actual sent screen after the real Notion response.](../case-study/assets/2026-12-09-live-editor-sent.png)

## Conditions and limits

Default native health fetch failed. The successful disposable browser mapped only the staging host
to its verified IPv4 address 104.21.90.161. This is diagnostic evidence, not a general IPv6 fix.
There were 11 provider/auth console/network errors before capture and still 11 after sending; no new
capture/editor/send errors were observed. The full provider console was not clean.

Asset PUT 200 took 2062 ms; chirps POST 200 took 5042 ms (wall time). No Worker CPU was collected; the existing
Workers Free CPU reliability gate remains open. All 97 local checks/types/builds passed for the source
build before this live run; this checkpoint changes only the diagnostic helper and documentation.
The helper also passes `node --check`. No product runtime, Worker deployment, permission, paid-plan,
version or identity change. Owned browser/profile/fixture server were cleaned up after extraction.

[Known exact Figma differences](../design/editor-review-2026-12-09/README.md), annotations, broader
schema/fields/files, reviewed in-page/client capture, final DPI/performance, CI and full recovery/beta
acceptance remain open. Copy for agent remains required in Phase2.
