# Research

_Research done 2026-11-15. Re-check anything time-sensitive (prices, limits, review times) before relying on it._

Record of research done for this project: the question, what we found, and the sources. Add new
research as a new dated section; don't rewrite old findings, mark them outdated instead.

---

## R21: Real large recording and authenticated multipart verified (2026-12-08)

Real200,645,289-byte VP9 tabCapture/offscreen clip survives navigation/worker stop, repairs metadata
in-browser and reaches real Notion through an actual local Worker in20 parts. Known pre-forward503
and Worker/controller restart resume from part5; one native attachment, full SHA256 download match
and hosted playback/seeks1/18/35s pass.15 focused tests and8 large extension checks pass. Core
feasibility checkpoint complete; disk export/Node driver is not the product uploader. Initial spool,
redirect and hosted wait failures retained. No production/deploy/new-grant/SPEC change. Separate
capture acceptance remains Inconclusive. [Evidence and limits](../spikes/video-upload/LIVE-RESULTS.md).

## R20: Bounded browser WebM repair and small live Notion clip (2026-12-08)

Pure JS remux writes duration/SeekHead/keyframe Cues, copies encoded clusters in 64-KiB ranges and
writes repaired chunks to offscreen IndexedDB. Stop timing precedes storage flush. Final extension
16/16 and 8 focused tests pass, including virtual 200-MiB bounded-offset/copy control. A real 353,412-
byte Notion native video block round-trips exact hash and hosted asset plays/seeks without ffmpeg.
Notion editor controls not automated; connected single-part upload limit 20 MiB leaves the full
200-MB authenticated Worker→Notion multipart requirement open. No new production/grant/SPEC change.
[Implementation, retained failures, sources and evidence](../spikes/video-upload/DURATION-RESULTS.md).

## R19: Approved real offscreen recorder lifecycle (2026-12-08)

User explicitly approved research-only tabCapture/offscreen. Distinct disposable extension and
owned synthetic tab pass 14/14 assertions: offscreen chunks continue during measured worker-stop
interval, source navigation succeeds, replacement worker reads session state and stops tracks,
draft persists, another recording works, console/errors clean, uninstall removes owner. Exported
video seeks after disk remux with verified scene change. No production permission/SPEC/deployment
change. [Evidence, source hashes, adverse driver setup and limits](../spikes/video-upload/EXTENSION-RESULTS.md).
Live Notion and browser/Worker duration repair remain unverified; overall spike stays open.

## R18: Local video and streamed multipart feasibility (2026-12-08)

Owned synthetic Web API recording survives source navigation. Raw WebM lacks duration; ffmpeg remux
plus HTTP Range serving yields actual browser seeking and both scene colors. This is not an
extension or browser/Worker remux implementation. 200-MiB deterministic binary reaches a loopback
Notion-protocol fake via an actual local Wrangler Worker, 20 sequential 10-MiB parts, matching SHA256.
Forced 503 retry and restart/controller-reload resume at part 4 pass; client 10-MiB/Worker 4-KiB chunk
bounds observed, not RSS proof. 3 relay tests pass. No new permission, deployment or live Notion
verification. [Sources/evidence/limits](../spikes/video-upload/README.md). Real tabCapture/offscreen
test awaits AGENTS-required explicit grants; complete video/upload gate remains open.

## R17: Measurement redesign execution (2026-12-08)

Implemented contract/schema and strict separate collection/reporting. 9 automated tests, 6 browser
controls, 168 balanced matrix blocks/16,800 calls and 96 reporting probes pass. Reader saturation
peaks at 16 with bounded omissions and unchanged caller data. Pilot 16 attempts, 10 completed:
Pastael 7/8 unchanged cart but variable rejections and one setup timeout; Allbirds 3/8 completed,
five occlusions. All completed Allbirds item state matches; note/attribute drift occurs without
capture too. No raw cart values exported; historical cause still unknown. No complete valid store
pairing or resolved 200-µs scope; final decision Inconclusive, integration held. Collector unchanged.
[Evidence/provenance/limits](../spikes/capture/REDESIGN-RESULTS.md). Next independent work: video/upload.

## R16: Measurement review and stronger control (2026-12-08)

Segmented performance.now sums exclude some wrapper/reporting work and are elapsed, not CPU.
W3C permits coarse/jittered clocks. Synthetic calibration changes failed-request fine p95 125/130 µs
into coarse 200 µs using the same intervals; this does not correct historical live results. A fixed
9,600-call balanced control separates synchronous return p95 from completed block-mean cost.
Failed Request observation adds mean paired 216.4 µs/call elapsed, while synchronous p95 is 60 µs.
Those metrics cannot certify total per-request p95 or S-11.2. Collector unchanged.
[Evidence, primary sources and proposed acceptance protocol](../spikes/capture/MEASUREMENT-REVIEW.md).
Recommendation: redesign measurement, hold integration, proceed independent video/upload spike;
no threshold or frozen SPEC change approved.

## R15: Request-cost profile and redundant URL-base removal (2026-12-08)

Nested diagnostic Allbirds profile points to URL processing; counters also include report work.
Rejected slower query rebuild alternatives. Absolute HTTP URLs now skip redundant location.href
base parsing; all sanitization remains. 59/59 regressions per page type, 24 lifecycle, six earliest
assertions and finite parser parity pass. Constructor-only benefit; local full-workload p95 mixed.
Current Pastael completed with unchanged cart but p95 600/400 µs fails target; final Allbirds attempt
has no completed phase after CDP timeout. Overall readiness remains no-go, no SPEC/production change.
[Plan, evidence, adverse attempts and limitations](../spikes/capture/REQUEST-COST.md).

## R14: Bounded cart reproduction and timing no-go (2026-12-08)

A new Allbirds diagnostic completed four phases, two trusted size changes each, with saved native
and current fetch reads. After one initial timeout/retry, all eight phase reads matched items,
attributes and note; canonical/raw ordering also matched. Prior drift did not reproduce; cause
remains unknown. Fixed performance run: fetch p95 300/300 µs, n=66/62, clock step100 µs. Final
baseline interaction timing drifts toward captured phases, so no causal slowdown conclusion.
Pastael timed out before phases. No collector change; target not cleared, capture readiness no-go.
[Plan, retained failures, evidence and next decision](../spikes/capture/BOUNDED-RESULTS.md).
Do not repeat unchanged tests to seek a pass. Video/upload remains separate before Phase 0.

## R13: Root-path cost and completed reference comparison (2026-12-08)

Pastael diagnostics showed URL/error handling, with no measured body/clone work. Added a narrow
plain-root-path shortcut preserving masking/normalization fallbacks. Fixed local successful string
POST p95 moved 15/15 to 10/10 µs; other classes are mixed. 57/57 regressions per page type, 24/24
lifecycle and six earliest-request assertions pass. No production or permission changes.

Both-store trusted-input comparison completed. Pastael cart retained; real-site p95 does not clear
the target. Allbirds captured interaction medians are higher and cart signature drift persists into
the final baseline. A field diagnostic timed out before its first phase; cause remains unknown.
[Method, adverse runs, provenance and next bounded task](../spikes/capture/PROFILE-FOLLOWUP.md).
Overall capture gate stays open. This supersedes R12's incomplete-reference status only.

## R12: Document-start capability and current-build performance (2026-12-08)

Native registerContentScripts worked with activeTab and no declared hosts in owned Chrome 158.
Session-scoped packaged MAIN/isolated entries captured 20/20 first-script fetch/XHR failures with
masked bodies and 10/10 console messages, versus zero interception before. Unconsented and stopped
pages stayed uncaptured. Worker-message cancellation exposed a false-revocation race; bounded
transport retries fixed it. All 24 lifecycle checks and 54 regressions per page type pass.

Fixed local classes record 20–130 µs p95, but current Pastael samples are 400/1300 µs with small n
and coarse timing. Trusted input/cart checks completed without cart changes. The Allbirds reference
sequence is incomplete. [Method, retained adverse runs and no-go finding](../spikes/capture/COVERAGE.md).
The overall capture gate remains open; no SPEC/production/permission change.

## R11: Persistent worker and BFCache feasibility (2026-12-08)

A separate Chrome profile loaded a persistent research build with only existing activeTab/storage/
scripting permissions and no host permissions. All 22 lifecycle assertions pass: forced worker
termination, navigation and real BFCache wakeup, deduplicated history, stop/reconsent, origin
revocation, cached hook cleanup and tab-close cleanup. The collector passes 54/54 regressions in
normal and isolated pages. No live profile or production extension change was needed.

[Evidence, reproduction, permission checks and limits](../spikes/capture/LIFECYCLE.md). This closes
these synthetic lifecycle feasibility questions; performance, earliest requests, actual integration,
browser restart/extension reload and video/upload remain outside the verified result.

## R10: URL bottleneck and actual-client extension feasibility (2026-12-08)

URL sanitization dominates the Allbirds profile. Building the sanitized query once, preserving
repeated keys and masking query names reduces observed normal fetch p95 to 300–400 µs; the gate
remains open. Final suites pass 48/48. Existing-extension MAIN injection and same-origin navigation
work on synthetic fixtures and the user-provided Pastael client; cross-origin access is denied.
Pastael paired controls/cart reads retained cart state; trusted mouse variant changes worked with
capture off/on. Scripted rejection signals exist in both modes and are not confirmed human bugs.

[Method, source provenance, client results and remaining gates](../spikes/capture/URL-FOLLOWUP.md).
Worker restart/BFCache, earliest requests, field responsiveness and video/upload remain unverified.

## R9: Capture cost and public-theme follow-up (2026-12-08)

Deferred successful string-body work, reduced clone timer allocations and fixed the UTF-8 history
cap. Final suites pass 46/46 in normal and isolated Chrome. Foreground isolated ABBA workloads put
candidate fetch p95 at 20–140 µs, with history export/storage measured separately. Background and
public-theme observations are worse; Allbirds records 800–900 µs. Scripted control/render probes
are descriptive, not INP, and neither public store is the actual client. Real pagehide persistence
works with manual reinjection; intended extension navigation is still unimplemented/unverified.

[Evidence, hashes, retained unfavorable runs and next checks](../spikes/capture/PERFORMANCE.md).
The capture gate remains open. R8 below preserves the earlier repair run.

## R8: Capture repairs and timing verification (2026-12-08)

The repaired research copy passes 43/43 controlled Chrome checks in normal and isolated contexts.
All original thirteen assertions now pass. Redaction, request/XHR transparency, bounded streams,
SPA-sensitive paths, persistence and teardown are covered. Timings now aggregate instrumented async
CPU; the isolated fetch p95 is 200 µs. Client/lifecycle and the under-200-µs gates remain open.

[Changes, raw aggregate evidence and measurement limits](../spikes/capture/FIXES.md). See D24.

## R7: Capture spike — measured no-go (2026-12-08)

Executed the unchanged prototype in Chrome MAIN world on a synthetic local fixture and public
Allbirds/Dawn themes. The controlled checks found masking and wrapper-transparency failures; normal
product/cart smoke paths worked and cleanup was verified. Resource Timing gave useful partial
pre-open metadata, while the existing overhead instrumentation cannot decide the performance gate.

[Full evidence, method, limitations and required next slice](../spikes/capture/RESULTS.md).
D23 records the consequence. The actual heaviest client theme and intended extension lifecycle
remain unvalidated; do not treat this public-store smoke test as satisfying SPEC S-11.2.

## R1: How strong teams build projects like this (workflow)

**Question:** We built v1 by "vibe coding." What do experienced teams do for a product this size,
especially with AI coding tools?

**Findings**

1. **Write the spec first.** Spec-driven development: write requirements and acceptance checks
   first, then plan, then build in small tasks. Tools like GitHub Spec Kit, Kiro specs and BMAD use
   this approach. Short design docs and RFDs are the non-AI version of the same idea.
2. **Set a time budget per piece, and keep the circuit breaker.** Basecamp's Shape Up gives each piece
   a fixed "appetite". When that time runs out, you ship or cut scope rather than extending by default.
3. **Build one thin version end to end early.** The Pragmatic Programmer calls this a tracer bullet:
   one thin path through every layer early, then thicken it. This exposes integration risk in week 1.
4. **Spike the unknowns.** Throwaway prototypes answer the riskiest questions, and each answer becomes
   a decision record (Nygard ADRs).
5. **Practitioners who use AI tools well work in small, reviewed, tested steps.**
   - Simon Willison: "vibe engineering" vs vibe coding.
   - Mitchell Hashimoto, Armin Ronacher, Harper Reed and Kent Beck ("augmented coding") describe the
     same pattern.
   - They plan before coding, give the agent one task per session, put tests in as guardrails, and
     have a human review every diff.
6. **The evidence says AI speed-up is not automatic.**
   - METR's 2025 study found experienced open-source developers were 19% slower with AI tools, even
     though they believed they were faster. METR published an update in Feb 2026; read it before
     quoting numbers.
   - DORA 2025 and CodeRabbit's report find AI amplifies existing practices and raises defect rates
     unless review and tests are strong.
7. **Write issues as small concrete tasks, not user stories** (Linear Method).
8. **Keep CLAUDE.md short, and enforce rules with tests and hooks** where possible (Claude Code best
   practices).

**Outcome (historical):** the workflow proposed in D6, since superseded by the single
[WORKFLOW.md](WORKFLOW.md) process under D22. See the original record in
[DECISIONS.md](DECISIONS.md).

**Sources**
- **Spec-driven development:**
  - https://github.com/github/spec-kit/blob/main/spec-driven.md
  - https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/
  - https://kiro.dev/docs/specs/
  - https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html
  - https://github.com/bmad-code-org/BMAD-METHOD
- **Design docs and decision records:**
  - https://www.industrialempathy.com/posts/design-docs-at-google/
  - https://rfd.shared.oxide.computer/rfd/0001
  - https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- **Shape Up:**
  - https://basecamp.com/shapeup/1.2-chapter-03
  - https://basecamp.com/shapeup/3.2-chapter-11
  - https://basecamp.com/shapeup/3.4-chapter-13
- **Tracer bullets:**
  - https://www.artima.com/articles/tracer-bullets-and-prototypes
  - https://www.oreilly.com/library/view/the-pragmatic-programmer/9780135956977/f_0030.xhtml
- **Practitioners:**
  - https://simonwillison.net/2025/Oct/7/vibe-engineering/
  - https://mitchellh.com/writing/my-ai-adoption-journey
  - https://lucumr.pocoo.org/2025/6/12/agentic-coding/
  - https://harper.blog/2025/02/16/my-llm-codegen-workflow-atm/
  - https://newsletter.kentbeck.com/p/augmented-coding-beyond-the-vibes
- **Evidence:**
  - https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
  - https://metr.org/blog/2026-02-24-uplift-update/
  - https://services.google.com/fh/files/misc/2025_state_of_ai_assisted_software_development.pdf
  - https://www.coderabbit.ai/blog/state-of-ai-vs-human-code-generation-report
  - https://leaddev.com/ai/code-maintainability-plummets-in-the-ai-coding-era
- **Process:**
  - https://linear.app/method
  - https://code.claude.com/docs/en/best-practices

---

## R2: Extension framework and tooling

**Question:** What should v2 be built on?

**Findings**
- **WXT is the strongest current choice.** It's actively maintained, supports multiple browsers, works
  with any UI framework, has built-in shadow-root UI for content scripts, and comes with unit test
  (fakeBrowser), end-to-end and publishing (`wxt submit`) guides.
- **Plasmo** has slowed down.
- **CRXJS** is a lighter Vite plugin with less built in.
- **Preact** keeps the in-page popup bundle small.
- **Playwright** can load an unpacked extension in Chromium with `launchPersistentContext`.
- **Cloudflare:** Wrangler environments give staging and production. `@cloudflare/vitest-plugin` runs
  Worker tests in the real runtime. `wrangler-action` deploys from CI.
- **Sentry** in an extension needs a manually created `BrowserClient`, not `Sentry.init`, to avoid
  polluting the host page.

**Outcome:** D7 in [DECISIONS.md](DECISIONS.md).

**Sources**
- **WXT:**
  - https://wxt.dev/guide/resources/compare
  - https://wxt.dev/guide/essentials/content-scripts
  - https://wxt.dev/guide/essentials/unit-testing
  - https://wxt.dev/guide/essentials/e2e-testing
  - https://wxt.dev/guide/essentials/publishing
- **Framework comparisons:**
  - https://merginit.com/blog/23082026-plasmo-vs-wxt-vs-crxjs-extension-js
  - https://dev.to/quangpl/plasmo-vs-crxjs-vs-wxt-which-chrome-extension-framework-should-you-use-in-2026-37o4
  - https://github.com/crxjs/chrome-extension-tools
- **UI and end-to-end testing:**
  - https://preactjs.com/
  - https://playwright.dev/docs/chrome-extensions
- **Chrome testing guides:**
  - https://developer.chrome.com/docs/extensions/how-to/test/unit-testing
  - https://developer.chrome.com/docs/extensions/how-to/test/end-to-end-testing
- **Cloudflare:**
  - https://developers.cloudflare.com/workers/wrangler/environments/
  - https://developers.cloudflare.com/workers/testing/vitest-integration/
  - https://github.com/cloudflare/wrangler-action
- **Sentry:** https://docs.sentry.io/platforms/javascript/best-practices/browser-extensions/

---

## R3: Feasibility of the Chirp spec in a Chrome extension

**Question:** Can a Chrome extension do everything in Axel's spec?

**Findings:** the historical feasibility inventory is preserved in R6 below.
[SPEC.md](SPEC.md) defines current scope and [BUILD.md](BUILD.md) defines the remaining spikes.
Summary:
- **Feasible:** most of the spec.
- **Partial:** the before-the-click buffer, full network coverage, DOM in iframes, event listeners,
  and large video.
- **Not feasible:** detecting DevTools emulation, and capturing restricted pages.

**Jam is mainly an extension (checked 2026-11-15).**
- The core product is a Chrome extension. Its popup offers screenshot, "Record Desktop" with a
  Tab / Desktop area choice and a microphone toggle, and "Create Recording Link" (lets someone
  without the extension record a bug).
- Jam for Mac (a menu-bar app) and Jam for iOS exist too. Jam's docs say Mac recordings include
  console and network data only when the Chrome extension is also installed.
- No Jam product is documented as detecting DevTools device emulation.
- Sources: https://jam.dev/docs/extension-setup, https://jam.dev/docs/devtools.md

**How comparable tools do it**
- **Jam:** "Instant Replay" keeps a DOM replay buffer (rrweb-style), not video, for the time before the
  click.
- **PostHog, Bird Eats Bug and Sentry:** record network data by patching fetch/XHR in the page.

**Sources**
- **Jam:**
  - https://jam.dev/docs/instant-replay-performance.md
  - https://jam.dev/docs/devtools
- **rrweb:** https://github.com/rrweb-io/rrweb/blob/master/guide.md
- **Network recording in comparable tools:**
  - https://posthog.com/docs/session-replay/network-recording
  - https://docs.birdeatsbug.com/latest/recording/network.html
  - https://docs.sentry.io/platforms/javascript/session-replay/configuration/
- **Chrome APIs:**
  - https://developer.chrome.com/docs/extensions/how-to/web-platform/screen-capture
  - https://developer.chrome.com/docs/extensions/reference/api/debugger
  - https://developer.chrome.com/docs/extensions/reference/permissions-list
- **Notion:**
  - https://developers.notion.com/guides/data-apis/working-with-files-and-media
  - https://developers.notion.com/reference/request-limits
- **Cloudflare:** https://developers.cloudflare.com/workers/wrangler/configuration/

---

## R4: Chrome Web Store distribution

**Findings**
- **Permissions and review time:** `debugger`, `<all_urls>` and broad host access trigger in-depth
  review (third parties report 1–3 weeks).
- **Optional permissions:** requesting them as optional, at the moment the user needs them, reduces
  warnings.
- **Private listings:** a listing can be private to a Google Workspace domain, or unlisted.
- **Privacy:** the Limited Use policy applies to captured page data, and the privacy fields in the
  dashboard must match what we actually collect.
- **Publishing from CI:** use the Chrome Web Store API (or `wxt submit` / `chrome-webstore-upload-cli`).

**Sources**
- **Review:** https://developer.chrome.com/docs/webstore/review-process
- **Privacy and Limited Use:**
  - https://developer.chrome.com/docs/webstore/program-policies/limited-use
  - https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
- **Distribution:**
  - https://developer.chrome.com/docs/webstore/cws-dashboard-distribution
  - https://support.google.com/chrome/a/answer/2649489
- **Publishing:**
  - https://developer.chrome.com/docs/webstore/using-api
  - https://github.com/fregante/chrome-webstore-upload-cli

---

## R5: Jam's full feature set (from Jam workspace screenshots, 2026-11-15)

**Question:** What does Jam offer beyond the capture popup, and what matters for Chirp?

**Already covered by the spec, or free with Notion**
- MCP for Claude Code, Cursor, Codex and VS Code: covered by Notion MCP and `chirp-fix`.
- Slack integration: in the spec (A7.5).
- Members, roles, invite links, SSO, link access, domain auto-join, folders, email notifications,
  retention: covered by Notion's own permissions, views and notifications.
- Linear, Jira and GitHub integrations, and webhooks: not needed, since Notion is the tracker.

**Worth considering**
- **Jam SDK** (Connect Domain). A site snippet (`<meta name="jam:team">` plus `recorder.js` and
  `capture.js` in `<head>`; templates for HTML, Next.js, Angular and GTM; domain verification). Gives
  "debug logs, auto-blurring and more" for recording links from that domain.
- **CLI and agent skills.** Agents read and record jams from the terminal and "record proof of their
  work".
- **Optional AI summaries and repro steps.** Note: Axel chose a non-AI summary line (A5.4).
- **Jam for Mac:** Safari and Electron logs, 4K recording, camera bubble. Safari logs are the one
  thing a Chrome-only extension can't match.
- **Jam for Fin:** helpdesk (Intercom) "record screen" requests to customers.

**Context:** Jam's Free plan is capped at 30 jams a month.

**Outcome:** a site snippet is a third capture route alongside the extension and recording links.
It works only on sites we control (BlueNest's Shopify themes), but there it can provide
before-the-click data with no extension permissions. Added to the ideas list in
[FEATURES.md](FEATURES.md).

## R6: Historical feasibility inventory (moved 2026-12-08)

This preserves the 2026-11-15 inventory formerly duplicated in REQUIREMENTS.md. It is research
history, not current scope or a new platform verification. SPEC.md controls what ships; BUILD.md
lists the validation needed now. Later decisions defer broad permissions and desktop/always-on ideas.
Revalidate external quotas when implementing the affected integration.

- **Feasible:**
  - The popup (shadow root or iframe).
  - Screenshots.
  - Tab video (`tabCapture` plus an offscreen document and MediaRecorder; Notion accepts `.webm`).
  - Console capture (MAIN-world script at `document_start`).
  - fetch/XHR patching with bodies.
  - Actions timeline with masking.
  - Computed styles.
  - Shopify context.
  - Building the HAR file ourselves.
  - **Recording the whole desktop or another window**, not just the tab. This uses Chrome's
    screen-share picker (the `desktopCapture` permission, or `getDisplayMedia`). Jam's extension
    offers a Tab / Desktop choice. Console and network data still come only from the browser tab.
  - **Microphone narration** while recording, after a permission prompt. This enables Axel's later
    voice-transcript item.
- **Partial:**
  - **Capture from before the click:** needs `<all_urls>`, which can be an optional permission.
    There's no video from before the click. Jam keeps a 2-minute DOM buffer (rrweb) instead.
  - **Documents, images, and service-worker requests:** `webRequest` gives these without bodies.
    Full coverage needs the `debugger` permission.
  - **DOM snapshot:** cross-origin iframes need stitching, and closed shadow roots need CDP.
  - **Event listeners:** need CDP or patching `addEventListener`.
  - **Network speed:** only a coarse reading is available.
  - **Video size:** large videos need multi-part upload.
  - **Video format:** MP4 support varies, WebM needs a duration fix, and trimming needs a re-encode.
- **Not feasible:**
  - Detecting DevTools device emulation.
  - Capturing restricted pages (`chrome://`, Web Store).
- **Platform limits to design around:**
  - **Notion uploads:** single-part up to 20 MB. Max file size is 5 GiB on paid workspaces and
    5 MiB on free ones.
  - **Cloudflare Workers:** request body up to 100 MB on Free and Pro. 128 MB memory. 50 subrequests
    on Free.
  - **Chrome Web Store:** `debugger` and `<all_urls>` trigger in-depth review (third parties report
    1–3 weeks).


## Research still to do

- Optional background follow-up: read the METR Feb 2026 update before reusing the figures in R1.
  This does not block the build.
- Run spikes for tab video (offscreen document + MediaRecorder), multi-part Notion upload through the
  Worker, and the cost of patching fetch/XHR on heavy Shopify themes.
- Choose the timeline implementation during Phase 2 against SPEC S-5.6. This is an implementation
  choice, not an open product decision. BUILD.md owns the work order.
