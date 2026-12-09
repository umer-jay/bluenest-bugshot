# Durable attachments — actual staging receipt

2026-12-09. Runtime24ba735 deployed as `9e5a892b-b874-4a34-91f2-3d1a82eea4c1`, deployment
`67948eeb-a498-4513-867d-79bc4b9359c5`. Authenticated target/settings precheck passed. Only migration
0004 was pending; applied its additive metadata/progress/lease table, with no old table/data changes.
Migration list then reports none pending. Post-deployment settings match; rollback
`c04f5e94-7d5e-4f34-8825-7bd2002db9a3` retained, leaving the additive table intact if used.
Bundle851.16 KiB/137.87 KiB gzip; startup44ms is not request CPU.161 source checks/types/builds pass.
No production/paid-plan/permission/key/release-version/secret change.

## Actual report and independent downloads

[Verified Notion card](https://app.notion.com/p/431d8c3ba715815385f7d14c2ac0ebfa), Chirp ID
`51ebf2dbbfda452cbe09e245ffdd652c`. Actual retained session, native capture, deployed company Worker
and Notion; no seeded identity or provider mocks. Page and attachment contents are owned synthetic
fixtures. Existing login is reused without another prompt. Destination B in the owned second staging
Bugs source is retained; no client database was touched.

The editor saves a protected image reference, text note and valid PDF22,020,523 bytes (>20MiB), closes/
reopens with the files, and sends them with both screenshot roles. Upload path reads their saved local
blobs. Independent Notion query finds1 selected-source card and0 old-default cards. Source/project/
priority/date/assignee/session reporter match. Downloaded context exactly matches sealed report fields
and all attachment references.0 new console/request errors; all annotation/privacy/crop checks pass.

![Actual saved editor with image, TXT and >20MiB PDF before sending.](editor.png)

| Role | Bytes | SHA256 |
|---|---|---|
| Annotated screenshot (792×562) |47,355|`7d16bbe516f7b6f0175c1ce8e245dc2fa5b93c609d4736ee63553d671180c832`|
| Full protected original (1100×780) |29,244|`9be2d441223b984f0c54f21730b88f49a0274f3103a51182d6fa13182d2ef347`|
| Extra reference.png (1100×780) |29,244|`9be2d441223b984f0c54f21730b88f49a0274f3103a51182d6fa13182d2ef347`|
| Extra notes.txt |29|`a655a0fe620001fdfcb1251730bbaa5af6bd0fed6fcee603f064a3de11edefdf`|
| Extra large-fixture.pdf |22,020,523|`855aad71012178db3be314b3ef3727c2bc503aaa7179749f12b9395c73a26832`|

All5 independently downloaded files match saved exports byte for byte; all5 Notion file IDs are
distinct. The reference image deliberately reuses protected original bytes, with a separate file role/
ID. Generated chirp-context.json is a sixth download, checked separately. Privacy pixelation remains in
both screenshots; only annotated output has drawings/crop. Raw large PDF/signed URLs stay private.
[Sanitized evidence/progress/hashes](evidence.json), [annotated PNG](annotated.png),
[protected original](original-protected.png).

![Actual sent state.](sent.png)

D1 readback confirms3 completed owned attachments, part counts1/1/3, no in-flight parts or leases.
Tail records PDF parts1/2/3 and completion before card creation. Real failure injection was not done;
native/workerd tests separately prove frozen retry, new generation after unknown part state, and
lost-completion reconciliation. No5GiB throughput/limits claim.

## Diagnostic wait and remaining gates

The first destination helper command reported a false timeout: its8-second local guard expired while
an actual metadata request took9267ms. The selected source/project had saved correctly; independently
checked before files/send. Helper now waits up to60 seconds for durable selection, syntax checked.
This is a diagnostic change only, not a product fix or another Worker deployment.

Large PDF part CPU158/163/26ms; send30ms. Small extra parts11/10ms. The recorded10-ms budget still
fails substantially, especially at large sizes. Successful responses do not establish free-plan
reliability, causal optimization or production readiness. No paid upgrade or budget waiver.
Existing staging-only IPv4 override/owned capture fixture limits remain. Strict Figma21,194 differing
pixels has no1:1 pass. No CSS/asset/rendering code changed during deployment. Broad edit-after-failure,
Settings/repair/mappings/guests, in-page capture and general beta acceptance remain open.

Owned browser/fixture server/tail are stopped; private saved profile remains0700/ignored. Owned Notion
fixture and local test files remain for follow-up; no credentials, signed URLs or large binary in Git.
