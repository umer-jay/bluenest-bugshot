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
