# Company staging live attempt — 2026-12-09

**Deployment verified; native sign-in blocked by browser transport. P0-D remains incomplete.**

- Preparation commit50c5487; approved host/config/native policy activation commitc09c9bb.
- Deployment checkpoint1e2dc81. Company Worker `chirp-v2-staging`, version
  `726bb56e-4696-4566-9505-37537c3ced8e`, at https://chirp-v2-staging.axel-ece.workers.dev.
- D1 uses the company-only resource and3 verified migrations. Two secrets installed through private
  subprocess stdin. Public config enables only the approved proof gate/route; preview/logging off.
  No R2 binding, paid upgrade, production change or push.

## Observed results

HTTP/1.1 curl GET /health and POST /v1/auth/start with the exact extension origin return200.
The start response has the expected authorizationUrl field. This establishes reachability and auth
state issuance only; no fake state/credential is installed into the real extension.
The health payload’s sendingAvailable:false is legacy static foundation metadata, not evidence of
proof-flag state; this discrepancy should be corrected before relying on health for availability.

The real isolated extension loads its approved manifest and opens proof.html through a native
Chrome action on the owned loopback fixture. Connect invokes the actual background auth code,
with no session seeding, provider mock or HTTP-response substitution. Chromium fails its
/v1/auth/start request with net::ERR_CONNECTION_RESET before a Notion authorization URL is opened.
The preview browser separately reported ERR_QUIC_PROTOCOL_ERROR on a health navigation. Python’s
HTTP client received Cloudflare1010; curl over HTTP/1.1 succeeds. These differences are retained,
not treated as interchangeable test passes.

Repeated owned headless attempts, disabling QUIC and HTTP/2, and a headed Chromium attempt still
fail. No proxy environment variables were present. The observed browser console also reports a404
resource. No Notion consent completed, no session/draft/capture/card exists from this live attempt,
and no free-plan CPU measurement or proof is claimed. Root cause of the transport reset remains
unresolved; it has not been attributed to the extension, Cloudflare or the local network without
further evidence. Do not silently upgrade a plan or change production to bypass it.

![Actual native developer proof screen after sign-in transport failure; not the final Figma UI and not a saved-report receipt.](../case-study/assets/2026-12-09-native-signin-transport-error.png)

The generic UI says a screenshot is kept, but this attempt failed before capture and has no draft.
The image proves only the visible failure state. Network diagnostics establish the transport error.
All owned native profiles/browsers/fixture servers were cleaned up. No tokens/codes are in this record.

## Resume

1. Diagnose the direct Chromium transport reset against this staging origin using the real browser
   request/connection details and the company dashboard. Keep authentication and origin checks intact.
2. Once native sign-in-start works, complete real Notion OAuth with only the dedicated staging parent.
3. Capture/send the owned fixture, independently verify the card/image/hash/properties/person/ID,
   retry behavior and service-worker console. Check free-plan CPU from actual runtime evidence.
4. Start the Phase1 Figma editor/composer after the P0-D gate is satisfied.

Reproducer: `scripts/live-proof.mjs` (interactive JSON lines, disposable profile, real staging).
Run from repo root in a private PTY with input echo disabled: `stty -echo`, then
`node scripts/live-proof.mjs`; optional `CHIRP_HEADED=1`. Commands: connect, auth-url, status,
screenshot, capture, send and stop. Do not paste credential-bearing callback URLs into chat or
terminal logs; the callback command is reserved for a controlled OAuth browser handoff. Nothing
routes through a simulated provider. The diagnostic’s screenshots/status are saved in ignored
`secrets/chirp-staging/live-proof`; only the inspected non-sensitive UI image is copied into docs.
Last full82-check run after approved host activation passed; no runtime product change since it.
