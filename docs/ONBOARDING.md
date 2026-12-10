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

## Local v2 staging review ZIP

A pinned0419537 [current internal review bundle and checksum](staging/current-review-2026-12-10/README.md) can be unpacked
and loaded through Chrome Developer mode in an isolated profile. Keep the extracted folder in
place and select the folder containing manifest.json. It uses the existing extension ID, so use a
separate profile from team v1. It is staging-only, includes diagnostic pages and is not release approval.

Developers can run `python3 scripts/package-staging.py` with Python3 and Node available. It refuses
uncommitted extension/shared/build-input changes, builds the extension with pinned pnpm, and checks
HEAD/inputs again before packaging. The script prints an ignored dist directory with ZIP,
inventory and SHA256SUMS; build diagnostics go to stderr. No Notion credentials, browser profile, deployment or publication is needed.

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
the team's v1 installation available. Click the toolbar action to open Chirp on a normal HTTP(S) page. Use the in-page flow below;
**Check Chirp** belongs to an older diagnostic page. Reload the extension and check its service-worker
console after changes.

The automated smoke uses bundled Chromium, a disposable profile, Chrome's own Developer Mode
configuration and explicit unpacked loading. It tests the declared popup document and a real
extension reload. It does not use your normal Chrome profile or connect to Notion/Cloudflare.
The Worker has strict send-envelope/auth validation, session lifecycle and local workerd tests.
`wrangler.test.jsonc` uses synthetic test-only configuration and is never a deployment target.
Hosted CI runs the full credential-free checks and staging dry-run. Actual OAuth, owned staging
screenshots/files and direct delivery have separate [acceptance evidence](staging/phase1-acceptance-2026-12-10/README.md).
A passing local mock or dry-run does not deploy anything or grant access to a real workspace.

`npx --yes pnpm@10.23.0 --filter @chirp/worker staging:dry-run` bundles the closed staging template;
it does not deploy. Preserve the existing extension key/version; Umer owns version changes.
Never edit test/template configuration to make a real sign-in pass. Use the approved staging
account/settings and [HANDOFF](HANDOFF.md); deployment and permission rules remain in AGENTS.md.

## Current v2 staging in-page flow

This is an **unpacked staging build for approved testing**, not a production/private-store release.
It retains the v1 extension identity, so use a separate Chrome profile to keep the team v1 install
and its data available. Do not remove/reinstall the retained staging profile or erase its data to
solve a network error. Retained login normally avoids repeated sign-in; actual expiry/revocation
can still require reconnecting.

1. Build using the pinned commands above. Open `chrome://extensions` in the isolated profile,
   enable Developer mode, choose **Load unpacked**, and select `apps/extension/.output/chrome-mv3`
   (not the root v1 folder). Confirm **Chirp**, version1.6.0 and extension ID
   `gmknjfdedebmobcefndohefichghmdfj`; the [artifact audit](staging/beta-build-audit-2026-12-10/README.md)
   records the approved current permissions. Keep the existing key/version.
2. Open Chirp's **Options/Settings** from Chrome's extension menu. Connect your own Notion identity
   to Chirp staging only when it is not already connected. Select only approved staging test pages.
   Use the owned staging workspace/database; never create/repair a client production database as
   an installation test. If a page/database is missing, check which pages that connection can access;
   do not broaden permissions, paste tokens or recreate the account without approval.
3. Open a normal HTTP(S) page and click Chirp's toolbar icon, or use Cmd/Ctrl+Shift+U. If Chrome
   has a shortcut conflict, inspect `chrome://extensions/shortcuts`. Choose visible area, region or
   full page. On an unmapped website, choose an approved test database/project; leave team mapping
   unchanged for acceptance tests unless that mapping change is the task.
4. Edit/redact, add synthetic files if testing attachments, fill Title/fields and create one test card.
   Reported by is automatic; Priority defaults to Medium. Verify the Notion card and file roles.
   Close/Escape keeps saved edits; invoke the toolbar on the same tab to reopen its draft. A repeated
   toolbar click focuses an open editor. If fields fail, edits remain saved and **Retry loading fields**
   revalidates them. A send failure keeps the frozen report for **Retry**, rather than making a new ID.
5. Restricted pages do not receive an injected editor/capture. Native API notification dispatch is
   tested; visible OS toast delivery still needs a manual check. Do not infer capture support there.

No persistent content script or broad host permission is granted. Approved capabilities are
activeTab/storage/identity/scripting/notifications; hosts are the fixed staging Worker and Notion API.
HTTP(S) patterns under web-accessible resources expose only the in-page document/static assets;
they do not grant always-on site access. Research context capture remains OFF. Developer proof.html,
editor.html preview and popup.html diagnostics still ship in this staging build; they are not the
normal tester entry point or evidence of production packaging readiness.

[Actual capture/files/recovery and remaining gates](staging/phase1-acceptance-2026-12-10/README.md)
include Pastael and22MB direct multipart. Exact Figma, full-flow speed, Slack setup, another tester's
README-only setup, three real client themes and private-store/release acceptance remain open.
This guide has been checked against source/artifact evidence; it is not a second person's setup pass.
Do not clear drafts/login or repeatedly reauthorize just because networking fails.

## 4. Make a first change

- **Pick a task:** a small item from [HANDOFF.md](HANDOFF.md) "Next steps", or ask Umer.
- **Claim it:** add a row to the "In flight" table in HANDOFF.md.
- **Branch and worktree:** use your own, such as `fix/text-tool-color-freeze`. Follow AGENTS.md;
  commit and push each verified completed step to the current feature branch under Umer's standing
  authorization. Never push to `main` or rewrite history without explicit approval.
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
