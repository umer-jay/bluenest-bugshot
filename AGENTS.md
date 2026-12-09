# AGENTS.md

Rules for AI coding agents (Claude Code, Codex, Cursor, subagents) and humans working on this repo,
**especially when several work at the same time**. Project rules and architecture are in `CLAUDE.md`,
and the project record is in `docs/`. This file covers coordination.

## Before you start

1. **Read the project record:**
   - `docs/HANDOFF.md`: current state and the **In flight** table.
   - `docs/PREFERENCES.md`.
   - The latest `docs/DEVLOG.md` entry.
   - The parts of `CLAUDE.md` that cover the files you'll touch.
2. **Claim your task** by adding a row to HANDOFF.md → In flight: task, owner (agent or session name),
   branch, date, and the files or area you expect to touch. **If another row already covers those
   files, stop and coordinate**; don't work on them in parallel.
3. **Work in your own branch and git worktree**, one per agent, e.g. `git worktree add ../bugshot-<task>
   -b <type>/<task>`. Never have two agents editing the same checkout.

## Ownership areas

Split work along these lines so parallel agents rarely touch the same file:

| Area | Files | Notes |
|---|---|---|
| Capture | `background.js`, `content.js`, `content.css` | `background.js` is shared by capture and OAuth wiring. Claim it explicitly. |
| Editor | `editor.html`, `editor.js`, `editor.css` | One agent at a time. `editor.js` is one large file. |
| Notion | `notion.js` | The only file that calls the Notion API |
| Auth and Settings | `oauth.js`, `options.*`, `worker/` | Routine staging Worker deployments for authorized project work are pre-approved after relevant checks pass. Production/team Worker deployments still require explicit approval. |
| Manifest | `manifest.json` | Hot spot. Keep changes tiny, and never change `"key"` or add a permission without approval. |
| Docs | `docs/*`, `CLAUDE.md`, `README.md` | Many agents append here. See below for how to avoid conflicts. |

## While working

- **One task per agent, small diffs.** If the task grows, stop and split it into new claims.
- **Stay in your claimed area.** If you need a change in someone else's area, note it in your claim
  row and hand it off rather than editing.
- **Never** do any of these without the user's explicit approval:
  - force-push, rewrite shared history, or push to `main`;
  - deploy a production/team Worker;
  - add permissions;
  - commit secrets.
- **Staging deployments:** Umer pre-approves routine deployments needed for authorized project work to
  `chirp-v2-staging`. Run relevant checks, verify the target account/current settings, retain a rollback
  version and check the deployed result. Do not ask again for each staging deployment.
- **Follow every rule in `CLAUDE.md`.** The traps it lists are real.
- **Verify before claiming done.** Reload the extension and check the service worker console. Run the
  relevant `plan.md` section 8 checks (or tests, once v2 has them). Report failures honestly.

## Avoiding doc conflicts

- **DEVLOG.md:** add your own new dated entry at the top. Don't edit other entries.
- **CHANGELOG.md:** add bullets only under `## Unreleased`. The release owner cuts versions.
- **HANDOFF.md:** edit only your own In flight row. Whoever finishes the last active task rewrites the
  "Where things stand" section.
- **Versions:** only the release owner (Umer, unless delegated) bumps the version in `manifest.json`.

## When you finish (or stop)

1. Update the docs your change affects, in the same branch (see `docs/README.md`).
2. Add a DEVLOG entry covering what you did, what you learned, and what's left.
3. Remove your In flight row, or update it with status and next step if you're stopping partway.
4. Open a PR, or report back to the coordinating agent, with: summary, files changed, how it was
   verified, and open issues.

## For a coordinating (lead) agent

- **Split work by ownership area**, and give each subagent the task, its files, and the rules above.
- **Merge one branch at a time.** Re-run checks after each merge.
- **Review each subagent's result against `SPEC.md` or the task's acceptance checks** before merging.
  Don't take its summary on trust.
- **Keep total parallelism small** (2–4 agents). More agents means more merge conflicts.
