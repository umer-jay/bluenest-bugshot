# Native multipart worker-loss recovery — 2026-12-10

One owned synthetic22MB PDF in a native in-page Pastael region report, normal DNS/protocols and
retained staging login. `CHIRP_STOP_MULTIPART=1` is a standalone diagnostic scenario; it uses the
existing deterministic PDF and holds the third successful file-send response (after the two PNG
sends). Before stopping, the actual upload ID must match the PDF's durable progress with inflight1,
complete=false and the owned report sending/frozen. No request headers/bodies are exported.

The actual worker must stop and a different execution context reopen the same report ID, fields,
image hashes and attachment descriptor. Retry must use a different upload generation, finish all
three PDF parts, and produce one independently verified provider card with exact downloaded files.
The uncertain earlier upload is abandoned, not falsely acknowledged; it may remain unattached
until provider expiry. No provider/customer schema/auth/ledger state is manually rewritten.

## Verified outcome

[Actual native state](live-evidence.json), [independent provider and whole-file verification](verified.json).
The third send response is HTTP200, exact owned durable PDF progress is inflight1 and incomplete,
and a real worker stop is observed. A different worker context reopens the same ID/fields/images/
attachment. Retry uses a different upload ID, completes parts[1,2,3] and clears inflight.

Exactly one actual owned card:
https://app.notion.com/p/432d8c3ba71581579908ce7408887f16

Both310,452-byte PNGs match saved SHA256
`a38a911c4604b553d182763221e4e5cc01bbd4514b2e310e14768ff647b190a1`.
The entire22,020,523-byte PDF matches
`855aad71012178db3be314b3ef3727c2bc503aaa7179749f12b9395c73a26832`.
All three files downloaded whole. All36 prior report summaries unchanged, zero extension/site errors.
Browser closed, retained login/drafts kept. No second report ID or manual ledger reset.

![Actual reopened interrupted report while fields load, before native Retry.](retry.png)

![Actual successful sent screen after recovery.](sent.png)

Only diagnostic helper changes. Node syntax/whitespace checks and actual native/provider receipt
pass; no redundant product suite. [Hosted79dff46 full246 checks/dry-run](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48456164572)
are green: [recorded job/head](hosted-ci.json). No new full-suite run is claimed for this helper head.
 Product code remains
unchanged; no new permissions/paid/production/version/collector changes or Worker deployment.
This fault-injected run is not a performance/CPU benchmark. Full-flow speed/Figma remain open.
