# Dev log

Newest first. Add an entry at the end of each work session covering what was done, what was learned,
and what's next. Keep each entry short; put the detail in the other docs.

## 2026-11-16: spec signed off

- **Axel accepted the spec summary** and the six assumptions. SPEC.md is now v1.0 and frozen.
- **Next:** the spikes (capture, then video plus upload), then Phase 0.

## 2026-11-15 (late): all decisions made, SPEC.md drafted

- **Decided D13–D20:**
  - D13: Slack channel dropdown, posting on by default.
  - D14: private store listing.
  - D15: masking and bodies only for failed requests.
  - D16: shared skills repo.
  - D17: picker for both database and project, plus create or connect.
  - D18: start fresh with a new Bugs database.
  - D19: defaults for the v1→v2 switch, the shared site mapping and the beta.
  - D20: "Reported by" is a People column Chirp fills.
- **Dropped the separate "Created by" test** (D20).
- **Wrote `docs/SPEC.md` v0.1:** every requirement with acceptance checks, the schema, the page
  layout, the build order, and six assumptions to confirm.
- **New idea in the spec (S-5.5):** use the browser's Resource Timing list to show requests from
  before Chirp was opened, without bodies and without extra permissions. To verify in the network
  spike.
- **Next:** Axel signs off on the spec, then the spikes.

## 2026-11-15 (evening): Axel's answers

- **Sent Axel the feasibility doc** (Notion) via Slack DM.
- **He replied:** cut device emulation and just record the window size; "everything else seems ok".
  Recorded as D10.
- **Reviewed Jam's full feature set** (R5). The site snippet idea was added to FEATURES.md.
- **Still open:**
  - Token ownership: run the Created-by test first.
  - Mobile: assumed no.
  - Site snippet: not asked yet.

## 2026-11-15: Chirp research, feasibility, docs

- **Read Axel's Chirp v2 sources:** the spec (Claude Doc), Figma, and the Slack #tools-and-ideas
  thread.
- **Researched how strong teams build browser extensions**, then proposed a workflow and stack. See
  [DECISIONS.md](DECISIONS.md) D6–D8.
- **Checked every Chirp requirement for feasibility in a Chrome extension.** Results are in
  [REQUIREMENTS.md](REQUIREMENTS.md). Findings that changed early assumptions:
  - Notion accepts WebM.
  - The `debugger` permission replays console logs from before it attached.
  - We can build the HAR file ourselves.
  - All-site access can be an optional permission.
- **Scope:** the Shopify alert system is out. This project is the bug tool only.
- **Docs:** created `docs/` (12 files) and `AGENTS.md`. CLAUDE.md now requires keeping them current.
- **Next:** Axel answers the 4 open decisions ([CONTEXT.md](CONTEXT.md)), then Phase 0.

## 2026-11-04: v1.6.0

- Create a QA database from Settings, with an Assignee column.
- Learned that a top-level database created through the API can come back with no data sources, so we
  create it inline inside a page instead.

## 2026-11-01: v1.1.1 → v1.5.0

- Best-practices hardening (CSP, timeouts, message validation).
- Visible-area and full-page capture.
- Crop and Blur tools.
- Team OAuth through a Cloudflare Worker, plus a database picker.
- Privacy policy, served from the Worker.

## 2026-10-30: MVP (v1.0.0 → v1.1.0)

- Built all six steps of `plan.md` in one day: skeleton and settings, region select, capture and crop,
  annotation editor, Notion integration, and polish.
- Followed up with the icon, text-tool fixes, the Move tool, real undo history, and the text size
  stepper.
