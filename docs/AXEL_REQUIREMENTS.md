# Axel's requirements: Chirp v2

_Transcribed 2026-11-15 from Axel's spec, revision 10, dated 2026-11-08, and the Figma file._

This file is a faithful record of **what Axel asked for**, in his terms, with an ID on each item so
we can refer to it. Our own notes (feasibility, conflicts, questions) are kept apart in the **Our
notes** column and the last section, so you can always tell the ask from our opinion of it.
[REQUIREMENTS.md](REQUIREMENTS.md) Part B summarizes this; **this file is the source of truth for
Axel's asks.**

**Sources**
- Spec: "Chirp → Notion: data and agent spec" (Claude Doc, view only),
  https://claude.ai/artifact/SRq3NuxrxuoekWQ6qe7KHM. It's a live doc, so re-read it before building
  and update this file if it changed.
- Design: Figma "BlueNest Bug Reporter", file `wDPf3PQbym860jK1TwrA6s`. Screens: 2:17532
  (screenshot), 2:17667 (video and drop zone), 2:18903 (video and attachments).
- Slack #tools-and-ideas, 2026-11-09: "behave exactly like jam.dev".

**Our-notes key:** ✅ feasible · ⚠️ partial, or needs a decision · ❌ not feasible in an extension.
The detail behind each verdict is in [REQUIREMENTS.md](REQUIREMENTS.md) and [RESEARCH.md](RESEARCH.md) R3.

---

## A1. Core decision

| ID | Axel's requirement | Our notes |
|---|---|---|
| A1.1 | Every chirp becomes **one Notion page** holding everything Jam keeps on its own website, with **no separate log viewer** to build or host | ✅ |
| A1.2 | **Three layers, one reader each.** Database properties are for the team (boards, filters). The page body is for people and for agents via Notion MCP. Attached files are for agents. | ✅ |
| A1.3 | The page **body is capped** for readability. Anything cut is marked "full list in chirp-context.json". | ✅ |
| A1.4 | Agents read the page first and pull the files only when they need more | ✅ |

## A2. UI and composer (Figma + Slack)

| ID | Axel's requirement | Our notes |
|---|---|---|
| A2.1 | Behaves **exactly like jam.dev**: the capture shows as an **in-page popup**, not a new tab | ✅ shadow root or iframe |
| A2.2 | **Screenshot tools:** color, select, pencil, rectangle, circle, arrow, line, text, blur, undo, redo | ✅ v1 already has text, arrow, rectangle, blur, move and undo |
| A2.3 | **Video** recording with a **trim filmstrip** | ✅ recording. ⚠️ trim needs a re-encode. |
| A2.4 | **Right panel header:** "Files to Bugs in BlueNest" with a **Change** link to switch the destination | ✅ |
| A2.5 | **Right panel content:** title, description, attachments list, and a drop zone for extra files and images | ✅ |
| A2.6 | **Right panel fields:** Project\* (required), Priority, Deadline, For (becomes **Assignee**). The Figma's editable **Owner** field is replaced by Notion's automatic "Created by". | ⚠️ see Q1 |
| A2.7 | The composer **reads the database schema on load** and shows only the editable properties | ✅ v1 already reads the live schema |
| A2.8 | The **Project** field is defaulted from the current site. The site→project mapping lives in **Chirp settings**, not in Notion. | ✅ |
| A2.9 | **"Copy for agent"** button: copies a prompt with the Notion link plus the summary, errors and failed requests inline. Works in any agent, even without MCP. | ✅ |
| A2.10 | **"Create card ⌘↵"** button | ✅ |
| A2.11 | **If any send step fails,** the composer **keeps the draft** and shows **Retry** | ✅ |
| A2.12 | **On the Free plan,** warn in the composer that video needs a paid workspace | ✅ (moot: the workspace is paid, A8.1) |

## A3. What Chirp captures

Everything Jam shows in its Info, Console, Network and Actions tabs, plus four things Jam leaves out.

| ID | Data | Where it goes in Notion | Our notes |
|---|---|---|---|
| A3.1 | Page URL, timestamp, location | Properties and fact sheet | ✅ |
| A3.2 | Browser, OS, window size | Properties and fact sheet | ✅ |
| A3.3 | Network speed | Fact sheet | ⚠️ coarse only (`navigator.connection`, capped at about 10 Mbps) |
| A3.4 | Custom logs (user ID, workspace ID, feature flags) | Fact sheet, read from `window.__chirp` if the site sets it | ✅ |
| A3.5 | Console logs with level and stack | Errors and warnings in the body, all levels in the JSON | ✅ from the click onward. Logs from before the click need the buffer or `debugger`. |
| A3.6 | Network requests with status, timing, bodies | Failed and slow requests in the body, everything in the JSON and network log | ✅ fetch/XHR. ⚠️ documents, images and service-worker requests come without bodies unless we use `debugger`. |
| A3.7 | Clicks, typing, navigation, tab focus | Timeline in the body, everything in the JSON | ✅ with typed values masked |
| A3.8 | Annotated screenshot or video | Image or video block at the top | ✅ |
| A3.9 | **Emulated device** (DevTools device mode). *New vs Jam.* | Fact sheet | **Cut by Axel, 2026-11-15:** "we just need the size screen of the window we're reviewing". The viewport and pixel ratio are recorded instead. |
| A3.10 | **Shopify theme, template, cart state.** *New vs Jam.* | Fact sheet and JSON | ✅ `window.Shopify` and `/cart.js` |
| A3.11 | **Picked element:** selector, HTML, computed styles. *New vs Jam.* | Element section and JSON | ✅ ⚠️ event listeners are partial (A4.9) |
| A3.12 | **DOM snapshot.** *New vs Jam.* | `page.html` attached | ✅ ⚠️ cross-origin iframes and closed shadow roots are partial |
| A3.13 | Voice transcript, if the reporter talked while recording, in the JSON and body. **Marked "v2" by Axel.** | JSON and body | Later. Not in scope for the first release. |

## A4. Bugs database properties

"Keep the properties the team already uses and add read-only ones that Chirp fills."

| ID | Property | Notion type | Set by | Axel's notes | Our notes |
|---|---|---|---|---|---|
| A4.1 | Name | Title | Reporter | Required | ✅ |
| A4.2 | Project | Select | Reporter, defaulted from the site | Required | ✅ |
| A4.3 | Priority | Select | Reporter | Defaults to Medium | ✅ |
| A4.4 | Deadline | Date | Reporter | Optional | ✅ |
| A4.5 | Assignee | People | Reporter | Was "For" in the Figma | ✅ needs a Notion user list in the composer |
| A4.6 | Reported by | Created by | Notion, automatically | Replaces the editable Owner field | **Changed (D20):** a People property filled by Chirp with the signed-in person, not Notion's Created by |
| A4.7 | Status | Status | Chirp sets Triage | The team moves it afterwards | ✅ |
| A4.8 | Page URL | URL | Chirp | Capped at 2,000 characters by Notion | ✅ |
| A4.9 | Environment | Text | Chirp | e.g. "Chrome 142 · macOS 15.2 · 1780×1296" | ✅ |
| A4.10 | Console errors | Number | Chirp | Count of error-level entries | ✅ |
| A4.11 | Failed requests | Number | Chirp | Count of 4xx, 5xx and network failures | ✅ |
| A4.12 | Chirp ID | Text | Chirp | Short ID, used to avoid duplicate pages on retry | ✅ |

## A5. Page body, top to bottom

| ID | Block | Axel's requirement |
|---|---|---|
| A5.1 | **Media** | Annotated screenshot (image block) or recording (video block). Extra images and files the reporter dropped follow as image and file blocks. |
| A5.2 | **Description** | The reporter's text, as written |
| A5.3 | **Agent callout** | Grey callout: "For AI agents: read this page, then download chirp-context.json for the full logs. Fix, then comment on this page with the cause and the change." |
| A5.4 | **Summary line** | Written by Chirp, **not AI**. Example: "2 console errors, 3 failed requests. Last action before capture: clicked button.product-form__submit at 0:07." |
| A5.5 | **Fact sheet** | Two-column table: URL, captured at (with timezone), browser, OS, viewport and pixel ratio, emulated device, network speed, locale, custom logs, Shopify theme and template |
| A5.6 | **Errors** (toggle heading) | One code block per console error and warning: message, source file and line, stack. **First 20, newest first.** |
| A5.7 | **Failed requests** (toggle heading) | Per request: a line with method, status, URL and duration, then request and response bodies as JSON code blocks, **each cut at 4 KB**. **First 20.** |
| A5.8 | **Timeline** (toggle heading) | One code block merging actions, navigation, console and network in time order, one event per line, **typed values masked**. **Last 200 events.** |
| A5.9 | **Element** (toggle heading, only if picked) | Selector, box, outerHTML with parents, computed styles, event listeners |
| A5.10 | **Files** (heading) | File blocks for the attachments (A6) |
| A5.11 | **Cut markers** | Each toggle's first line says what was cut, e.g. "Showing 20 of 212 requests. All requests in chirp-context.json." |
| A5.12 | **Splitting long text** | Long logs are split into runs (up to 100 runs of 2,000 characters per code block), **never truncated mid-line** |
| A5.13 | **Nesting** | Toggles hold code blocks and nothing deeper (Notion allows 2 nesting levels per request) |

## A6. Attached files

| ID | File | Contents | Typical size |
|---|---|---|---|
| A6.1 | `chirp-context.json` | Everything, in the schema below. It's the agent's main source. | 50–500 KB |
| A6.2 | `network.har.json` | Standard HAR 1.2. It opens in Chrome DevTools after renaming to `.har`. Saved as `.json` because Notion won't accept `.har`. | 100 KB–2 MB |
| A6.3 | `page.html` | DOM snapshot at capture, with inline styles resolved and **secrets masked** | 100–500 KB |
| A6.4 | `screenshot.png` or `recording.mp4` | The unannotated original, beside the annotated copy in the body | 0.5–60 MB |

**Our notes on A6.4:** Chrome's MediaRecorder produces WebM natively, and MP4 support varies by
Chrome version. Notion accepts WebM. Recommend `recording.webm` (with a duration fix), or MP4 only
where `isTypeSupported` confirms it.

### `chirp-context.json` shape (A6.1, as specified)

```json
{
  "chirp": { "id": "8f3a", "version": 1, "capturedAt": "2026-11-07T21:14:03Z", "reporter": "Axel" },
  "report": { "title": "", "description": "", "project": "Poubel", "priority": "High" },
  "page": { "url": "", "title": "", "referrer": "" },
  "environment": {
    "browser": "Chrome 142.0.7444.59", "os": "macOS 15.2 (arm)",
    "viewport": { "width": 1780, "height": 1296, "dpr": 2 },
    "emulatedDevice": null, "locale": "en-GB", "timezone": "Europe/London",
    "network": { "type": "4g", "downlinkMbps": 10, "rttMs": 50 }
  },
  "customLogs": { "userId": "", "workspaceId": "", "featureFlags": {} },
  "shopify": { "theme": "Dawn", "themeVersion": "15.2.0", "template": "product", "cart": { "items": 0 } },
  "media": { "type": "video", "durationMs": 14000, "startedAt": "2026-11-07T21:13:49Z" },
  "element": { "selector": "", "box": {}, "outerHTML": "", "computedStyles": {}, "listeners": [] },
  "events": [
    { "t": 4100, "kind": "click", "target": "label[for=color-silver]" },
    { "t": 7300, "kind": "console", "level": "error", "message": "", "source": "product-form.js:131:27", "stack": "" },
    { "t": 7400, "kind": "request", "method": "POST", "url": "/cart/add.js", "status": 422, "durationMs": 97, "requestBody": "", "responseBody": "" }
  ],
  "truncated": { "events": false, "bodiesOverBytes": 51200 }
}
```

- **A6.5:** all events share **one list** with `t` in ms from the start of the recording or buffer.
  That single clock lines up "clicked at 0:07" with "error at 0:07.3" and the video frame.

## A7. Sending to Notion

The extension hands everything to the **BlueNest Worker, which owns the Notion token** and makes
about 10–15 Notion calls per chirp.

| ID | Step | Axel's requirement |
|---|---|---|
| A7.1 | Check for a duplicate | Query the Bugs database for the Chirp ID. If a page exists, return it. |
| A7.2 | Upload files | One file upload per file. Files over 20 MiB go in 10 MiB parts (multi-part mode, paid workspace only). |
| A7.3 | Create the page | Properties plus the first blocks (media, description, callout, summary, fact sheet), referencing uploads by ID. **Uploads must be attached within 1 hour** or Notion archives them. |
| A7.4 | Append the rest | Errors, failed requests, timeline, element and file blocks, in batches of up to 100 blocks |
| A7.5 | Report back | Return the page URL to the composer's sent screen, and **post to the project's Slack channel if that's on** |
| A7.6 | Rate limits | Queue requests and honour `Retry-After` on 429 (180 requests per minute on non-Business plans) |
| A7.7 | Retry safety | A 503 on create can mean the page was saved anyway, so a retry restarts at A7.1. That's why the Chirp ID matters. |

**Our notes:** ⚠️ the Worker owning the token conflicts with the per-user OAuth that's built now
(open decision 3 in [CONTEXT.md](CONTEXT.md)). Cloudflare limits apply: 100 MB request body on Free
and Pro, 128 MB memory, 50 subrequests on Free. So large videos should stream to Notion in parts,
not be buffered whole in the Worker.

## A8. Agents

| ID | Axel's requirement |
|---|---|
| A8.1 | Agents read chirps through **Notion's own MCP server**, so Chirp builds no MCP of its own. Notion MCP returns the page as markdown plus signed download links for its file blocks (up to 25 per call). |
| A8.2 | **One-time setup per developer:** `claude mcp add --transport http notion https://mcp.notion.com/mcp` (Cursor and Codex use the same URL). Each person signs in to Notion once. |
| A8.3 | **Agent flow:** fetch the page, then fix if that's enough. Otherwise download `chirp-context.json` (or `page.html` for markup bugs). Then comment with the cause and fix, and set Status to **In review**. |
| A8.4 | The **timeline replaces the video** for agents, since they can't watch video |
| A8.5 | **`chirp-fix` skill:** a short skill file. Steps: fetch the page, read the JSON if needed, state the root cause in one sentence, make the smallest fix, run tests, comment on the page, set In review, **never Done**. |

## A9. Decisions in Axel's spec

| ID | Item | State in the spec |
|---|---|---|
| A9.1 | Paid Notion workspace, so recordings can be uploaded in parts up to 5 GiB | **Decided: yes** |
| A9.2 | Project is a select, with the site→project mapping in Chirp settings | **Decided: yes** |
| A9.3 | Add the Chirp properties (Page URL, Environment, Console errors, Failed requests, Chirp ID) to the Bugs database | Open (to do) |
| A9.4 | **Request and response bodies.** Proposed: keep bodies only for failed requests, and mask email, phone, address, password, token and card fields. **Never keep bodies on checkout or account pages.** | Open |
| A9.5 | **Where the chirp-fix skill lives.** Proposed: once per developer, from a shared BlueNest skills repo. | Open |

---

## Our questions and concerns for Axel

**Answered 2026-11-15** (D10): Q2 (cut; record window size), Q3 (WebM OK), Q4 (from the click
first), Q6 (event listeners deferred to deep capture), Q8 (mobile not needed for now). Q1 was decided by Umer (D11): per-user Notion
sign-in, with the Worker sending as that person. The "Created by" test picks between Notion's Created
by field and an explicit People property. Q7 was decided by Umer (D13): channel picked from a dropdown per project, posting
on by default with a per-chirp toggle. Q5 was decided by Umer: the sixth property is **Reported by**, so the six are Page URL,
Environment, Console errors, Failed requests, Chirp ID and Reported by (A9.3). All Q1–Q8 are closed.

- **Q1. "Reported by = Created by" may show the bot, not the person.** If the Worker creates pages
  with a single BlueNest token (A7), Notion probably records the integration as the creator, so every
  card would say the same bot. We need a spike to confirm. If it does, the fixes are either
  per-user OAuth (what v1 has) or an explicit People property that Chirp fills from the signed-in
  user.
- **Q2. Emulated device (A3.9) can't be detected** by an extension. Cut it, or show "unknown"?
- **Q3. Video format (A6.4):** OK with `recording.webm` instead of `.mp4`?
- **Q4. Before-the-click data (A6.5 "or buffer").** v1 of Chirp would record from the click. An
  always-on buffer needs all-site permission (opt-in) and longer Web Store review. Is that acceptable
  for the first release?
- **Q5. Property count.** The spec text says "six read-only ones", but lists five (A9.3). Which is
  the sixth? Possibly Reported by.
- **Q6. Event listeners (A5.9)** need the `debugger` permission or page patching for full accuracy.
  OK to defer them to an opt-in deep capture mode?
- **Q7. Slack posting (A7.5):** which channel per project, and who sets it up? It's new scope for the
  Worker.
- **Q8. Mobile.** Testing on real phones isn't covered by the spec, and an extension can't do it.
  Is it needed?
