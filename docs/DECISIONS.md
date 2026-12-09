# Decisions

Each record gives the decision, its date, why it was made, and what was rejected. Don't edit a past
decision; add a new one that replaces it, and mark the old one `Superseded by Dn`.

## D31: On-demand host plus bound extension iframe for in-page reporting (2026-12-09)

- Umer approved scripting and notifications for the v2 staging build. Use activeTab after toolbar/
  keyboard action; no persistent content script or broad HTTP host grant. Report/file storage stays
  in the extension origin, not the client origin. Expose only the frame and static bundles/assets.
- Isolated-world closed host root carries the extension frame. Bind to source tab/top document/
  origin and one frame document plus opaque session URL; no window.postMessage command gateway.
  Old standalone editor authorization stays separate. Full navigation rejects the session; same-doc
  same-origin edits keep the old report pinned. Capture requires exact URL before/after pixels.
- Duplicate opens focus an existing editor, preserving pending output work. Close waits for its
  revision queue and removes the host without sending. Reload/navigation preserve saved drafts.
- New unmapped captures require explicit destination confirmation before any send. Offer a shared
  domain mapping, refusing conflicting teammate changes. Do not implicitly use the staging fallback
  for an unmapped website. This first slice is visible screenshot/composer; region/full-page and
  collector integration remain open. Research collector acceptance remains Inconclusive.
  [Scope/approval/checks](design/in-page-scope-2026-12-09/README.md).

## D30: Discover existing database assignees; verify known guests directly (2026-12-09)

- Notion List users excludes guests; Retrieve user includes known guests of the connected workspace.
  Use selected-source Assignee values for explicit discovery, then the existing person dropdown.
  Do not ask for user IDs, invite people or imply a complete guest directory. A new guest must first
  appear in this database's Assignee field in Notion. No email/body collection or shared guest cache.
- Preserve known saved assignees through direct user lookup and validate the exact person before
  new direct uploads. Removed/bot choices stay replaceable; transient failures preserve draft/retry.
  Existing frozen relay reports keep their original path. No broader permission is required.
- Audit found no guest fixture in the4owned staging sources. Umer explicitly chose automated guest
  testing for now; real guest/second-teammate acceptance is not claimed.
  [Implementation and limits](staging/guest-assignees-2026-12-09/README.md).

## D29: Database setup uses additive repair and durable creation intent (2026-12-09)

- Implement approved S-1.1–3 with full inline Bugs creation, schema inspection and one-action
  missing-column additions. No conversion/removal/renaming or option-list replacement. Compare
  the preview fingerprint against a fresh read and re-check after patch; external edit races remain.
- Current Notion documentation permits Status option updates. This supersedes D17’s old API
  limitation as a technical fact, while retaining its approved manual Status-option correction flow.
  This avoids deleting existing options via a complete replacement list.
- Persist creation intent before POST. Unknown creation is never blindly repeated; known database
  IDs resume verification. After success select the verified source/project. Defaults remain scoped
  to the connected person/workspace and affect only new captures; shared mappings are separate.
- [Design and validation](design/settings-setup-2026-12-09/README.md). No broader feature/permission
  change or renewed product sign-off implied.

## D28: Direct v2 Notion delivery, with Free OAuth and coordination backend (2026-12-09)

- Umer requires staying on Workers Free, proposed bypassing the relay and approved the successful
  proof and saved-editor migration. This is a transport/credential-boundary amendment; feature
  scope, per-person attribution, privacy and duplicate safety remain required.
- New captures negotiate direct delivery; Chrome background calls only api.notion.com using
  request-memory access tokens. Refresh/application secrets stay Worker-side. One narrow Notion
  host grant is authorized for v2; no release key/version change. Old/frozen drafts retain relay.
- D1 retains global immutable reservations and atomic create claims. Backend supplies fresh queued
  identity permits, fingerprint-bound refresh and rate backoff; no media bytes. Shared schema/card
  builders preserve output fields and both screenshot roles. Local v3 adds upload progress only.
- Logout blocks future broker permits; an in-flight call may finish and copied provider tokens
  require Notion-side revocation if compromised. The access token is a full bearer, not a scoped
  file capability. No permanent provider token store or content-script credential bridge.
- Supersedes Worker-only API/ephemeral access placement in D11/D25/D27 for new direct v2 captures;
  per-user OAuth, server refresh secret and legacy relay behavior remain. SPEC1.1 records Umer’s
  implementation approval; no claim of renewed Axel sign-off or broad beta/Free acceptance.
- [Design, rollout and verification](staging/direct-editor-2026-12-09/README.md).

## D27: Relay Phase0 screenshots directly to Notion; remove R2 dependency (2026-12-09)

_Transport superseded by D28 for new direct v2 captures; retained for legacy saved reports._

- Umer questioned the extra backend storage and authorized checking/simplifying the path.
  Notion remains the final report/media store; Chrome retains unsent drafts. The Worker remains
  for OAuth and coordinated sends, with D1 for metadata/ledger only.
- Supersedes D26’s R2 choice for the narrow5-MiB PNG proof: authenticated PUT forwards to Notion,
  persists immutable ownership/hash and uploaded-file ID/expiry, then card send attaches that ID.
  No R2 binding/bucket/lifecycle is required. SPEC unchanged; video/product uploader still separate.
- Tradeoff: interrupted/concurrent forwards may leave unattached Notion files until provider expiry.
  Expired references re-upload from Chrome; conservative uncertain-create handling remains, not full
  S-8 recovery. There is no autonomous upload job after Chrome closes.
- Verified82 tests/types/builds with actual no-R2 workerd/D1 and native capture/retry; upstream/live
  staging still synthetic. Free-plan CPU/live consent/card verification remain open. No deployment,
  cloud migration, permission or billing change. [Detailed result](DIRECT-UPLOAD.md).

## D26: Phase0 screenshot proof uses private temporary media and conservative create recovery (2026-12-08)

- **Implementation:** private staging R2 holds bounded PNG bytes; D1 binds owner, Chirp ID, hash and
  expiry. Notion file uploads occur after the duplicate query, and screenshot blobs stay out of D1.
  Success deletes the temporary object; a one-day bucket lifecycle is required before live activation.
- **Retry safety:** a transactional ledger/lease allows one page-create attempt. Known pre-create
  failures retry safely. Unknown outcomes query by ID; an absent result stays pending rather than
  triggering another blind create. Full automatic S-8 recovery remains an open acceptance gate.
- **Scope/evidence:** [local proof preparation](SCREENSHOT-PROOF.md),73 tests; provider/privileged
  extension APIs mocked. The owned-fixture restriction and feature flag keep this out of normal
  use. R2 is a proposed staging binding only; no resources, grants or deployments authorized here.
  This changes no frozen requirement or phase budget.

## D25: v2 OAuth/session state uses transactional storage (2026-12-08)

- **Implementation decision:** use D1 primary queries/conditional writes and transactional batches for
  one-use login state, verifier-bound handoffs, session revocation/generations and refresh leases.
  P0-B's KV-only session lookup is superseded in the new local Worker. v1's deployed KV stays unchanged.
- **Why:** eventually consistent KV cannot atomically consume a login or reliably revoke across
  locations. OAuth provider tokens stay Worker-side, encrypted with connection/generation-bound
  AES-GCM; the browser receives only an opaque bearer. This preserves D11/D20 and the frozen SPEC.
- **Evidence/limits:** [local results](AUTH-RESULTS.md),46 total tests, provider responses mocked.
  Staging D1 is a dummy binding; real resource creation/deploy and extension grants still need approval.
  Real consent, browser auth wiring, send/idempotency and operations/retention remain open.

## D24: Capture correctness repairs verified; performance/client gates remain open (2026-12-08)

- **Finding:** the repaired working copy passes all 43 browser checks on normal and isolated local
  pages, including the original 13. [FIXES.md](../spikes/capture/FIXES.md) records changes and evidence.
- **Changes:** sanitized persistence, fail-closed bounded body handling, transparent caller results,
  Request/abort support, XHR DONE/reopen lifecycle, dynamic account/checkout checks and teardown.
  Timings aggregate instrumented CPU across async stages; bookkeeping/report/storage remain separate.
- **Gate:** isolated fetch p95 is 200 µs, not under 200 µs. Client responsiveness and intended
  extension injection/navigation were not validated. Do not infer production readiness.
- **Supersedes D23 only for the repaired copy's correctness status.** Its original no-go findings,
  source and public-store observations remain archived evidence. No spec, production extension,
  Worker deployment or Chrome permission changed. Next work is the remaining FIXES.md gate list.

## D23: Capture prototype is not ready; retain only the research findings (2026-12-08)

**Follow-up:** D24 supersedes correctness status for the repaired working copy; this original baseline remains historical evidence.

- **Finding:** the unchanged throwaway capture prototype passes 4/13 targeted browser fixture
  assertions and fails 9, spanning privacy, request semantics and lifecycle edge cases. The
  detailed [results](../spikes/capture/RESULTS.md) and aggregate JSON files are the evidence.
- **Consequence:** do not promote this prototype to v2 or treat the capture gate as passed. Make
  redaction fail closed, keep wrappers transparent to site code, and measure complete per-request
  cost before a client run. The ordered remediation slice is in RESULTS.md.
- **Useful evidence:** pre-open Resource Timing status metadata was available for 64/82 fetch/XHR
  entries on Allbirds and 17/17 on Dawn. Coverage is partial and carries no bodies.
- **Scope of the smoke run:** public reference themes, manual MAIN-world injection/reinjection,
  product/variant/add-to-cart UI, quantity changes via API and verified cart cleanup. No console
  errors were recorded, but there was no paired uncaptured responsiveness baseline or BlueNest
  client-theme run. Injection/navigation lifecycle is still unverified.
- **Measurement limit:** reported p95 values are multiple partial samples, omitting work. They do
  not establish the under-200-µs gate. No new Chrome permissions or production code were introduced.
- **No contract change:** SPEC remains frozen; its S-5/S-10/S-11 checks still apply. Video/upload
  remains a separate spike. The original untracked checkout is unchanged.

## D22: One workflow and one short build checklist (2026-12-08)

- **Decision (Umer):** simplify the current spec reading path and workflow. WORKFLOW.md is the single
  active process: spike → build a small slice → test → review → demo. BUILD.md is the ordered checklist.
- **Authority:** SPEC.md v1.0 remains unchanged and frozen. It owns acceptance checks and build order;
  AGENTS.md owns coordination/approvals; HANDOFF.md owns current status. Original asks, proposals and
  DEVLOG entries remain historical evidence, not competing instructions.
- **Settled:** D11 owns per-user OAuth, D20 owns the explicit Reported by People field, and D21 owns
  the new WXT + TypeScript codebase. No Created by test or fresh spec sign-off is needed to begin.
- **Tooling:** Phase 0 establishes tests, CI and staging. D7's extra implementation suggestions
  (monitoring and release automation choices) are candidates, not additional gates before the first
  working slice. This decision does not claim any infrastructure is already built.
- **Supersedes:** D6's pending process and D8's proposal as current planning instructions; use SPEC §6
  and BUILD for delivery order. D7's core stack was settled by D21; its remaining suggestions stay
  historical until a concrete implementation decision requires them.
- **No scope change:** phases, budgets, acceptance checks and exclusions in the signed-off SPEC stay
  intact. A scope cut still needs Axel's approval and a SPEC change-log entry.

## D1: Vanilla JS, no build step (2026-10-30), for v1

- **Why:** fastest path to a working internal MVP, and easy to debug unpacked.
- **Rejected:** a bundler or framework at that stage.
- **Status:** applies to v1 only. Superseded for v2 by D7 and D21.

## D2: Pixelation, not Gaussian blur, for redaction (2026-11-01)

- **Why:** pixelation at a large block size destroys the detail. A Gaussian blur can sometimes be
  partly reversed.

## D3: Per-user Notion OAuth through a Cloudflare Worker (2026-11-01)

**Status update:** the open-decision note below is superseded by D11; token ownership is settled.

- **Why:**
  - No shared secret gets passed around.
  - Each person authorizes with their own Notion login.
  - The client secret stays on the Worker.
- **Trade-off accepted:** tokens expire, and refresh tokens rotate (at most 180 days, or 30 days
  without use), so some people will have to reconnect.
- **Status:** may change with open decision 3 (the Worker owns the token, per the Chirp spec).

## D4: Create the QA database inline inside a page (2026-11-04)

- **Why:** a top-level database has come back with an empty `data_sources` array.
- **Also decided:** Status is created as a Select column, because a new Status column only gets
  Notion's default options.

## D5: Shopify alert system out of scope (2026-11-15)

- **Why:** Umer confirmed this project is the bug tool only.

## D9: The product is named Chirp (2026-11-15)

- **Decision:** Axel suggested the name and Umer adopted it. It replaces "Bluenest Bugshot" in the
  extension's visible name, page titles, docs, and logs.
- **Kept on purpose:** the `bluenest-bugshot/` folder, the Worker name and URL
  (`bluenest-bugshot-oauth`), and the repo folder name. Renaming the Worker breaks the OAuth redirect
  and host permission. Renaming the folder breaks every teammate's unpacked install path. The
  extension ID is pinned by `manifest.json`'s `"key"`, so the display name change is safe.
- **Manual follow-ups:**
  - Rename the Notion public integration (in Notion's developer portal) so the consent screen says
    Chirp.
  - Redeploy the Worker so its `/privacy` page shows the new name.

## D21: v2 is a new codebase; the proven MVP parts are carried over (2026-11-16)

- **Decision (Umer):** build Chirp v2 in a new structure (WXT + TypeScript monorepo: `apps/extension`,
  `apps/worker`, `packages/shared`; D7). Don't extend the v1 code in place.
- **Why:** almost every core piece changes:
  - The editor moves from a new tab to an in-page popup.
  - Notion calls move from the extension to the Worker.
  - Capture grows from a screenshot to console, requests, actions, Shopify, element and video.
  - The schema becomes Axel's Bugs schema.
  - The code moves from plain JS with no tests to TypeScript with tests.
  - Reshaping v1 would rewrite most files anyway, while keeping the old structure in the way.
- **Carried over** (rewritten in TypeScript, each with tests):
  - Screenshot crop math (DPI and zoom) and full-page scroll-and-stitch.
  - The annotation engine: shapes as data, snapshot undo covering moves and crops, and crop that
    never mutates the original.
  - Pixelation blur.
  - Notion know-how: two-step file upload, live-schema property building, data-source resolution,
    retries and timeouts, and inline database creation.
  - The Worker and per-user OAuth (extended for sending, Slack and the shared site mapping).
  - **The extension identity:** the manifest `"key"`, so v2 ships as an update to the same extension
    and OAuth redirects keep working.
  - Every trap in CLAUDE.md, turned into an automated test.
- **Dropped:**
  - The new-tab editor and Settings page layouts (replaced by the Figma design).
  - The v1 QA Pipeline schema (old databases stay as an archive, D19).
  - Extension-side `notion.js` calls.
- **Transition:**
  - v1.6 stays live for the team (fixes only) while v2 is built alongside it.
  - Beta testers use v2 from week 2.
  - When v2 passes SPEC.md, it's released as an update to the same extension, and the v1 code is
    removed from the repo (git history keeps it).
- **Doesn't change the spikes,** which test things neither version does yet.

## D20: "Reported by" is a People column that Chirp fills (2026-11-15)

- **Decision (Umer):** "Reported by" is our own **People** property, filled by Chirp with the
  signed-in person's Notion user (from the OAuth token's owner ID). It is **not** Notion's built-in
  Created by.
- **Why:** this is always correct, whatever Notion records as Created by for API-created pages.
- **Trade-off accepted:** anyone can edit the column, which matters little for an internal tool.
- **No separate "Created by" test.** We'll note what Created by shows on the first real card in week
  2, for information only.
- **Changes Axel's A4.6** ("Reported by: Created by, Notion automatically"): it becomes a People
  property, set by Chirp.

## D19: v1→v2 switch, shared site mapping, beta testers (2026-11-15)

Umer: "defaults are fine".

- **v1→v2:** when v2 ships, everyone moves to the new Bugs database. Old v1 "QA Pipeline" databases
  stay as an archive, and their cards are not migrated.
- **Site → database + project mapping:** one list shared by the whole team, stored on the Worker
  (e.g. KV), editable by any teammate. Nobody configures each client site individually.
- **Beta:** Umer plus one or two QA teammates use the beta on real client work from week 2.

## D18: Start fresh: Chirp creates the Bugs database (2026-11-15)

- **Decision (Umer):** assume no existing Bugs database. Chirp creates it via Settings → Create new
  (D17), with Axel's full schema.
- **What the created database contains:**
  - Name, Project, Priority (default Medium), Deadline, Assignee.
  - Status with Triage, In review and the team's other states.
  - The six Chirp columns: Page URL, Environment, Console errors, Failed requests, Chirp ID, Reported
    by.
- **Status column type:** creating it ourselves means we control its options. Use a Select, as v1
  does, unless a test shows a Status-type column can be created with custom options. Either way,
  Triage and In review must exist from day one.
- **Spec change:** Axel's line "keep the properties the team already uses" no longer applies. There's
  nothing to keep or migrate. "Connect existing" (D17) stays as an option for other databases.
- **No access to an existing team database is needed.**

## D16: chirp-fix lives in one shared BlueNest skills repo (2026-11-15)

- **Decision (Umer):** one shared BlueNest skills repository, installed once per developer (e.g. into
  `~/.claude/skills/`). It works in every client repo without adding a copy to each. This settles
  Axel's A9.5.

## D17: Destinations: choose the database and the project; create or connect databases (2026-11-15)

- **Decision (Umer):**
  - The composer's "Change" link switches **both** the destination database and the project.
  - Settings can **create** a new correctly shaped database, or **connect** an existing one if its
    columns match.
- **Composer:**
  - "Change" opens a picker: database (from those connected), then project.
  - The project options come from the chosen database's own Project select.
  - Defaults are remembered per site (site → database + project), so "Change" is the exception.
- **Settings:**
  - **Create new:** builds Axel's full schema (extends v1.6.0's `buildQaDatabaseSchema`).
  - **Connect existing:** checks the schema. Missing columns are offered as one-click
    "Add the missing columns" (Notion's update data source API) instead of refusing.
  - **Exception:** Notion's API can't add options to a Status-type column. If "Triage" or "In
    review" is missing, Chirp names the exact option to add by hand in Notion.
- **Send-time rule unchanged:** a database with missing required columns is refused before
  uploading anything (as in v1), never partially filled.
- **Effect on Axel's Bugs database:** he only needs to share it and agree to Chirp adding its
  columns. No manual schema work.

## D15: Request and response bodies (2026-11-15)

- **Decision (Umer):** "masking makes sense". Axel's A9.4 proposal is adopted as written:
  - Keep request and response bodies **only for failed requests** (4xx, 5xx, network errors).
  - **Mask** email, phone, address, password, token and card fields before anything leaves the page.
  - **Never keep bodies** on checkout or account pages.
- **Applies everywhere** bodies appear: the Failed requests toggle, `chirp-context.json` and
  `network.har.json`. The same masking rules apply to typed values in the timeline (A5.8) and to
  `page.html` (A6.3).

## D14: Private Chrome Web Store listing for now (2026-11-15)

- **Decision (Umer):** private listing, restricted to the BlueNest Google Workspace domain. Going
  public may be considered later.
- **What it means in practice:**
  - Only people signed in to Chrome with a `@bluenestagency.com` Google account can install it.
  - Freelancers or client staff outside the domain can't install it. They can still use recording
    links, if built.
  - Updates still go through Chrome Web Store review.
- **Switching later is a dashboard setting.** Going public will also need:
  - a store listing with screenshots;
  - privacy fields that match what we collect, including Limited Use;
  - a support contact;
  - and broad permissions (all-sites, `debugger`) would get extra review scrutiny.

  Design with that in mind (minimal permissions, opt-ins), so going public isn't a rewrite.

## D13: Slack posting (2026-11-15)

- **Decision (Umer), answering Q7:**
  - The Slack channel is chosen from a dropdown, not typed.
  - Posting is **on by default** and can be switched off.
- **Design:**
  - **Chirp settings:** each project (the site→project mapping) gets a channel dropdown, listing the
    workspace's channels.
  - **Composer:** a "Post to #channel" toggle, on by default, so a single chirp can skip Slack.
  - **Sending:** the Worker posts after the Notion page is created, with the title, priority, project,
    reporter and Notion link.
- **Needs:**
  - A BlueNest Slack app with `channels:read` (for the dropdown) and `chat:write` (plus
    `chat:write.public` to post without joining public channels; private channels need the app
    invited).
  - Its bot token stored as a Wrangler secret on the Worker, never in the extension.
- **Failure rule:** a Slack error never fails the chirp. The Notion card is the record; Slack is a
  notification.

## D11: Each person connects their own Notion account (2026-11-15)

**Attribution update:** D20 supersedes the Created by test below; use an explicit People property.

- **Decision (Umer):** keep per-user Notion OAuth (Option B). This replaces the single shared BlueNest
  token in Axel's spec (A7) and settles open question 3 and Q1.
- **The Worker still does the sending:**
  - It already stores each install's own token in KV, so it writes cards *as that person*.
  - It keeps everything A7 wanted from Worker-side sending: duplicate check by Chirp ID, multi-part
    video upload, and batched appends.
- **Why:** with one shared token, Notion would likely show the integration as "Created by" on every
  card, not the reporter.
- **Attribution guarantee:** the OAuth token response includes the user's Notion ID. If the "Created
  by" test shows Notion still records the integration, Chirp fills an explicit "Reported by" People
  property instead. The test now decides which of the two fields we use; it doesn't block this
  decision.
- **Trade-off accepted:**
  - Each teammate connects once.
  - Tokens lapse after 30 days unused (180 days at most), so occasional users must reconnect.
    Settings should show this clearly.
- **Supersedes:** the "Status" note on D3.

## D12: Optional theme snippet, planned for the "always on" phase (2026-11-15)

- **Decision (Umer):** build the Shopify theme snippet as an **optional** feature, not a requirement.
- **Rules:**
  - Chirp works fully without it (recording from the click).
  - It's off by default, switched on per site in Chirp settings, and the extension auto-detects it.
  - It buffers in page memory only, sends nothing until a chirp is filed, and masks personal data at
    the source.
  - Removing the one theme line turns it off.
- **Gives:** data from before the click, and logs for recording links on BlueNest-managed sites, with
  no all-sites extension permission.
- **Timing:** the "always on" phase (D8 phase 4), after the first release.
- **Tell Axel as an FYI** before building, since it runs on client storefronts.

## D10: Axel's answers on the feasibility doc (2026-11-15)

**Status update:** D11 and D20 resolve the token/attribution question below; no Created by test remains.

Axel's reply in Slack: "I don't think we need device emulation, we just need the size screen of the
window we're reviewing … everything else seems ok!"

- **A3.9 emulated device: cut.** The fact sheet and Environment show the reviewed window's size
  (viewport and pixel ratio), which already reflects device mode when it's on.
- **Platform:** the extension, not a desktop app. Approved as recommended in the doc and the Slack
  message.
- **Recording:** from the click in the first release. The always-on buffer is a later opt-in.
- **Deep capture:** the full network log (including non-fetch/XHR requests) and event listeners are
  deferred to a later opt-in mode.
- **Video:** WebM accepted.
- **Not covered by "everything else seems ok":**
  - Token ownership (question 5 in the doc was an either/or, not a proposal). Settle it with the
    "Created by" test, then confirm with Axel.
  - Mobile: **not needed for now** (confirmed by Umer, 2026-11-15). Revisit as a separate project if
    that changes.

## D6: Proposed workflow for v2 (2026-11-15), pending team agreement

**Status:** Superseded by D22. Original proposal follows for history.

1. **Pitch:** Axel's spec.
2. **SPEC.md:** written through an interview, then reviewed in a fresh session.
3. **Spike the riskiest unknowns first.** Record each result as a decision.
4. **Week 1:** one thin version working end to end.
5. **One piece per branch, as a small PR.** A reviewer checks it against SPEC.md, and the PR includes
   evidence (tests, screenshots).
6. **Weekly demo.** When a time budget runs out, ship or rescope.

**Guardrails:**
- Turn rules in CLAUDE.md into tests or hooks, and keep CLAUDE.md under 200 lines.
- Rely on tests, not on how productive AI-assisted coding feels. METR measured experienced developers
  as 19% slower with AI tools.

## D7: Proposed stack for v2 (2026-11-15), pending

**Status:** Core stack settled by D21; proposal status clarified by D22. Not an infrastructure status report.

| Area | Choice |
|---|---|
| Extension | WXT + TypeScript, Preact rendered in a shadow root |
| Repo | pnpm monorepo: `apps/extension`, `apps/worker`, `packages/shared` |
| Tests | Vitest (with fakeBrowser) and Playwright (Chromium with a persistent context). The Worker uses `@cloudflare/vitest-plugin`. |
| Environments | `wrangler.jsonc` with staging and production |
| CI | GitHub Actions: `wxt submit` and `wrangler-action` |
| Errors | Sentry `BrowserClient` |
| Store | Separate beta and production listings |

## D8: Proposed phases for v2 (2026-11-15), pending

**Status:** Superseded by D22 as active planning instructions; SPEC §6 owns the signed-off build order.

| Phase | Scope | Time |
|---|---|---|
| 0 | Foundation | 1 week |
| 1 | Popup, composer, new schema, send through the Worker | 2 weeks |
| 2 | Capture from the click (console, network, actions, DOM, Shopify) | 2 weeks |
| 3 | Video | 2 weeks |
| 4 | Opt-in always-on buffer, and deep capture through `debugger` | Not set |
