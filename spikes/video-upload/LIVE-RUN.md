# Live multipart research run

This uses a disposable **local** Worker, the approved research extension and synthetic data only.
It does not deploy the production OAuth Worker or add extension permissions. The original
loopback-only Worker and its evidence remain unchanged. Results/limitations live in LIVE-RESULTS.md.

1. Reuse the existing Chirp OAuth connection or a securely supplied integration token. Store a JSON
   object with `token` and the already-authorized destination `pageId` in an absolute file outside
   the checkout with mode0600. Never put tokens, install IDs or private client/state in chat/git.
   The integration must have access to that page; connected Notion MCP and Chirp OAuth can have
   different page access. Check `/users/me` workspace upload limits before creating large uploads.
2. Run `node spikes/video-upload/prepare-live.mjs /private/path/auth.json`. It creates a mode0700
   temporary directory containing the local Wrangler configuration, mode0600 `.dev.vars` and
   mode0600 `client.json`. The printed paths contain no credentials. Preserve the same directory
   and local signing key through a Worker restart; capabilities expire after50 minutes.
3. Start Wrangler4.171.1 with `dev --local --ip 127.0.0.1 --port 18749 --config <printed-config>`.
   Install its optional platform workerd binary if missing; the verified runtime was
   workerd1.20261203.1. Use a temporary dependency directory and `--persist-to` outside the checkout.
   Never run deploy. Local URL/auth checks also refuse remote hosts and every browser Origin.
4. Build the research extension with the previously authorized command:
   `node spikes/video-upload/build-extension.mjs --approved-new-permissions /tmp/chirp-approved-video-extension`.
   Start `server.mjs` on18746 and an owned disposable Chrome profile with CDP18744 and
   `--enable-unsafe-extension-debugging`. Run `node spikes/video-upload/run-large-recording.mjs`.
   Its clicked synthetic noise scene opts into50,331,648-bits/s target encoding,100-ms timeslices and an
   8-MiB spool threshold; the default recorder keeps its2-MiB threshold. It stops after at least
   200,000,000 recorded bytes, repairs metadata in IndexedDB, and exports raw/fixed WebM outside git.
   This high-entropy load is intentionally artificial. Recording dimensions are actual capture
   dimensions, not the emulated page viewport. No desktop, microphone or client tab is recorded.
5. Start the disk-based diagnostic uploader:

   ```sh
   node spikes/video-upload/run-live.mjs /tmp/chirp-video-upload-data/fixed.webm \
     /private/generated/client.json /tmp/chirp-live-job.json \
     spikes/video-upload/results/live-upload-paused.json 3
   ```

   The optional final argument pauses after that acknowledged part. The recording must exceed20 MiB
   and be at most200 MiB. The EBML header check is not a full media validator; verify actual playback.
   Input hashing and reads use64-KiB ranges; the file is not loaded into one Buffer/FormData.
6. For the explicit adverse check, rerun without the pause argument and set
   `CHIRP_INJECT_BEFORE_FORWARD_PART=5`. The authenticated local relay drains/discards that part
   without buffering it, returns503 and **does not forward it to Notion**. The runner exits with
   four acknowledgments preserved. This tests a known pre-forward failure, not ambiguous acceptance
   at Notion. Stop/restart the owned local Wrangler process with the same config, then rerun without
   that environment variable. The next process resumes at part5 and completes all20 parts.
7. The runner verifies uploaded size/status before attaching a native video to the configured page.
   A completed rerun reuses its saved block ID. Uncertain create/attach attempts are persisted before
   sending and refused on replay; inspect Notion before recovery. Part replay after an uncertain
   transport outcome, arbitrary concurrency and crash-safe distributed deduplication are not proven.
8. Fetch the saved page independently and confirm exactly one intended native video block. Resolve
   its stable file reference to a fresh signed URL. Put only `{"url":"..."}` in a mode0600
   `/tmp/chirp-notion-playback.json`; never commit the URL. Download/hash the entire hosted asset
   incrementally and compare it to the source. Run hosted playback with:

   ```sh
   CHIRP_LARGE_NOTION_PLAYBACK=1 \
   CHIRP_NOTION_PLAYBACK_OUTPUT=spikes/video-upload/results/live-notion-playback.json \
     node spikes/video-upload/run-notion-playback.mjs
   ```

   It checks metadata, starts muted playback, seeks1/18/35 seconds and verifies decoded playback. It drives the hosted asset
   in the owned controller page; it does not automate Notion editor controls. Large remote metadata
   may take longer than the initial10-second small-clip deadline; the current bounded metadata/seek waits are120s. Paused-first seek attempts timed out; successful results do not establish a single cause or a start-latency guarantee.
9. Stop owned Chrome/server/Worker processes. Delete private token/client/state/config files,
   profile, generated extension, media, runtime/dependency directories and generated local cache.
   Keep only source, sanitized aggregate JSON, source/build hashes and the native Notion evidence.

Verification without external writes: `node --test spikes/video-upload/live.test.mjs
spikes/video-upload/webm-duration.test.mjs spikes/video-upload/worker.test.mjs` (one command), plus
`node spikes/video-upload/run-live-fixture.mjs` with18749 unused. The latter uses a21-MiB deterministic
EBML-header fixture and an in-process fake; it is **not a recording or a live Notion proof**.

API contract: [Notion large-file guide](https://developers.notion.com/guides/data-apis/sending-larger-files),
[create](https://developers.notion.com/reference/create-file),
[send](https://developers.notion.com/reference/upload-file),
[complete](https://developers.notion.com/reference/complete-a-file-upload).
The relay pins2026-03-11, matching the existing project API version. It uses10-MiB parts, fixed
Notion endpoints and `redirect:manual` (non-success/redirects are rejected without following them).
