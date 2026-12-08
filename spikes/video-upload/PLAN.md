# Video/upload local spike — 2026-12-08

Capture checkpoint committed as 6106856. No production extension/Worker change or deployment.

Fixed local checks:
1. Record an owned synthetic browser tab via getDisplayMedia/MediaRecorder from a separate
   controller page; spool chunks to IndexedDB, navigate the source tab during recording, stop and
   verify recorded bytes/playback. Remux WebM on disk to verify duration/seeking, retaining raw result.
   This is not the tabCapture/offscreen extension path and does not certify S-4.1.
2. Generate a 200-MiB synthetic file incrementally in IndexedDB. Upload sequential 10-MiB parts through
   an actual local Wrangler Worker to a loopback Notion-protocol fake. No whole-file arrayBuffer,
   FormData parser or in-memory video accumulation. Track application buffer/chunk sizes and digests.
3. Retry one forced upstream503; retain acknowledgements in IndexedDB. Check missing-parts completion
   rejection, invalid sizes and client resume behavior; compare full SHA256 through incremental file
   hashing at the fake. No live Notion upload or external synthetic-video publication.
4. Prepare the extension architecture/required permission diff for review. AGENTS forbids adding
   permissions without explicit approval: do not build/load a manifest with new grants yet. No
   staging/production deploy. Record limitations, local results and exact next approvals.

Only synthetic local pages/files are captured or uploaded. Do not capture the user's real tabs,
desktop, microphone or client data. Keep temporary videos/200-MiB data outside git; commit code and
aggregate evidence. Use existing research CDP helpers only against the owned disposable profile.
