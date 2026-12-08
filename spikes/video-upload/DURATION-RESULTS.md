# Browser WebM repair and live Notion clip — 2026-12-08

**Browser duration/index repair and a small real Notion upload/attachment/hosted playback pass.**
No ffmpeg is used in this path. The overall video/upload gate remains open for the real 200-MB
multipart Worker→Notion case. The connected upload helper supports only single-part files up to
20 MiB; no larger authenticated route is available through it. No production deployment, new
permission, manifest/key/version or frozen SPEC change. Base checkpoint 37ee839; this follow-up is
committed on docs/notion-project-context, without a push.

## Bounded browser implementation

[webm-duration.mjs](webm-duration.mjs) reads EBML metadata and rebuilds Duration, SeekHead and keyframe
Cues, then copies the original encoded clusters. It does not decode/re-encode video. Range reads
and sink writes are capped at 64 KiB. Metadata payloads are capped at 1 MiB, metadata child/cue counts
at 10,000, and parsed elements at 1,000,000; retained structural indexes have those explicit bounds.
These are algorithm/application limits, not a measured whole-process RSS guarantee.

The [offscreen owner](extension/offscreen.js) records raw chunks to IndexedDB, captures monotonic
stop time **before** awaiting storage flush, and uses chunk-backed range reads to write repaired
chunks into a separate IndexedDB store. A repair failure retains the raw draft and a repair error.
The research build copies the module into the extension. Existing research-only grants are reused;
production permissions remain unchanged.

Supported profile: one VP8/VP9 video track with SimpleBlock in one WebM Segment, including unknown-
sized MediaRecorder Segments/Clusters. Audio, BlockGroup and unsupported structures fail loudly.
Existing index/duration metadata is replaced; modified metadata CRCs are omitted, original encoded
cluster bytes are copied. Duration uses measured recording elapsed time and must not precede the
last media timestamp; it is not an exact packet-end calculation. This is a research profile, not a
universal Matroska remuxer or completed optional-microphone implementation.

## Verification

- Five focused duration tests: payload preservation/idempotence, malformed/truncated/unsupported
  inputs, chunk-boundary reads, short-read rejection and a virtual 200-MiB WebM copy with bounded
  reads/writes. Large fixture padding/discarding sink tests offsets/streaming, not real large video.
- Three existing relay tests remain green. No new production Worker behavior introduced.
- Final approved real extension run: **16/16 assertions**, including worker death/navigation,
  stop/drain/restart, clean worker console/errors, browser repair completion and output-size match.
- Raw 353,240 bytes → repaired 353,412 bytes; 2 clusters, 2 keyframe cues; peak read/write 65,536 bytes.
  The final JS module reproduces the browser output exactly from the same raw input/duration.
- Local browser duration 6.6675 seconds; actual seeks to 1/5 seconds decode expected scene colors.
  Repaired chunks come directly from offscreen IndexedDB; no disk remux step.

The initial successful repair/live clip is retained as an earlier variant. Stop-clock timing was
corrected to exclude storage flush and the normal recording sequence was rerun. A transient stale
CDP session interrupted the restart follow-up; the failed result/source is preserved, the driver
now refreshes its offscreen target, and the final sequence passes. That correction does not prove
all offscreen lifetime/error-recovery behavior. Historical local ffmpeg proof is unchanged.

## Real Notion proof

Used the connected Notion file-upload tool to prepare a one-file signed upload route, then sent
exactly one multipart/form-data POST for each prepared upload. No integration token was extracted.
The initial test clip was replaced with the final stop-clock clip in the same native video block on
[Research findings](https://app.notion.com/p/42fd8c3ba71581628867c2ca6449e8a8).

Final uploaded file 353,412 bytes. Fetching the saved page confirms a native video block; a fresh
signed download returns the exact bytes with SHA256:
`7bcc9de6e827bcf20097d76fdd58b2b40d305f6d6ea029914d62849aca770a92`.
Chrome loads the **Notion-hosted asset**, reports finite 6.6675-second duration, seeks to actual 1/5
seconds, advances playback by 0.6011 seconds and decodes 108 frames. Native block persistence and
hosted playback/seek are verified; Notion editor-specific player controls were not automated.
The Notion panel exposes the synthetic clip for review.

Only owned synthetic scenes were uploaded. No client data, desktop, microphone or real user tab.
Signed URLs/upload headers stay in transient tool state or a 0600 temporary file, never in git or
reports. Stable Notion file references/IDs are recorded as evidence. The first test asset is no
longer the displayed video; no extra test page/database was created.

## Remaining gate and next work

The upload tool is limited to 20 MiB single-part uploads, so this does not certify the requested
200-MB recording through an authenticated Worker→Notion multipart path. Prior local 200-MiB binary
relay/retry/resume is separate evidence using a fake upstream. A direct authenticated multipart
route is needed for the full live test; the helper cannot be repurposed beyond its scoped file ID
or size limit. Notion workspace quotas/rate limits/expiry and multipart attachment/playback remain
unverified. No API secret is requested or exposed in chat.

Browser-only duration repair for the tested video profile is complete. The next video/upload task
is the full live authenticated multipart route and 200-MB test. Capture performance acceptance remains
independently Inconclusive; neither that requirement nor optional microphone/trim/timeline, production
memory or crash/concurrency verification is waived.

## Artifacts/reproduction

[Final extension run](results/duration-lifecycle.json),[browser playback](results/duration-browser-playback.json),
[live upload](results/notion-live-upload.json),[download integrity](results/notion-video-integrity.json),
[hosted playback](results/notion-hosted-playback.json),[metadata](results/duration-metadata.json),
[combined evidence](results/duration-evidence.json). Earlier variants/failure artifacts are retained.
Owned Chrome/server/build/profile/media and signed-URL config are removed after checks.

Run an owned approved research Chrome/server as in [EXTENSION-RESULTS.md](EXTENSION-RESULTS.md):

```sh
node --test spikes/video-upload/webm-duration.test.mjs spikes/video-upload/worker.test.mjs
node spikes/video-upload/build-extension.mjs --approved-new-permissions /tmp/chirp-approved-video-extension
CHIRP_REPAIRED_EXPORT=1 CHIRP_VIDEO_EXTENSION_OUTPUT=spikes/video-upload/results/duration-lifecycle.json node spikes/video-upload/run-extension.mjs
CHIRP_VIDEO_PLAYBACK_OUTPUT=spikes/video-upload/results/duration-browser-playback.json node spikes/video-upload/run-playback.mjs
```

Live reproduction requires a newly prepared connected Notion upload, native video attachment,
fresh signed download URL in a 0600 temporary config and run-notion-playback.mjs. Expired URLs are
not replayable artifacts and are intentionally absent. The browser/Worker test does not deploy or
change the production OAuth Worker.

References: [WebM container/cue guidance](https://www.webmproject.org/docs/container/),
[Matroska duration/timestamp specification](https://www.rfc-editor.org/rfc/rfc9559.html).
