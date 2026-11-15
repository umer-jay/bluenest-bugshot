# Workflow

_Last updated: 2026-11-15_

How work gets done on this project, from a single edit up to a release. Part A is how v1 was built and
still applies today. Part B is the stricter workflow proposed for Chirp v2 (see
[DECISIONS.md](DECISIONS.md) D6). Part B is waiting on team agreement and replaces Part A once agreed.

## Part A: current workflow (v1)

### Dev loop

1. Load the extension unpacked: `chrome://extensions` → Developer mode → **Load unpacked** → select
   `bluenest-bugshot/`.
2. Make a change. There is no build step.
3. Reload the extension on its card in `chrome://extensions`.
4. Open the **service worker** link on the card and check the console for errors.
5. Check the change in a real page and in the editor tab.

### Worker loop

- **Run it locally:** `cd worker && npx wrangler dev`.
- **Deploy:** `npx wrangler deploy`. The extension calls the deployed URL (`WORKER_BASE_URL` in
  `oauth.js`), so a deploy affects every teammate immediately.
- **Secrets:** set them with `npx wrangler secret put <NAME>`. Never put them in `wrangler.toml` or
  commit them.
- Full setup steps are in `worker/README.md`.

### Testing

- **No automated tests yet.** Testing is manual.
- **Full checklist:** `plan.md` section 8 (capture, editor, Notion, general). Run it before any
  release that touches capture, crop math, or sending.
- **Always check:** retina or zoomed pages, a scrolled page, a `chrome://` page (expect the friendly
  notice), double-click Send (expect no duplicate), and the bad-token and missing-property errors.

### Committing and releasing

- **Branching:** work happens on `main`. Commit after each step that passes its checks.
- **Commit messages:** release commits start with the version, like
  `v1.6.0: Create QA database from Settings`. Other commits use a plain imperative summary, like
  `Add privacy policy for Chrome Web Store submission`.
- **To release:**
  1. Bump `"version"` in `bluenest-bugshot/manifest.json`. Patch (x.y.**Z**) is for fixes and
     hardening, minor (x.**Y**.0) is for new features.
  2. Add an entry to [CHANGELOG.md](CHANGELOG.md) and update [FEATURES.md](FEATURES.md).
  3. If behavior or a rule changed, update `CLAUDE.md`.
  4. Tell the team to pull and reload.

### Working with Claude Code

- **Start of a session:** read [CONTEXT.md](CONTEXT.md) and the latest [DEVLOG.md](DEVLOG.md) entry.
  Re-read the live Chirp spec before building anything from it, since it may have changed.
- **During the session:** one task at a time. Verify in Chrome before moving on.
- **End of a session:** add a DEVLOG entry, update any doc the work touched, and commit only when Umer
  asks.

## Part B: proposed workflow for Chirp v2

Why it's needed: v2 adds a build system, a backend that sends cards, store review, and much more
capture code. Testing by hand and pushing straight to `main` stop being safe at that size.

### Stages

| # | Stage | Output | Gate to next stage |
|---|---|---|---|
| 1 | **Pitch** | Axel's spec and Figma | Scope agreed; out-of-scope items written down |
| 2 | **Spec** | `SPEC.md`: requirements, edge cases, acceptance checks. Written through a Claude interview, then reviewed in a fresh session. | Axel signs off; open decisions are answered |
| 3 | **Spikes** | Throwaway prototypes for the riskiest unknowns: tab video, network capture, multi-part upload, Worker limits | Each spike gets a decision record in [DECISIONS.md](DECISIONS.md) |
| 4 | **Thin version** | One end-to-end path in week 1: popup, screenshot, Worker, Notion card | Works on a real BlueNest site |
| 5 | **Build in slices** | One piece per branch, as a small PR | CI passes, a reviewer checks it against SPEC.md, and evidence is attached |
| 6 | **Demo and decide** | Weekly demo to Axel | Over the time budget → ship what's there or cut scope. Don't extend by default. |

### Rules

- **Branches and PRs:** no direct pushes to `main`. Each PR covers one piece and shows proof it works:
  test output, screenshots, or a short recording.
- **Tests:**
  - Unit tests with Vitest.
  - End-to-end tests with Playwright, running the real extension in Chromium.
  - Worker tests with `@cloudflare/vitest-plugin`.
  - A bug fix starts with a test that fails without the fix.
- **Turn rules into checks:** a rule in CLAUDE.md that a test, lint rule, or hook can enforce should be
  enforced that way. Keep CLAUDE.md under 200 lines.
- **Environments:** staging and production Workers, plus separate beta and production store listings.
  Changes go to staging and beta first.
- **CI:** GitHub Actions runs the tests on every PR. Releases go out with `wxt submit` and
  `wrangler-action`.
- **Monitoring:** Sentry for errors in the extension and the Worker.
- **AI-assisted coding:** treat AI output like a junior's PR. Review it and test it. Feeling productive
  is not evidence: METR measured experienced developers as 19% slower with AI tools.

### Definition of done (for a v2 piece)

- It meets the acceptance checks in SPEC.md.
- Tests cover it and pass in CI.
- It's been demoed or checked on a real site.
- The docs in `docs/` are updated in the same PR.
