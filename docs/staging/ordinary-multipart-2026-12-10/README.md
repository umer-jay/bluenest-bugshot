# Ordinary-network native multipart attachment — 2026-12-10

The previous [22 MB direct-editor receipt](../direct-editor-2026-12-09/README.md) used diagnostic
networking and a developer editor. This check covers normal DNS/HTTP protocols, the actual native
in-page Pastael capture/editor and retained staging login. Only an owned synthetic PDF is attached;
no client files, personal inputs, Shopify/theme/cart/order writes or collector.

The diagnostic `CHIRP_LARGE_ATTACHMENT=1` option requires one capture mode and excludes timing/fault/
rapid-submit scenarios. A deterministic valid PDF (same fixture structure as earlier proof) is selected
through the native file input, persisted, then a real worker stop and editor reopen must retain its
entire attachment descriptor. Send must persist completed direct progress with parts[1,2,3], no
in-flight part, and independently verified provider/download bytes. No product code changes.

## Actual result

[Native state/screenshots](live-evidence.json), [independent provider/files](verified.json).
Native run completes with zero extension/site errors and all35 prior report summaries unchanged.
Real worker termination is observed; a new worker reopens the same saved report, fields, screenshot
hashes and exact attachment descriptor. The three-part PDF upload finishes with parts[1,2,3],
complete=true and inflight=null. This is a restart **before sending**, not an interruption during
multipart upload; that live recovery scenario remains distinct.

Exactly one actual card:
https://app.notion.com/p/432d8c3ba7158161a4e2cf23e4cf3ede

| Independently downloaded role | Bytes | Complete SHA256 |
|---|---:|---|
| Annotated PNG | 310,452 | a38a911c4604b553d182763221e4e5cc01bbd4514b2e310e14768ff647b190a1 |
| Protected original PNG | 310,452 | a38a911c4604b553d182763221e4e5cc01bbd4514b2e310e14768ff647b190a1 |
| ordinary-large-fixture.pdf | 22,020,523 | 855aad71012178db3be314b3ef3727c2bc503aaa7179749f12b9395c73a26832 |

All files download whole and match exactly; no partial-only or metadata-only verification.
No signed URLs/provider credentials/PDF binary committed. Browser closed, login/drafts retained.

![Actual in-page editor with saved PDF after worker restart.](editor.png)

![Actual sent screen.](sent.png)

Diagnostic helper syntax/whitespace checks and actual native/provider runs pass. Product is
unchanged, so no redundant local full-suite rerun. [Hosted7a305d2](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48451976528)
passes the current full246 checks and dry-run: [recorded job/head](hosted-ci.json).
 No new Worker CPU or speed pass
is inferred; this is functional multipart integrity/restart coverage, not a benchmark. Prior full-flow
22.19s and strict Figma16,913-pixel gates remain open. No deploy/permissions/paid/production/version.
