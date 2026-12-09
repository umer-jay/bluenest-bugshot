# Selected database/project — actual staging verification

2026-12-09. Umer approved90154ee and changed the deployment rule: routine verified staging updates
for authorized work no longer need repeated approval. Rule/preferences/workflow committed as2130181.
Production/team deployments still require approval. [Current rule](../../../AGENTS.md).

## Deployment and target

Runtime source90154ee is active as `c04f5e94-7d5e-4f34-8825-7bd2002db9a3`, deployment
`731e66f2-6478-4e19-84fb-6bae06ed413c`. Authenticated precheck found expectedefaf6706 and unchanged
settings; post-deploy readback matches. Rollback `efaf6706-fec8-4c0e-abf4-f9e59c9bb4c0` retained.
Upload838.54 KiB/135.30 KiB gzip, startup25ms (not request CPU). No migration, permission, secret,
release-version, paid-plan or production deployment change.145 source checks/types/builds remain valid.

## Real result

Created an owned [second staging Bugs fixture](https://app.notion.com/p/431d8c3ba715816cb238d10975a5b0c4)
under the existing Chirp staging page, using the full approved schema and two synthetic Project
options. This is test setup through the Notion connector, not the product's unfinished Create Database
feature. No client database was changed. The existing real OAuth grant immediately discovers/accesses
it without a new consent prompt; no token/session seeded and no provider mocked.

Actual saved editor changes from the old default source to this source, then from Destination A to
**Destination B**. High priority, Deadline2026-12-31 and Umer self-assignee persist through close/reopen
and all-tools/privacy/crop annotation saves. Revision21. The saved-profile login is reused after
loading the current extension background; connect skips OAuth.

![Actual editor before send, with selected staging database/project and real identity.](editor.png)

[Verified card](https://app.notion.com/p/431d8c3ba7158167ae7afeb0b181df92), Chirp ID
`dcd0992e37e74abda48d81b9ee96701a`. Independent connector query finds exactly1 row in the selected
source and0 in the old default source. Project/date/assignee/priority/reporter match the sealed request.
Independent page fetch confirms the source parent; downloaded context matches fields and session
reporter. Both downloaded PNGs match saved local exports byte for byte, have distinct Notion file
IDs, and retain privacy pixelation. Annotated body is cropped; full original omits drawings.

| Role | Dimensions | Bytes | SHA256 |
|---|---|---|---|
| Annotated body |792×562|47,355|`7d16bbe516f7b6f0175c1ce8e245dc2fa5b93c609d4736ee63553d671180c832`|
| Protected original |1100×780|29,244|`9be2d441223b984f0c54f21730b88f49a0274f3103a51182d6fa13182d2ef347`|

![Actual sent state.](sent.png)

[Sanitized evidence](evidence.json), [annotated image](annotated.png), [protected original](original-protected.png).
No new console/request errors. Owned browser/fixture server/Worker tail stopped. The private saved
profile (0700, ignored) and owned Notion fixture remain for future checks; signed URLs/raw session
material remain private. The live helper's new destination command is now exercised successfully.

## Limits

Worker tail on the active version: catalog8ms; source detail5/6/3ms; selected-source fields8/7ms;
uploads12/10ms; send29ms. The initial legacy field-options request was14ms. The recorded10-ms CPU
budget remains failed, including the send. These are single-run observations, not a causal comparison
or acceptance of large-ledger query scaling. No paid upgrade or budget waiver.

Successful native execution uses the existing staging-only IPv4 override and owned capture fixture;
general IPv6/client acceptance remains open. This is one actual selected-source receipt, not full
ambiguous-create recovery. The cross-database ID guard remains locally tested, not fault-injected live.
Strict Figma21,196 differing pixels is unchanged; no new rendering source or1:1 pass. Settings
creation/repair, shared site mappings, guest assignment, extra files and in-page capture remain.
