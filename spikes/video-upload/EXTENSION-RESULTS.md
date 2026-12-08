# Approved tabCapture/offscreen recording — 2026-12-08

**Real extension recording/lifecycle check passed: 14/14 assertions.** User explicitly approved
research-only tabCapture/offscreen grants before the manifest was built or loaded. Only an owned
disposable Chrome profile and synthetic source tabs were used. Production extension/key/version,
Worker and frozen SPEC remain unchanged. No host permissions, microphone or real user tabs.

This resolves the permission/test boundary from [the local spike](README.md). It does not close
live Notion upload, duration repair in browser/Worker, or overall video/upload acceptance.

## What was verified

The generated extension has activeTab, storage, tabCapture, offscreen and a distinct extension ID,
without copying the production key. The release version is reused, not bumped. The worker creates
a real offscreen USER_MEDIA document, obtains a stream ID from chrome.tabCapture.getMediaStreamId
following the extension action and passes it to offscreen getUserMedia. Recorder/chunk state belongs
to the offscreen DOM; worker flow state is in chrome.storage.session. A worker boot UUID is only a
diagnostic marker.

[Lifecycle evidence](results/extension-lifecycle.json) checks:

- Distinct identity and exactly the approved permission set; no offscreen owner before the action.
- Real video-only tabCapture recording with live track in the offscreen owner.
- Forced service-worker stop observed through a control-page ServiceWorker protocol session, with
  no service-worker inspector attached during termination. After 1.5 seconds it is still stopped,
  while offscreen chunks increase from 2 to 5. The offscreen inspector is attached for observation.
- Source-tab navigation from scene1 to scene2, followed by continuing chunks/live track. Chunk
  count reaches 12 before stop. This is not a simulated pagehide or Web getDisplayMedia recording.
- A new action wakes a replacement worker, which reads session state and stops the existing
  recorder. Boot IDs differ. Video tracks end and queued bytes drain to zero.
- Stopped draft summary is persisted in IndexedDB. The first recording exports 13 chunks,
  350,375 bytes, using a maximum 48,619-byte chunk. No whole-large-video buffer is used for export.
- Stop followed by another recording/stop works with the same offscreen owner; second recording
  contains 87,885 bytes, no error. The idle owner is intentionally reused, not closed on stop.
- Service-worker error reports, final console errors and observed exceptions are empty.
- Uninstall removes the offscreen owner; all owned source/control tabs and browser are closed.

The first driver attempt put ServiceWorker.enable on the browser target, where it is unavailable.
[That setup error](results/extension-before-observer-session.json) is retained; the observer was
moved to a control-page session before recording/termination checks. This is a protocol-driver
correction, not a permissions or extension-behavior failure.

## Playback and duration

The first recording lasts 6.674 seconds by recorder wall time. Raw WebM again lacks finite duration.
After local disk ffmpeg remux, the browser reports 6.654 seconds and seeks to actual 1/5-second
positions. Sampled scene pixels differ as expected, proving content from before/after navigation.
[Playback evidence](results/extension-playback.json) retains duration, dimensions and sampled pixels.
This verifies this exported file after external remux; no browser/Worker duration solution or
Notion attachment/playback is inferred.

## Boundaries and next work

14 controlled assertions are not full browser-restart, extension reload/update, offscreen-crash,
concurrent action, microphone, trimming or timeline alignment coverage. The offscreen debugger
was attached; only the service-worker debugger was kept detached during forced worker death.
Idle offscreen-document closure, automatic-error recovery and spool-overflow behavior are not
established by this normal recording sequence. Prior local 200-MiB transfer/retry/resume evidence
remains a separate result using a loopback Notion-protocol fake.

Next: a bounded browser/Worker WebM duration solution and real Notion upload/attachment/playback
verification before closing the video/upload spike. Capture acceptance remains independently
Inconclusive. No broader permission or production deployment is authorized by this approval.

[Metadata](results/extension-metadata.json) records exact source/build/media hashes, approval scope
and limits; [evidence bundle](results/extension-evidence.json) preserves both attempts and playback.
Only source and aggregate evidence enter git. Disposable build/profile and temporary media are
removed after tests; original team Chrome is untouched. This follow-up continues the authorized
commit sequence on docs/notion-project-context; no push or main change.

## Reproduce after the existing research permission approval

Start server.mjs and an owned Chrome profile on 18744 with --enable-unsafe-extension-debugging.
No Web getDisplayMedia auto-selection flag is needed for this path.

```sh
node spikes/video-upload/build-extension.mjs --approved-new-permissions /tmp/chirp-approved-video-extension
node spikes/video-upload/run-extension.mjs
ffmpeg -y -i /tmp/chirp-video-upload-data/raw.webm -map 0 -c copy /tmp/chirp-video-upload-data/fixed.webm
CHIRP_VIDEO_PLAYBACK_OUTPUT=spikes/video-upload/results/extension-playback.json node spikes/video-upload/run-playback.mjs
```

The runner checks permissions/identity and uninstalls its own extension. The operator closes the
owned Chrome/server and removes its temporary artifacts. Never reuse a team debugger/profile.
[Chrome recording architecture](https://developer.chrome.com/docs/extensions/how-to/web-platform/screen-capture),
[offscreen API/lifetime limits](https://developer.chrome.com/docs/extensions/reference/api/offscreen).
