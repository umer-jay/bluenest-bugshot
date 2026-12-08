# Requirements

_Last updated: 2026-12-08. Status values: `Done`, `In progress`, `Planned`, `Open question`, `Cut`._

## Part A: v1 Chirp (as built)

### Functional

| ID | Requirement | Status |
|---|---|---|
| R1 | Start a capture from the toolbar icon or a keyboard shortcut | Done |
| R2 | Drag to select a region. Esc cancels. Selections under about 10px are ignored. | Done |
| R3 | The capture matches the selection exactly on retina screens and at any browser zoom | Done |
| R4 | Annotate with text, arrow, and rectangle, using preset colors | Done |
| R5 | Undo every kind of change, including move, clear, and crop | Done |
| R6 | Send to a Notion database: one page per bug, with the screenshot in the body | Done |
| R7 | Fill page metadata automatically: URL, title, browser, OS, viewport, pixel ratio, time | Done |
| R8 | The tester enters title (required), severity, and notes | Done |
| R9 | Settings: connect to Notion, pick the database, set the reporter name | Done |
| R10 | Clear error messages: bad token, database not shared, missing property, rate limit, offline | Done |
| R11 | Copy the annotated image to the clipboard as a fallback | Done |
| R12 | Capture the visible area and the full page (added after the MVP) | Done |
| R13 | Redact sensitive data in a way that can't be reversed (pixelation) | Done |
| R14 | Each teammate signs in to Notion with their own account (OAuth), with no shared token | Done. Real OAuth-only send verified 2026-12-08; database-access and intermittent-fetch follow-ups in DEVLOG. |
| R15 | Create a correctly shaped QA database from Settings | Done |

### Non-functional

| ID | Requirement | Status |
|---|---|---|
| N1 | Manifest V3 only, with minimal permissions | Done |
| N2 | Works when Chrome kills the service worker: no flow state held in globals | Done |
| N3 | No duplicate pages when Send is clicked twice | Done |
| N4 | Upload is under about 1 MB for a typical shot (JPEG, max width 1600px) | Done |
| N5 | A hung network call can't freeze the UI (20s timeout) | Done |
| N6 | The Notion client secret never ships in the extension | Done |
| N7 | Restricted pages (`chrome://`, Web Store) show a friendly notification | Done |
| N8 | From spotting a bug to a finished card in under 30 seconds | Done (MVP target) |

## Part B: Chirp v2 — index to the signed-off contract

All v2 work is Planned. **[SPEC.md](SPEC.md) v1.0 is authoritative.**
[AXEL_REQUIREMENTS.md](AXEL_REQUIREMENTS.md) preserves the original asks; it does not override later
signed-off decisions. [BUILD.md](BUILD.md) gives the implementation order.

| Existing IDs | Topic | Acceptance checks in SPEC |
|---|---|---|
| C1 | In-page popup | S-2 |
| C2 | Screenshots and annotation | S-3 |
| C3 | Tab video and trim | S-4 |
| C4–C6 | Composer, editable fields, attachments and Copy for agent | S-6 |
| C7–C12 | Console, requests, actions, DOM, element, Shopify and environment | S-5, S-10 |
| C13–C15 | Bugs schema, card body and attached context files | S-7; §4–5 |
| C16 | Worker sending with per-user OAuth, de-duplication and multi-part upload | S-1.1, S-8; D11, D20 |
| C17 | Notion MCP and chirp-fix | S-9 |
| Additional setup | Create/connect databases, shared site mappings and Slack settings | S-1 |
| Cross-cutting | Privacy, performance, permissions and distribution | S-10–11 |

The composer has Project, Priority, Deadline and Assignee; no Owner field. Reported by is a People
property filled by Chirp. Failed-request bodies only are retained, with masking and no bodies on
checkout/account pages. These are settled requirements, not open questions.

Feasibility research is in [RESEARCH.md](RESEARCH.md) R3. The remaining technical validation is the
capture and video/upload spikes in BUILD. Exclusions and later ideas are in SPEC §1 and
[FEATURES.md](FEATURES.md); feasibility does not put an idea into the committed scope.
