# Review-ready extension follow-up

Status 2026-12-08: user explicitly approved the two research-only grants. The disposable build/test
is now complete; see [EXTENSION-RESULTS.md](EXTENSION-RESULTS.md). The proposal below is retained as
the approval record, not a new request. Production permissions remain unchanged.


The local Web API recorder is a separate controller document, not the target tab, so the source
can navigate without destroying its recorder. The extension implementation should make that owner
an offscreen document. Worker state belongs in chrome.storage.session, not globals.

Proposed isolated research manifest addition, **not applied or loaded**:

```json
{"permissions": ["activeTab", "storage", "tabCapture", "offscreen"]}
```

Existing team manifest/key/version remains untouched. Generate a distinct research extension name
and ID, no host permissions, local synthetic pages only. Both new grants require explicit approval
under AGENTS.md lines 38–41 before generating/loading a manifest with them.

Worker action: persist consent/session -> create offscreen document (USER_MEDIA reason) ->
getMediaStreamId for the clicked synthetic tab -> pass ID to offscreen getUserMedia. Offscreen owns
MediaRecorder, chunk IndexedDB spool, timer/stop state and upload acknowledgements. Bound chunk
backlog and serialize uploads. Stop closes tracks/readers and leaves the draft on failure.

Fixed real-extension checks after permission approval: record only the owned synthetic tab; navigate
that tab; terminate/restart service worker while offscreen recording continues; stop/retry; verify
recorded scene changes, duration/seeking after bounded remux, stream/reader cleanup and worker
console. No microphone requested for the first test. Existing capture source is not integrated.

The Web API test and local Notion-protocol fake do not close these extension tests or live Notion
attachment/playback checks. No Worker deployment is part of this proposal. A production streaming
remux/EBML duration patch and authenticated resumable upload ledger remain design work; local
ffmpeg remux is evidence only and is not a browser/Worker implementation.
