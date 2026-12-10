# Preferences and conventions

_Last updated: 2026-12-10_

Standing preferences for anyone, human or AI, working on this project. Each item notes where it came
from, so it's clear what's a stated wish and what's established practice. Add new preferences here
when someone states one.

## Working style (Umer)

| Preference | Source |
|---|---|
| Use a proper workflow and real research, not vibe coding. Base plans on what strong teams actually do. | Umer, 2026-11-15 |
| Keep scope tight: this project is the bug tool only. No Shopify alert system. | Umer, 2026-11-15 |
| Check feasibility before committing to a feature. Say plainly when Chrome can't do something. | Umer, 2026-11-15 |
| Questions for Axel go in the doc or thread he reads (e.g. the Notion page), not only in local docs | Umer, 2026-11-15 |
| Keep a living record in `docs/`: requirements, features, context, a log, and so on | Umer, 2026-11-15 |
| Add scripting and notifications to the v2 staging extension for user-triggered in-page UI and restricted-page feedback; no always-on site access. Production/v1 remains separate. | Umer explicitly approved both, 2026-12-09 |
| Routine deployments to `chirp-v2-staging` for authorized project work are pre-approved after relevant checks, target/settings verification and rollback preparation. Do not ask each time. Production/team Worker deployments still need explicit approval. | Umer asked to change the repeated-deployment-approval rule and approved, 2026-12-09 |
| Commit and push each completed project step to the current project feature branch; keep related code, evidence and docs together. No separate push request needed. Main/history changes still require explicit approval. | Umer, 2026-12-09 |
| Continue backend/foundation work while Umer resolves Figma; use the design before building the actual interface. | Umer, 2026-12-08 |
| Maintain the Chirp case study with screenshots; update it after every project step. Keep repository and Notion editions current, with verified outcomes and explicit limits. | Umer, 2026-12-08 |
| Frontend must match Figma 1:1; verify with pixel diffs and report remaining mismatches explicitly. | Umer, 2026-12-09 |
| When the historical Figma conflicts with the approved spec, keep Reported by/Assignee, Medium priority and Phase2 Copy for agent; record those pixel differences. | Umer, 2026-12-09 |
| Reuse a dedicated local staging browser profile so routine tests keep the login; reserve fresh profiles for explicit OAuth isolation checks. Keep it separate from the everyday browser and out of Git. | Umer asked to prevent repeated sign-in, 2026-12-09 |
| Keep Chirp on Workers Free. Revise architecture around the Free limits; do not upgrade or silently weaken safety/feature requirements. | Umer, 2026-12-09 |
| Fix timed-out file verification, repeated full-page sticky headers and remaining Figma matching before advancing unrelated work. | Umer, 2026-12-09 |
| Create a separate editable Figma frame reflecting the approved labels, Medium default, destination model and Phase2 Copy scope. Preserve the original and continue strict comparisons; this does not waive rendering differences. | Umer explicitly approved, 2026-12-10 |
| Unattended run approved on 2026-12-10, extended to noon Pakistan time when Umer wakes: focused visual investigation, then record unresolved strict differences and continue screenshot-to-Notion checks. Commit/push verified steps, update case study, and leave a morning report. No paid upgrades, new permissions, production deployment or main pushes. This changes work order only, without waiving parity. | Umer explicitly selected both options, 2026-12-10 |
| Pace overnight work with idle gaps to reduce five-hour token-window pressure; use bounded slices and resumable checkpoints, without guaranteeing quota avoidance. | Umer, 2026-12-10 |
| Overnight recurrence shortened to10 minutes (previously30, then15) at Umer's request; retain one bounded slice per activation, noon stop and no overlapping work. Smaller gaps reduce the quota buffer. | Umer, 2026-12-10 |
| Work continuously now; remove the overnight pacing gaps and keep advancing concrete blockers. Old recurring/noon-stop schedules disabled to avoid conflicting instructions; permission/billing/release limits remain. | Umer, 2026-12-10 at11:54PKT |
| A one-minute idle safety continuation resumes the continuous-work instruction without imposing paced slices; old noon-stop stays disabled. Active work continues between coherent checkpoints. | Implementation of Umer’s continuous-work instruction, 2026-12-10 |
| Short, direct communication | Observed |
| Keep one current workflow and a short build checklist; link to the signed-off spec for detail. | Umer, 2026-12-08 |
| Plan the capture measurement redesign before proceeding to video/upload work. | Umer, 2026-12-08 |

## Product

| Preference | Source |
|---|---|
| The product is called **Chirp** (Axel's name). Use it everywhere a person reads it. Technical identifiers stay as they are (D9). | Umer, 2026-11-15 |
| Target the behavior and feel of jam.dev for v2. Capture appears in an in-page popup. | Axel, spec 2026-11-09 |
| Retain Copy for agent: copy the bug report/link/diagnostics for an AI coding tool; keep its planned Phase2 scope. | Umer, reaffirmed 2026-12-09 |
| Errors must be readable and must never lose the tester's work | `plan.md` section 13 |
| Speed: from spotting a bug to a finished card in under 30 seconds | `plan.md` section 13 |
| Redaction must be truly irreversible: pixelation, not blur | D2 |
| A teammate must be able to set it up from the README alone, with no admin help | `plan.md` step 6 |

## Code

| Convention | Source |
|---|---|
| Manifest V3 only. Reject MV2 patterns. | CLAUDE.md |
| **Permissions:** use the minimum. Every new permission needs a concrete reason, written down. | CLAUDE.md |
| **No flow state in service-worker globals.** Use `chrome.storage.session`. | CLAUDE.md |
| **Notion property names live in one config object** (`notion.js`) | CLAUDE.md |
| **`notion.js` is the only file that talks to Notion in v1.** New v2 direct delivery/discovery uses the trusted background adapter and shared schema/card builders; OAuth/refresh secrets and duplicate coordination stay Worker-side (D28). | CLAUDE.md; Umer approved direct migration, 2026-12-09 |
| **Secrets** never go in code or git: tokens in `chrome.storage.local`, client secrets in Wrangler secrets, and `secrets/` is gitignored | CLAUDE.md |
| **Fail loudly rather than partially succeed.** For example, a send with missing columns is refused. | CLAUDE.md |
| v1 stays vanilla JS with no build step. v2 uses WXT + TypeScript (D21); P0-A local foundation is implemented, product features remain Planned. | D1, D21 |
| Comments explain *why*. Known limitations are written down as limitations so nobody "fixes" them by mistake. | CLAUDE.md |

## Writing and docs

| Convention | Source |
|---|---|
| Use absolute dates (2026-11-15), never relative ones | `docs/README.md` |
| Each fact has one home. Link to it instead of copying it. | `docs/README.md` |
| Update the doc in the same commit as the code | `docs/README.md` |
| README is for teammates using the tool. CLAUDE.md is for whoever is coding. `docs/` holds the project record. | Project practice |
| Commit messages: `vX.Y.Z: summary` for releases, plain imperative otherwise | git history |

## Privacy

| Preference | Source |
|---|---|
| Don't send personal or project details to outside services without asking | Standing instruction |
| The Worker knows only an opaque install ID, never who the user is | `plan.md` section 14 |
| The v2 action timeline must mask what users type into inputs | Chirp spec |
