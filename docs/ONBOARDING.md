# Onboarding: new developer guide

_Last updated: 2026-12-08_

Welcome. This gets you from zero to a first merged change. Allow about half a day.

## 1. Understand the project

Start with [HANDOFF.md](HANDOFF.md), [BUILD.md](BUILD.md) and [WORKFLOW.md](WORKFLOW.md).
Then read [AGENTS.md](../AGENTS.md), [PREFERENCES.md](PREFERENCES.md), and the parts of
[CLAUDE.md](../CLAUDE.md) covering your files. For v2, read the relevant acceptance checks in
[SPEC.md](SPEC.md). Use CONTEXT, STRUCTURE and DECISIONS when you need background.

## 2. Get access

Ask Umer for each of these. The full list is in [HANDOFF.md](HANDOFF.md) under "Access a new owner
needs".

| Access | Needed for |
|---|---|
| GitHub repo | Everyone |
| Notion test workspace and QA database | Testing sends |
| Cloudflare account | Only if you'll touch `worker/` |
| Slack #tools-and-ideas, the Chirp spec and the Figma file | v2 work |

## 3. Set up (about 15 min)

Prerequisites:
- Google Chrome.
- Git.
- Node 20+ (only needed for `worker/` today; required for v2).

Steps:
```bash
git clone <repo-url>
cd "Bluenest Bugshot"   # repo folder still has the old name
```
1. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select the
   `bluenest-bugshot/` folder.
2. Right-click the toolbar icon → **Options** → **Connect to Notion**. Share the test QA database on
   the consent screen.
3. Pick the database, enter your name, then **Save** and **Test connection**.
4. On any normal web page, press Cmd/Ctrl+Shift+U, drag a region, annotate it, and **Send**. The
   card should appear in Notion.

For Worker work: `cd worker && npm install` (if needed), then `npx wrangler login` and
`npx wrangler dev`. See `worker/README.md`.

## v2 foundation development

Use Node26.12.1 (tested; `.node-version`) and pnpm10.23.0. The dependency stack requires at least
Node22.12; other Node versions have not been verified here. No global pnpm installation is needed:

```sh
npx --yes pnpm@10.23.0 install --frozen-lockfile
npx --yes pnpm@10.23.0 exec playwright install chromium --no-shell
npx --yes pnpm@10.23.0 check
```

Individual root commands are `typecheck`, `build`, `test` and `test:e2e`; `check` runs them in that
order. Run `build` before the artifact-based manifest tests or browser smoke. Package versions and
transitive dependencies are pinned by package files and `pnpm-lock.yaml`. Build outputs, generated
WXT types, node_modules and test artifacts are ignored by git.

The extension build is `apps/extension/.output/chrome-mv3`; the Worker bundle is
`apps/worker/dist/index.js`. Shared workspace imports resolve through `@chirp/shared`.
For manual preview, load the extension build unpacked **in an isolated Chrome profile** with
Developer mode enabled. It uses the existing Chirp identity/version, so a separate profile keeps
the team's v1 installation available. Click the toolbar action, then **Check Chirp** to verify
that its background worker responds. Reload it and check the service-worker console after edits.

The automated smoke uses bundled Chromium, a disposable profile, Chrome's own Developer Mode
configuration and explicit unpacked loading. It tests the declared popup document and a real
extension reload. It does not use your normal Chrome profile or connect to Notion/Cloudflare.
The Worker now has strict send-envelope/auth validation and a local workerd test suite.
`wrangler.test.jsonc` is test-only with a dummy D1 ID and synthetic test-only OAuth/key values; it is not a deployment target. Valid send
requests return501 until real sending exists. The credential-free PR workflow and staging dry-run are prepared locally; GitHub execution, live
native extension capture/storage/reload/retry tests now pass under the approved isolated-test grants;
live Notion consent, deployed staging and live sends remain open. The toolbar opens the developer
proof screen. [Current proof evidence and approval scope](SCREENSHOT-PROOF.md).
[Local OAuth/session evidence](AUTH-RESULTS.md). Run
`npx --yes pnpm@10.23.0 --filter @chirp/worker staging:dry-run` to bundle the closed template without
deploying. [Staging/auth preparation](STAGING-PREP.md). [Workspace results](FOUNDATION-RESULTS.md), [backend scope](BACKEND-FOUNDATION.md).

## Current v2 staging in-page flow

Load the built extension in an isolated profile and connect your own account in Settings. Choose
or create/repair an accessible database. Toolbar or Cmd/Ctrl+Shift+U now opens the visible screenshot
composer on HTTP(S) pages. On an unmapped website, select a database/project and optionally remember
it for the team. Fill Title, edit/redact, choose fields and create the card. Escape/close preserves
saved edits; invoking the toolbar again reopens the draft. A repeated click focuses an open editor.

The staging build has Umer-approved scripting/notifications with activeTab; there is no persistent
content script or broad host grant. Restricted pages show a notification. The private staging login
is retained for normal live checks. Developer proof.html remains for explicit legacy diagnostics;
its helper temporarily selects that action and restores launch.html afterward.

[Actual receipt and limits](staging/inpage-live-2026-12-09/README.md): verified on owned synthetic
pages. Region/full-page, context collector, real client themes, timing and Figma acceptance remain
open; no production rollout is implied. Do not interpret older foundation-only descriptions above
as the current toolbar behavior.

## 4. Make a first change

- **Pick a task:** a small item from [HANDOFF.md](HANDOFF.md) "Next steps", or ask Umer.
- **Claim it:** add a row to the "In flight" table in HANDOFF.md.
- **Branch and worktree:** use your own, such as `fix/text-tool-color-freeze`. Follow AGENTS.md;
  commit or push only when asked, and never push to `main` without explicit approval.
- **Build:** follow the dev loop in [WORKFLOW.md](WORKFLOW.md). Reload the extension, check the
  service worker console, and test in a real page.
- **Check:** run the relevant parts of the manual checklist in `plan.md` section 8.
- **Update docs in the same commit:** FEATURES or CHANGELOG if anything visible to users changed,
  DEVLOG for what you did, and CLAUDE.md if you found a new trap.
- **Open a PR:** describe what changed, why, and how you verified it, with screenshots or a recording.

## 5. Good first tasks

- `currentColor` can drift while a text input is open. Freeze it the same way font size is frozen
  (see CLAUDE.md "Text size").
- Re-share or reselect the intended QA database; the saved database is inaccessible. OAuth sending
  itself was verified with a dedicated test database on 2026-12-08. Investigate the intermittent
  "Failed to fetch" reported in DEVLOG.
- Add a minimal automated test harness for `notion.js`'s `buildPropertyValue`.

## Ground rules

- **Never commit secrets.** `secrets/`, `.dev.vars` and `*.pem` are gitignored for a reason.
- **Don't add Chrome permissions** without explicit approval and a written reason (see AGENTS.md).
- **Ask before deploying the Worker.** It's live for the whole team.
- **When unsure, ask in Slack.** Do that rather than guessing at the Notion schema or scope.
