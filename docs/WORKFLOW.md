# Workflow

_Last updated: 2026-12-08. Current process; replaces the former v1/v2 split (D22)._

**Spike → build one small slice → test → review → demo.**

Start with [BUILD.md](BUILD.md) for the ordered work. [SPEC.md](SPEC.md) is the v2 build contract;
[AGENTS.md](../AGENTS.md) governs coordination and approvals. Pitch and spec sign-off are complete.

## One development loop

1. **Pick and claim.** Read HANDOFF, PREFERENCES and the latest DEVLOG entry. Choose one observable
   result and its SPEC acceptance checks (or the relevant `plan.md` §8 checks for v1). Add your task,
   files, owner, branch and date to HANDOFF's In flight table. Coordinate overlapping claims first.
2. **Work in isolation.** Use your own branch and worktree. Keep v1 fixes in `bluenest-bugshot/`;
   build v2 in the new structure from D21. Make the smallest diff that completes the slice.
3. **Test.** Run the relevant checks below and record the result, including failures and anything
   not run. For v2 code, use a regression test for a bug fix and the SPEC acceptance checks.
4. **Review.** Check the diff against the selected requirements, privacy rules and CLAUDE.md traps.
   Prepare a small PR with the behavior changed, SPEC IDs, evidence and open issues. Umer authorizes
   committing and pushing every completed step to the current project feature branch. Verify the
   working tree and upstream after pushing. Do not push to main or rewrite shared history without approval.
5. **Demo and hand off.** Check on a real site; demo progress to Axel weekly. Update affected docs
   and DEVLOG, then remove your claim or leave its status and next step. If a budget runs out,
   propose scope/budget changes; signed-off requirements change only with Axel's OK in SPEC's log.
   Update [the living case study](CASE-STUDY.md) and its linked Notion edition after every step,
   including failed checks and blockers. Add a dated problem/change/result/next-step entry and a
   genuine screenshot for visual milestones; for nonvisual work, link evidence and state why no
   new screenshot applies. Caption design references separately from implemented UI. Keep secrets,
   billing details and unrelated personal/client data out of images. This is part of the handoff,
   maintained during work rather than by a background schedule.


## Checks for the area you changed

| Area | Check |
|---|---|
| v1 extension | No build step. Load `bluenest-bugshot/` unpacked, reload after edits, inspect the service-worker console, and run the affected `plan.md` §8 checks on a real page. |
| Capture, crop or send | Include DPI/zoom, scrolled and restricted pages, double-submit, invalid token and missing-column checks where affected; run the full manual checklist before a release touching these areas. |
| v2 extension | Local artifact-policy Vitest and persistent-Chromium foundation smoke are implemented. Add feature tests as behavior is built; CI is still P0-C. Verify affected SPEC checks on a real client site. |
| Worker | Develop locally with Wrangler; v2 adds Worker tests and staging. Test the affected routes and failure/retry behavior. No production deploy without Umer's explicit go-ahead. |
| Docs only | Check links, consistency and the diff. Report runtime tests as not run; documentation edits cannot prove extension behavior. |

P0-A supplies local type-check/build, manifest policy tests and a real extension reload smoke.
Actual workerd boundary and browser-mock draft tests are now implemented in P0-B. CI, staging and
the real-v2-send suite remain P0-C/D; don't label
those proposed gates as implemented. [Evidence](FOUNDATION-RESULTS.md). Executable setup commands
belong in [ONBOARDING.md](ONBOARDING.md); v1 Worker setup remains in
[worker/README.md](../worker/README.md).

## Done and release

A v2 slice is done when its acceptance checks pass, relevant tests pass in CI, it has been checked on
a real site, review is complete and its docs are current. Evidence belongs in the PR and the project
record. A docs-only slice uses the docs checks above.

Umer is the release owner unless delegated. Only the release owner bumps the manifest version;
update CHANGELOG under Unreleased until the release is cut, update affected feature/architecture
docs, and give the team reload/install instructions. Changes go through staging and beta once Phase 0
establishes them. Store distribution follows SPEC S-11.4. Preserve the manifest key and OAuth identity.

Secrets stay in approved local/Worker secret storage. New permissions and production/team Worker
deployments require explicit approval. Routine `chirp-v2-staging` deployments needed for authorized
work are pre-approved after relevant checks, target/settings verification and rollback preparation;
verify the deployed result and do not ask each time. See AGENTS.md for the complete guardrails.

## Routine live staging browser

The owned `scripts/live-proof.mjs` helper normally reuses
`secrets/chirp-staging/browser-profile` (0700, gitignored), keeping browser cookies and real Chirp
connection storage after shutdown. It closes only its own browser/fixture server. It loads
the same extension identity at each browser startup and checks an existing connection with the Worker before starting OAuth;
a network error must not discard it or trigger needless sign-in. Expiry/revocation may require reconnect.
The helper explicitly reloads an already-installed unpacked extension so retained profiles cannot
silently pair new editor assets with an old registered background. It arms the replacement worker
listener before reload; credentials and draft data stay intact. [Actual check](staging/fields-live-2026-12-09/README.md).
Only one helper can use that profile at a time. Keep it separate from personal Chrome; never commit,
upload or copy its credentials into fixtures. Fixture draft reads/exports bind to the current tab.

Use `CHIRP_FRESH_PROFILE=1` only when checking first-time OAuth/clean installation; that mode creates
and deletes its disposable profile. A retained browser session does not count as a new clean OAuth
proof. Record which mode produced evidence. A local-storage restart marker alone does not establish
real OAuth persistence; verify that connection with the authenticated proof capability endpoint after signing in.

For routine automated media/CPU checks, headless mode avoids native desktop pointer interference.
Use `CHIRP_HEADED=1` for visible sign-in/UI review. Without a valid saved connection, the helper
refuses to start hidden OAuth and tells the operator to reopen visibly. It never erases credentials
because of a network error. An interrupted annotation check blocks sending that report. If a reused
tab ID points to an unfinished older proof, the helper preserves it and chooses a new owned fixture
tab (bounded attempts). Captured pixel sizes can differ between headless/headed modes even with
configured DPR2; record actual dimensions and do not claim a controlled timing comparison.
