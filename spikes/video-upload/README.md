# Video and multipart-upload local spike

Latest checkpoint: [real large recording/live multipart proof](LIVE-RESULTS.md) and
[reproduction](LIVE-RUN.md).200.645-MB real extension clip reaches Notion through the local Worker,
resumes after a known pre-forward503/process restart, matches the downloaded hash and plays/seeks
from hosted storage. Core research feasibility verified; product acceptance remains separate.


**Previous checkpoint:** [DURATION-RESULTS.md](DURATION-RESULTS.md) verifies browser duration/cue repair without
ffmpeg and a small real Notion upload/native attachment/hosted playback. Final extension 16/16 and
8 focused tests pass. At that checkpoint, real200-MB multipart verification remained open; the latest result above now verifies it.
The local-only and earlier permission statements below preserve prior phases.


**Earlier extension follow-up:** [EXTENSION-RESULTS.md](EXTENSION-RESULTS.md) verifies the explicitly approved
research tabCapture/offscreen path with 14/14 lifecycle checks and local remux/playback. The report
below preserves the earlier Web API/local-upload phase and its then-pending permission boundary.
Overall video/upload gate remains open.


Recorded 2026-12-08. **Local feasibility passed; overall video/upload gate remains open.**
Capture/measurement work was committed as 6106856. This prototype is separate from production.
[Plan](PLAN.md),[extension follow-up](EXTENSION-PLAN.md),[evidence](results/evidence.json).

## Verified locally

- A separate browser controller records only the owned synthetic tab with getDisplayMedia and
  MediaRecorder. It survives source-tab navigation. Final test: 7.018 seconds, 319,625 bytes, 14 chunks;
  peak queued recording bytes 54,018. No desktop, real user tab, microphone or client data captured.
- Raw WebM lacks finite duration. Local ffmpeg remux produces a 7.029-second seekable file. Browser
  seeking reaches actual times 1 and 5 seconds; decoded pixels confirm both synthetic scenes.
  Initial failed seek is retained: the fixture server also needed HTTP Range support. This is not
  a production/browser/Worker implementation of duration repair.
- A deterministic **200-MiB binary fixture** is generated in IndexedDB one 1-MiB chunk at a time,
  then sent in 20 sequential 10-MiB parts through an actual local Wrangler/workerd Worker to a
  loopback Notion-protocol fake. Full-file SHA256 matches independent incremental generation:
  `0e06389ca1eac060a6477bc779291974a5f1556d9ca30f0c5338f51d7c41ad71`.
- The fake forces one 503 on part 2. Client retry succeeds; 21 send attempts produce 20 acknowledged
  parts. After part 3 the local Worker process stops/restarts, the controller reloads, and the
  IndexedDB manifest resumes at part 4. Missing-parts completion returns 409; oversized declaration
  returns 400. No live Notion API was called.
- Observed application bounds: client upload part 10 MiB, generator 1 MiB, Worker input chunk 4 KiB,
  fake multipart parser 4,146 bytes. The relay streams multipart framing/body/footer without
  request.formData/arrayBuffer. These observations are not whole-browser or isolate-RSS proof.
  Small recording export assembles a small Blob; the 200-MiB path never assembles the entire file.
- Three focused relay tests pass. Recording overflow now stops and retains an error/draft rather
  than silently pausing time; normal recording was retested, overflow itself was not exercised.

## What this does not prove

No tabCapture/offscreen permissions have been added and no research extension manifest was built or
loaded. [Prepared extension source](extension/worker.js) and offscreen owner are syntax-checked only.
Real offscreen recording, worker termination while recording, microphone, trim and timeline alignment
remain untested. The local Web API controller is not the extension path required by S-4.1.

The fake checks multipart framing, parts/size, completeness, retry and hashes. It does not verify
Notion authentication, paid-workspace quotas, expiry, rate limits, ambiguous-ack idempotency,
attachment or Notion playback. The fixture is binary, not a 200-MB video. Browser/Worker streaming
remux, production authenticated session/ack storage and rate-limited retry policy remain design work.
No staging/production Worker deployment occurred. Neither S-4.3 nor the overall spike is closed.

The permission boundary is explicit: [AGENTS.md](../../AGENTS.md) lines 38–41 requires approval to
add permissions. The next concrete action is to generate/load a **disposable synthetic-only**
extension adding tabCapture and offscreen, as detailed in EXTENSION-PLAN.md. Existing production
manifest/key/version and Worker remain unchanged. Permission approval has not been assumed from
this local test or the original frozen v2 permission inventory.

## Reproduce the local tests

Use an owned disposable Chrome profile on port 18744, with
`--auto-select-tab-capture-source-by-title='Chirp synthetic recording target'`. Never use a team
browser's debugger port. The two local servers bind loopback only:

```sh
node spikes/video-upload/server.mjs
node spikes/video-upload/mock-notion.mjs
```

In another terminal run pinned Wrangler 4.171.1 locally with compatibility date 2026-12-03:

```sh
WRANGLER_SEND_METRICS=false npx --yes wrangler@4.171.1 dev --local --ip 127.0.0.1 --port 18747 --persist-to /tmp/chirp-video-wrangler --config spikes/video-upload/worker/wrangler.jsonc
```

On this Mac, npx lacked its optional workerd binary. Installed wrangler 4.171.1 and
@cloudflare/workerd-darwin-arm64@1.20261203.1 in a disposable dependency directory and used its
Wrangler binary; no repository dependency/global config change. Do not deploy this local-only relay.

```sh
node --test spikes/video-upload/worker.test.mjs
node spikes/video-upload/run-recording.mjs
ffmpeg -y -i /tmp/chirp-video-upload-data/raw.webm -map 0 -c copy /tmp/chirp-video-upload-data/fixed.webm
node spikes/video-upload/run-playback.mjs
node spikes/video-upload/run-upload.mjs start
# Stop/restart only the owned local Wrangler process before resuming.
node spikes/video-upload/run-upload.mjs resume
```

Source/data/media hashes and variants are in [metadata](results/metadata.json). The upload-tested
client archive preserves the exact pre-overflow-guard variant; upload logic did not change after its
measurement. Final recording tests use the current guard. Temporary media/200-MiB parts, owned
Chrome profile, runtime dependencies and servers were cleaned up. Only code and aggregate evidence
are committed; no synthetic video/binary fixtures or credential material enter git.

References: [Notion multipart guide](https://developers.notion.com/guides/data-apis/sending-larger-files),
[Chrome recording/offscreen architecture](https://developer.chrome.com/docs/extensions/how-to/web-platform/screen-capture),
[Workers streaming](https://developers.cloudflare.com/workers/runtime-apis/streams/).
