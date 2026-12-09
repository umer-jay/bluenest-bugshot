# Complete Pastael download verification — 2026-12-09

The six native Notion screenshot files now download independently and match every saved byte length
and SHA256. Exactly one correct card per Chirp ID is still verified; no resend or new card was needed.

| Mode | Annotated bytes | Protected-original bytes | Transport |
|---|---:|---:|---|
| Visible |329,432|406,309|Whole body|
| Region |314,138|314,138|Whole body|
| Full page |3,467,279|3,467,279|212 strict 16KiB ranges each, at most4 concurrent|

[Visible receipt](visible-verified.json), [region](region-verified.json), [full page](fullPage-verified.json).
These replace the earlier metadata-only limitation for the existing three cards. Earlier failures
remain historical, not deleted. Signed URLs/provider credentials remain private.

![Downloaded protected original: full extent, no drawings, privacy pixels retained.](downloaded-protected-original.png)

The initial outage was intermittent connectivity to Notion’s S3 file host. Fresh queries plus whole
reads verified smaller files; large reads encountered interrupted sockets/timeouts. The verifier
now retries each discarded range up to3 times, uses16KiB parts with bounded4-way concurrency and a
120-second per-file deadline,20 seconds per request. API/access lookups also have30-second bounds.
Every Content-Range, exact part length, complete byte space, total length and final SHA256 still
must match. No provider bearer is sent to file hosts, no partial file is accepted and no URL rewrite,
proxy or paid service is introduced. Whole-body failure falls back to fresh complete ranges.

Five verifier tests pass, including an interrupted part followed by retry/reassembly; incorrect
ranges and truncated responses still fail. Types pass.236 current checks valid across existing
combined runs; no capture/visual acceptance is implied. The full-page duplicate-header fix is a
separate in-flight step; literal Figma comparison remains open. No permissions, deployment, product
upload behavior, production, billing, version/key or provider content changed.
