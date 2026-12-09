# Durable attachments — local checkpoint and staging rollout

2026-12-09. Prepared review below preserves the local checkpoint. **Subsequently deployed and
independently verified:** [actual multi-file/multipart receipt and CPU limits](../../staging/attachments-live-2026-12-09/README.md).

The existing Figma attachment tiles, remove control, file input and drop/paste paths now persist
extra files in the saved editor. Real blobs live in a separate IndexedDB attachment store; report
references remain small. Schema v2 upgrades existing drafts without deleting them. Owned background
messages check report identity and editor revision before attaching/removing; stale/frozen editors
cannot change files. Removal drops the report reference and its local blob. Initial staging/save
failures retain existing report data and surface an error; local disk quota still applies.

File name/type/size and SHA256 hashes of each part form an immutable manifest. The Worker binds it
to session connection and Chirp ID, verifies every part's exact size/hash, and resolves only complete,
unexpired owned uploads before creating a card. Extra image/file blocks appear after the main
screenshot, in report order, with their references in context. The protected original and generated
context remain in Files; screenshot roles and attachment IDs must be distinct. No R2 file storage.

Up to20 extra files, each up to5GiB at the protocol boundary. Notion's actual workspace/type limits
still apply. Files up to20MiB use one part; larger files use10MiB parts (last may be smaller).
Only a bounded part is buffered on the Worker. Unknown/interrupted part state is durably marked
before provider I/O; retry creates a new upload generation instead of replaying an uncertain part.
Confirmed parts are reused. Completion reconciles a lost response through provider retrieval. Leases
and generation headers prevent stale upload progress from being applied to a replacement session.

Retries preserve the exact sealed report/file identities and bytes. Capability negotiation on old
Workers fails before images/files are forwarded. Legacy requests without attachments retain their
shape. Frozen reports stay immutable even on provider/type/size rejection; files remain local for
retry. This is not a complete edit-after-failure recovery workflow or acceptance of all file types.
Older UI builds cannot open local schema v2: keep the new build rather than deleting data to downgrade.

## Verification

All161 checks pass:21 root,47 extension,90 Worker,3 native Chromium; type checks/builds and helper
syntax pass. Native checks use real capture/service-worker/storage/reload with a synthetic session
and provider: input/drop/paste/remove, persisted image/TXT/PDF, reopen, frozen removal, and identical
failed-send retry. Workerd tests verify exact single/multipart bytes,21MiB+13-byte multipart relay,
owner/hash/name binding, bad/stale parts, incomplete completion, lost completion reconciliation and
abandoned in-flight generation recovery. The initial large-array deep comparison exhausted the test
runner; exact digest comparison fixes verification without changing uploaded bytes or production limits.
No5GiB performance claim. Screenshot/source pixel behavior is unchanged.

![Actual native saved editor with image, pasted text and dropped PDF; synthetic provider/session.](saved-attachments.png)

Fresh official Figma MCP root2:17532, filewDPf3PQbym860jK1TwrA6s, native1440×1024, same reference
SHA2562901c8e8beb9177a60f598b9c066bc2b7bb3b2feb1070192de64ffffc77afa8a. Existing assets/components
reused; no CSS/assets/fonts changed. [Strict complete-frame comparison](comparison/report.json):
21,194 differing pixels (1.437310%), absolute channel error3,245,210. No masks/resizing/tolerance.
Two pixels differ from the previous render; no meaningful visual improvement or1:1 pass is claimed.
Filled attachment screenshot is separate functional evidence.

## Staging deployment

Company dry-run851.16 KiB/137.87 KiB gzip. Before deploy, authenticate and reread account/settings,
active version and migration ledger. Apply only the new additive0004 attachment table; preserve all
existing rows. Then deploy with the existing company config. Last recorded active rollback candidate
is `c04f5e94-7d5e-4f34-8825-7bd2002db9a3`. Worker rollback leaves the additive table intact.

From apps/worker:

```sh
npx --yes pnpm@10.23.0 exec wrangler d1 migrations apply chirp-v2-staging-auth --remote --config wrangler.company.review.jsonc
npx --yes pnpm@10.23.0 exec wrangler deploy --config wrangler.company.review.jsonc
```

New route family `/v1/attachments`: authenticated capability, immutable init, bounded part PUT and
completion POST. New `X-Chirp-Upload` CORS header; no extension permission/key/version change.
No production/paid-plan/secret/config binding change. Source/schema/property rules are unchanged.
After readback, reuse the private saved browser/login, choose the owned destination test database,
attach an image, text note and valid PDF over20MiB, reopen and send. Independently check source,
properties/context and exact downloads of both screenshot roles and all3 extras. Measure tail CPU.
Previous selected-source send29ms already exceeds10ms; CPU/IPv6/Figma/general beta gates remain open.

Primary references: [Notion create](https://developers.notion.com/reference/create-file),
[send parts](https://developers.notion.com/reference/upload-file),
[complete](https://developers.notion.com/reference/complete-file-upload).
