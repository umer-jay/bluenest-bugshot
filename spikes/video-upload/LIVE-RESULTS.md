# Live large-recording multipart result — 2026-12-08

The authenticated multipart upload, restart/resume, native attachment and full downloaded-byte hash
checks pass on a real **200,645,289-byte** VP9 recording. Hosted playback/seek: **passed**.
The source and the Notion-downloaded bytes are seekable locally. This is a research checkpoint,
not a production video release or blanket S-4/S-8/S-11 acceptance.

## Recording and repair

- Actual approved research extension tabCapture/offscreen recording of an owned synthetic noise
  scene, source navigation and forced extension-worker stop. No desktop/microphone/client data.
- Raw 200,644,940 bytes; repaired 200,645,289 bytes (191.350 MiB,
  200.645 decimal MB). This exceeds200 decimal MB and is below200 MiB;
  it is not the earlier exact200-MiB deterministic binary fixture.
- Duration 36.3514s, captured2940×1912, VP9, one video track,6 clusters/6 keyframe cues.
  Page emulation1280×720 did not set actual capture dimensions. High-entropy encoding target
  50,331,648 bits/s and100-ms timeslices deliberately produce a large file quickly.
- **8/8 large extension checks pass**, including independent recording, stopped tracks/drained
  spool, persisted summary, replacement worker report, repaired export and observed error console.
  Earlier16/16 small lifecycle proof remains historical at commit432571d; it was not overwritten.
- Initial4,278,032-byte packet/spool exceeded the default2-MiB guard and stopped the first attempt.
  Large-only mode now uses an8-MiB threshold; final peak queued bytes 5,147,331.
  Default small-recording threshold remains2 MiB. This is not a production memory-budget decision.
- Browser repair copies encoded clusters from IndexedDB, writes duration/SeekHead/Cues and exports
  in bounded chunks. No ffmpeg, padding, external remux or re-encoding. Repair read/write range
  peaks64 KiB; metadata payload cap1 MiB. These are application bounds, not a measured total heap.
- Local browser playback seeks1/18/35s and decodes distinct frame pixels.

## Authenticated route and live result

Reused the existing Chirp OAuth connection through its browser-origin token request. A terminal
OAuth request failed, while the browser request returned200. No consent/refresh/deployment/settings
change. `/users/me` reported a5,368,709,120-byte workspace upload limit. Chirp OAuth cannot read the
connector-created Research page (404), so it attached to the existing authorized OAuth evidence card:
[existing test card](https://app.notion.com/p/42fd8c3ba7158122952bc0dc0fd56331).
No new page/database was created. The connected Notion tool independently sees the native block.

Path: offscreen IndexedDB repaired draft → **diagnostic disk export** → Node64-KiB file stream →
actual local Wrangler4.171.1/workerd1.20261203.1 Worker → fixed authenticated Notion multipart API.
This is not the future product's direct browser uploader. Its local Node-only relay denies browser
Origins; the earlier browser→Worker→fake-upstream evidence is separate.

- Notion upload `430d8c3b-a715-812c-aa1d-00b260f09982`:20 sequential parts,10 MiB each except final1,415,849 bytes.
- Paused after3 acknowledged parts. Next process sent part4; explicit local503 drained/discarded
  part5 **before forwarding** and retained4 acknowledgments. This is not an injected Notion outage
  or an ambiguous upstream acceptance. Retried only by the next explicit runner invocation.
- Stopped/restarted the actual local Wrangler process with the same private config/key; a fresh
  Node process resumed at part5 and completed20 parts. Uploaded size/status match the source.
- Native block `430d8c3b-a715-8124-ac70-d93ced0fa98f` attached once. Completed-job rerun reused its block ID. Independent
  final fetch sees exactly one video on the original test card. No crash-safe concurrent/exactly-once
  attachment guarantee: uncertain create/attach states refuse replay and need reconciliation.
- Full Notion download matches SHA256:
  `b8d1c7e9b2841598643c1beb3ebdfc39c32cf04e87ea2fe3572b44c22b1d87e9`.
  Initial download timed out after197,787,648 bytes; validated206 Range resume fetched the remainder.
  File bytes/hash were checked incrementally after completion, not inferred from Notion status.
- Signed asset answers206 for `bytes=0-1023`, correct total size and `video/webm` MIME type.
- Hosted video has finite36.3514s metadata. Initial10-second metadata check timed out; later
  metadata loaded, but paused seeking also timed out. The final driver starts muted playback before seeking; it then verifies1/18/35-second seeks and decoded playback from fresh signed storage URLs. The successful attempt followed earlier loading/wait changes, so this does not isolate a single cause or certify start latency.
  Network evidence is sanitized; Notion editor controls were never automated. A local playback
  pass or hash equality does not substitute for the remote player check.

## Relay and runner safeguards

The separate research relay fixes the Notion host/API version2026-03-11 and endpoints, binds
capabilities to upload/size/destination/expiry, validates exact part sizes, streams multipart framing
and allowlists response fields. Raw API errors, tokens and signed URLs are excluded from reports.
Notion redirects are not followed (`manual`); workerd with the pinned date rejected `error` without
an extra compatibility flag. Two initial create attempts failed before outbound dispatch; a full
list reconciliation found no new multipart upload before retry. No duplicate upload was created.

Node state/client/auth and local Wrangler secrets remain outside git in private temporary files.
Worker flow state is carried by a signed capability; no per-upload Worker global state. Key rotation
or capability expiry blocks a resumed job. This is disposable research auth, not production S-8 auth.

Final **15 focused tests** pass (7 live relay,5 duration,3 original relay). A21-MiB generated-header
fixture passes6 runner phases including503 recovery/restart and refusing uncertain create/attach
replay. That fixture is not a recording/live Notion proof. Actual local workerd smoke5/5 passes;
first startup exposed a missing optional runtime binary and then a scalar named-export error,
which were corrected. Historical errors and aggregate artifacts are retained.

## Limits and next step

The large real upload/attachment/integrity gate is now verified. Hosted playback/seek is passed.
The core recording/repair/large-transfer feasibility checkpoint is complete; production integration is not accepted by this run.
Direct browser uploader/auth integration, total heap under production limits, microphone/audio,
trim/timeline behavior, update/full-browser restart/concurrency, ambiguous send retries and Notion
editor-specific controls remain outside this checkpoint. Capture acceptance independently remains
Inconclusive. No production extension/Worker, new permissions, key/version, frozen SPEC, deployment,
push or shared history changed. Existing research permission approval was reused.

[Reproduction and cleanup](LIVE-RUN.md). Evidence lives in `results/live-*.json`; source/build/media
hashes and sanitized aggregate evidence are in `results/live-metadata.json` and `live-evidence.json`.
Preceding duration evidence describes commit432571d; its source hashes are historical, not hashes
of this changed large-test source. Only source/aggregate evidence enters git, not the binary videos.

Sources: [Notion large-file protocol](https://developers.notion.com/guides/data-apis/sending-larger-files),
[create](https://developers.notion.com/reference/create-file),
[send](https://developers.notion.com/reference/upload-file),
[complete](https://developers.notion.com/reference/complete-a-file-upload).
