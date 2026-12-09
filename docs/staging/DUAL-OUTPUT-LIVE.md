# Real two-image receipt — 2026-12-09

[Verified Notion report](https://app.notion.com/p/431d8c3ba71581dda964c2e3c89365f1) · [Sanitized evidence](dual-output-live-evidence.json)

Source`d2a9568` was deployed after Umer's approval as Worker version
`e3255be8-84e4-485f-a98e-f4f417944786`. Remote settings/bindings match the recorded pre-deployment
configuration; previous version`0d04837d-c140-42da-aeca-f3c8673321c1` remains the rollback reference.

Umer completed native Notion sign-in/consent in an owned disposable Chrome profile. The extension
captured the owned fixture and exercised all drawing tools, text, Move, pixelation, nested crop,
Undo/Redo and close/reopen before sending. No session was seeded or provider response mocked.
The saved report is sent/frozen, revision17, annotation-history index10.

![Actual native editor restored before the real two-image send.](../case-study/assets/2026-12-09-dual-live-editor.png)

## Independent Notion verification

Querying the staging source by Chirp ID`8699ca36899e41358fb74b4089915d90` returned exactly one row,
no further results. Title/description/High priority/Project/Status/source URL and authenticated
Reported by match the saved request. Native body image and screenshot file have distinct file IDs.
Downloaded context matches the report/person and declares originalPrivacyRedacted=true; diagnostic
collectors remain explicitly unavailable. No extra source/layer data was sent in the JSON.

| Output | Bytes | Dimensions | Download matches saved bytes |
|---|---:|---|---|
| Annotated body image | 115,613 | 1584×1124 | Exact |
| Original attachment with privacy masks | 91,442 | 2200×1560 | Exact |

- Annotated SHA256: `ffe6652bf7faaa14f046e0eee4af8acf087bc292a97c2a55d1e43ddb726d0b29`.
- Original SHA256: `5bfde875b63d8e8d32076ebfe8810085a0f27adf929818fbabeaf690fcb6b136`.

The original is the full source capture without drawing marks. Comparing its decoded pixels with
the captured source finds144,004 changed pixels inside the mask, zero outside it, including33,592
protected pixels outside the annotated crop. Thus the attachment preserves the full source layout
and its privacy treatment. Both downloaded files are byte-for-byte equal to their saved exports.

![Actual original downloaded from Notion: full capture, pixelation and no drawing marks.](../case-study/assets/2026-12-09-dual-live-original.png)

## Runtime and limits

Tail events identify the deployed Worker version and outcome=ok. Annotated/original PUTs used10/7ms
CPU (2827/3030ms server wall time); POST /v1/chirps used21ms CPU/7630ms wall time. The last value
exceeds the project's recorded10-ms Free-plan budget. **Free reliability acceptance stays open**;
no plan or limits were changed. Client wall measurements are separately recorded in the JSON.

An isolated staging-host IPv4 mapping104.21.90.161 was reverified and used. General native IPv6
compatibility remains unresolved. Non-native Python HTTP probes returned non-JSON403; native
OAuth/capability/upload/send succeeded. Native login produced9 provider/auth errors before capture;
the count stayed9 through sending, with no new capture/editor/send errors observed.

Owned browser/profile/fixture server and runtime tail were closed after evidence extraction.
The prior107 local checks/types/builds remain the source-build gate; no runtime code changed in
this deployment/evidence step. Helper folder/private error diagnostics pass node syntax check.

This verifies the two-image contract on the owned fixture under those conditions. It does not
establish live ambiguous-create retry, general storefront/capture-mode/DPI/zoom/performance, CI,
Figma1:1 or beta acceptance. Earlier single-PNG and synthetic evidence remain historical.
