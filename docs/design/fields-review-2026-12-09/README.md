# Saved Deadline and Assignee — prepared staging review

2026-12-09. Prepared review below records the pre-deployment checkpoint. **Subsequently approved,
deployed and independently live-verified:** [actual receipt and CPU limits](../../staging/fields-live-2026-12-09/README.md).
The remaining sections preserve what was ready before that approval.

The saved editor now loads the configured staging schema and workspace member options through an
owned, authenticated Worker route. Deadline and Assignee persist through edits, close/reopen,
annotation saves and immutable send retries. Clearing a choice removes it from the outgoing report.
The Worker writes Notion properties and context; Reported by still comes from the actual session.

Options are installed only after complete pagination (at most20 pages of100 entries), with repeated
cursors rejected and opaque cursors encoded. The response excludes emails, avatars and bots. Before
creating a new card the Worker verifies the selected person belongs to the connected workspace.
Existing-page reconciliation precedes this check, preserving recovery after an ambiguous create.

**Scope:** the configured staging destination and its approved schema, workspace members only.
[Notion List all users](https://developers.notion.com/reference/get-users) excludes guests; this picker
does not discover guests. General destinations, optional schema variants, guest assignment, extra
attachments and the in-page entry remain subsequent work. This does not complete S-6.1.

Metadata outages retain choices and images; retry loads the options again. A removed selected member
is shown as unavailable and must be changed or cleared. Field-free legacy requests keep their prior
JSON shape. New filled reports negotiate field support before persisting sending state or forwarding
images. An old Worker therefore keeps them editable, with no upload/create. Older editor builds do
not understand extended editor records; upgrade the UI instead of erasing local data to downgrade.

## Verification and screenshots

All135 checks pass:20 root,38 extension,74 Worker,3 native Chromium, plus type checks and builds.
Native tests reload the real extension, cover its service worker and durable editor, exercise option
failure/member removal recovery, and verify saved fields plus byte-identical retry payloads.
Provider/session responses in these native tests are synthetic; they are not live Notion receipts.
The diagnostic helper supports reading people and editing these fields; syntax checked, new live
branch awaits the deployment below.

![Actual native saved editor with Deadline and Assignee; synthetic session and provider.](saved-fields.png)

![Actual native sent state from the same synthetic provider test.](sent.png)

Fresh official Figma MCP source: file wDPf3PQbym860jK1TwrA6s, node2:17532,1440×1024.
[Strict full-frame report](comparison/report.json):21,196 differing pixels (1.437446%), absolute channel
error3,245,240. No masks, resizing or tolerance. Reference SHA256
`2901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a`.
Query-free demonstration rendering is unchanged; filled saved-editor behavior is separate evidence.
**No1:1 pass.** [Reference/actual/diff/overlay](comparison/index.html).

## Concrete deployment for approval

Company-config dry-run passes:830.72 KiB /133.74 KiB gzip. From `apps/worker`:

```sh
npx --yes pnpm@10.23.0 exec wrangler deploy --config wrangler.company.review.jsonc
```

This updates the existing `chirp-v2-staging.axel-ece.workers.dev` Worker on the same company account
and D1 configuration. No migration, secret, extension permission, version or paid-plan change.
Explicit approval is required by AGENTS.md. No deployment has been attempted for this slice.

Before deployment, refresh authenticated access and reread active settings/version; stop on failure.
Last recorded active version (rollback candidate): `7fba9d17-9896-467c-9776-b020ba33429d`.
After approval, reuse the dedicated private saved browser profile, load actual member options, select
an available member/date and send one report. Independently verify properties, session reporter,
context and both downloaded image bytes. Measure CPU including the new directory/validation calls.
No new CPU result exists; the prior34/24-ms send measurements still fail the recorded10-ms budget.
Native IPv6, general product acceptance and strict visual parity remain open.
