# Real screenshot-to-Notion proof — 2026-12-09

**The narrow live P0-D screenshot path is verified under an isolated IPv4 diagnostic condition.**
General IPv6 transport and the free-plan CPU budget remain open; this is not a production release.

## Actual path

Umer signed in and selected the dedicated staging parent in the real extension’s native OAuth
window. Chrome.identity completed its real verifier-bound Worker handoff. No token/session was
seeded, no provider was mocked and no cross-browser handoff completed the successful run.
The actual extension action captured the owned fixture, retained PNG/report in IndexedDB and sent
through the deployed company Worker directly to Notion. No R2, paid upgrade or production edit.
Deployment:0d04837d-c140-42da-aeca-f3c8673321c1, compatibility fix commit4c0baa1.

[Primary real card](https://app.notion.com/p/430d8c3ba715813d9d86dba2887fb316).
Independent connected-Notion fetch/query verifies the exact staging data source, Project Chirp proof,
Status Triage, Priority Medium, fixture URL, Chirp ID734b498703b4468cb3ab59c0bf419d15 and Reported by
matching the OAuth owner. Assignee/deadline remain unset. Context JSON version2/reporter/empty events
and capture-availability flags verified; console/network/action capture is explicitly not claimed.

Notion’s downloaded native PNG is60139 bytes,2200×1560. SHA256 matches the local original draft:
`c94b388dd7310b76d1ecaa656045bc857784011b70d3deb81ab8a73d4a91b91f`.
Image was inspected: synthetic shapes/text only, no visible client/personal data. Saved dimensions
and metadata are the proof’s Tab/PNG-derived measurements, not full S-11/DPI acceptance.

![Actual temporary extension proof screen after successful live send.](../case-study/assets/2026-12-09-native-sent.png)

![Exact Notion-downloaded image, independently hash-matched against the native capture.](../case-study/assets/2026-12-09-notion-verified-screenshot.png)

Repeating Send after success retained the same receipt and one queried matching card. This exercises
the local sent-state guard, not an additional HTTP replay after success; server idempotency and
uncertain-create behavior remain covered locally. A second fresh capture/send for CPU sampling also
succeeded, using the same image bytes with a distinct report ID:
[Warm-run card](https://app.notion.com/p/430d8c3ba7158133ba9ffb23b8df1e3c).

## What the cost check actually found

Cloudflare’s first successful upload/send consumed12/22 ms CPU; the warm sample9/16 ms. All returned
200, but these exceed the documented10-ms Workers Free budget. **Free-plan reliability is not
accepted or guaranteed.** No upgrade was made. Optimize/measure representative work before deciding
whether a paid plan is necessary. Authentication samples3-ms start/8-ms callback do not establish
screenshot or video CPU suitability. Wall times for upload/send were1996/4769 ms and1912/5420 ms.
Only these small60139-byte proof images were measured, not the5-MiB limit or product video.
[Pricing/limits reference](https://developers.cloudflare.com/workers/platform/pricing/).

The browser uses a disposable resolver override to the verified IPv4 edge; native IPv6 TLS resets
remain a network compatibility issue. No product hardcoded-IP workaround or system DNS change.
Provider login emitted6 console/network errors (including Google/FedCM and the intercepted redirect);
none were added during capture/send. Do not describe the entire sign-in console as error-free.
All owned browser/profile/fixture/tail processes were stopped after evidence collection.

## Next

The real screenshot prerequisite for the Figma editor is now demonstrated. Start the Phase1 shared
shell/composer visual slice; retain CPU optimization, IPv6 compatibility, GitHub CI, full S-8 recovery,
final screenshot/DPI/performance checks and beta acceptance as open work. Capture collector’s separate
Inconclusive gate is unchanged. [Machine-readable evidence](live-proof-evidence.json).
Earlier [failed attempt](LIVE-RESULT.md) and [transport/runtime diagnosis](TRANSPORT-FOLLOWUP.md) remain
in history. No push. Umer’s every-step commit preference applies to this result and all future slices.
