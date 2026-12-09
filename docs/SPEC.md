# Chirp v2 spec

_Status: Product scope signed off by Axel, 2026-11-16. Version1.1 includes the Umer-approved transport amendment D28 (2026-12-09); no new Axel sign-off claimed. Owner: Umer._

This is the build contract for Chirp v2: what it does, and how we'll know each part is done. It turns
Axel's spec ("Chirp → Notion: data and agent spec", 2026-11-08) and the Figma file "BlueNest Bug
Reporter" into checkable requirements, with every decision since then applied (D9–D20 in
[DECISIONS.md](DECISIONS.md)).

- **IDs:**
  - `S-x.y` is a spec item.
  - `(A…)` points to Axel's original ask in [AXEL_REQUIREMENTS.md](AXEL_REQUIREMENTS.md).
  - `(D…)` points to the decision that shaped it.
- **"Done" means** every acceptance check under the item passes, in automated tests where possible,
  and on a real client site.
- **After sign-off this file is frozen.** Changes go in the change log at the bottom, dated, with
  Axel's OK. They aren't edited in silently.

---

## 1. Goal and scope

**Goal.** A teammate reviewing a client site files a complete bug report in under a minute, without
leaving the page. A developer or AI agent can fix the bug from the Notion card alone, most of the time
without asking the reporter anything.

**In scope for v2**
- An in-page popup like jam.dev, with screenshot and tab-video capture.
- Console, network (fetch/XHR), actions, environment, Shopify, picked element and DOM capture,
  **recording from the moment Chirp is opened**.
- One Notion page per chirp, with Axel's properties, body layout and attached files. It's sent by the
  Worker as the signed-in person.
- Slack notification, "Copy for agent", and the `chirp-fix` skill.

**Not in v2.** These are decided, so don't build them:

| Item | Status | Ref |
|---|---|---|
| DevTools device-emulation detection | Cut. Window size is recorded instead. | D10 |
| Always-on "before the click" buffer (all-sites permission) | Later, as an opt-in | D10 |
| Deep capture via `debugger` (full network log, event listeners) | Later, as an opt-in | D10 |
| Optional Shopify theme snippet | Later, as an opt-in, off by default | D12 |
| Real mobile devices | Not needed for now | D10 |
| Desktop / Mac app | Not building; the extension covers it | D10 |
| Voice transcript | Axel's own "v2 later" item | A3.13 |
| Shopify store alert system | Out of scope for this project | D5 |
| Desktop recording, recording links, AI summaries | Ideas only ([FEATURES.md](FEATURES.md)) | — |

---

## 2. Users and main flows

| Who | What they do |
|---|---|
| **Reporter** (QA, PM, designer, developer) | Opens Chirp on a client page, captures, annotates, fills a few fields, sends |
| **Developer or AI agent** | Opens the Notion card, reads errors, requests and timeline, downloads the files if needed, fixes, comments, moves to In review |
| **Admin** (Umer, initially) | Creates or connects the Bugs database, maps sites to projects, picks Slack channels |

**Reporter flow**
1. Open Chirp (toolbar icon or shortcut). The popup appears on the page, and capture starts.
2. Choose **Screenshot** or **Record video**. Reproduce the bug if needed.
3. Annotate, or trim the video.
4. Fill in the title (required), description, and fields: Project (defaulted), Priority, Deadline,
   Assignee.
5. Press **Create card** (⌘↵). The sent screen shows a link to the Notion page.

**Tip shown in the popup:** "Open Chirp, then reproduce the bug." Console logs and fetch/XHR requests
are recorded only from the moment Chirp is opened (D10).

---

## 3. Requirements and acceptance checks

### 3.1 Setup and settings

**S-1.1 Notion sign-in per person** (D11)
- [ ] "Connect to Notion" signs the person in with their own Notion account via the Worker. The
      Notion client secret and refresh token never exist in the extension. Direct delivery uses only
      request-memory personal access tokens in trusted background code (D28); logout blocks new
      permits, while an in-flight provider request may finish.
- [ ] After sign-in, Settings shows the connected workspace and the person's name.
- [ ] If the token has lapsed (30 days unused), the next send fails with "Reconnect to Notion" and
      keeps the draft. Reconnecting and pressing Retry sends it.

**S-1.2 Create the Bugs database** (D17, D18)
- [ ] Settings → **Create new** asks for a Notion page and creates an inline database there with
      exactly the schema in §4.
- [ ] The new database is selected automatically and passes the schema check (S-1.3) right away.

**S-1.3 Connect an existing database** (D17)
- [ ] Settings lists the databases the connection can see.
- [ ] Choosing one runs a schema check that lists any missing or wrong-type columns.
- [ ] **Add the missing columns** adds them in one action and re-checks.
- [ ] If Status lacks "Triage" or "In review", Chirp names the exact option to add by hand and
      blocks sending until fixed. D29 retains this safe manual flow; current Notion APIs can update
      Status options, but complete option-list replacement can remove existing choices.

**S-1.4 Site mapping, shared by the team** (D17, D19)
- [ ] An admin or any teammate can map a site (domain, optionally a path prefix) to a database, a
      project and a Slack channel.
- [ ] The mapping is stored on the Worker and is the same for every teammate. A change is visible to
      others within one minute.
- [ ] On an unmapped site, the composer asks for a database and project once, and offers to save the
      mapping.

**S-1.5 Slack setup** (D13)
- [ ] Each mapping has a Slack channel chosen from a dropdown listing the workspace's channels. It
      isn't typed.
- [ ] Posting is on by default for each mapping, and can be switched off there.

### 3.2 Opening Chirp and the popup

**S-2.1 Open on the page** (A2.1)
- [ ] The toolbar icon or keyboard shortcut opens the Chirp popup on top of the current page, not in
      a new tab.
- [ ] The popup's styles don't affect the page, and the page's styles don't affect the popup (shadow
      root or iframe). Checked on at least three client Shopify themes.
- [ ] Esc or the close button removes the popup and stops capture. Nothing is sent.

**S-2.2 Restricted pages** (D10)
- [ ] On `chirp://`-type pages, the Web Store and other extensions, Chirp shows "Chirp can't capture
      this page" as a system notification. Nothing breaks.

**S-2.3 Capture starts on open**
- [ ] Console, fetch/XHR and action capture begin when the popup opens, and end when the card is
      created or the popup closes.

### 3.3 Screenshot and annotation

**S-3.1 Screenshot modes**
- [ ] Region, visible area and full page, all carried over from v1, including correct crop on retina
      displays and at any zoom.

**S-3.2 Annotation tools** (A2.2)
- [ ] Color, select/move, pencil, rectangle, circle, arrow, line, text, blur, undo and redo.
- [ ] Blur is real pixelation that can't be reversed, as in v1.
- [ ] Undo and redo cover every change, including moves and crops.

**S-3.3 Output**
- [ ] The annotated image appears in the Notion body. The unannotated original is attached as
      `screenshot.png` (A6.4).

### 3.4 Video

**S-4.1 Tab recording** (A2.3, D10)
- [ ] Record video captures the current tab, with an optional microphone.
- [ ] A visible timer and stop button are shown, and recording continues across in-tab navigation.
- [ ] Console, network and actions keep being captured during the recording, on the same clock as the
      video (S-5.9).

**S-4.2 Trim**
- [ ] A filmstrip lets the reporter set start and end points.
- [ ] Trimmed-out time is excluded from the timeline. If re-encoding is too slow, trim points are
      saved with the chirp instead, and the agent callout says which range matters.

**S-4.3 Format and size** (D10)
- [ ] Saved as `recording.webm`, with correct duration metadata so the video is seekable in Notion.
- [ ] Videos over 20 MiB upload in 10 MiB parts directly to Notion, coordinated by the Worker (D28). A 200 MB recording sends
      successfully.

### 3.5 Captured data

**S-5.1 Page and environment** (A3.1, A3.2, D10)
- [ ] URL, title, referrer, capture time with timezone, browser and version, OS, window size
      (viewport width × height) and pixel ratio, and locale.

**S-5.2 Network speed** (A3.3)
- [ ] Connection type and approximate downlink and round-trip time, labeled "approximate".

**S-5.3 Custom logs** (A3.4)
- [ ] If the page sets `window.__chirp` (for example user ID, workspace ID or feature flags), its
      contents appear in the fact sheet and JSON.

**S-5.4 Console** (A3.5)
- [ ] Every console level, plus uncaught errors and unhandled promise rejections, with message,
      source file and line, and stack.

**S-5.5 Requests** (A3.6, D15)
- [ ] Every fetch and XHR: method, URL, status, timing, and request and response bodies **for failed
      requests only** (4xx, 5xx, network error).
- [ ] Before-the-click requests from the browser's Resource Timing list (URL, status where the browser
      exposes it, duration, no bodies) are added and marked "before Chirp opened". To confirm in the
      network spike.
- [ ] Body masking per S-10.

**S-5.6 Actions** (A3.7)
- [ ] Clicks (with a readable selector), typing (values masked), navigation and tab focus or blur.

**S-5.7 Shopify** (A3.10)
- [ ] On Shopify stores: theme name and version, template, and cart state (item count, line items,
      total) from `window.Shopify` and `/cart.js`.
- [ ] On non-Shopify sites, this section is omitted and nothing errors.

**S-5.8 Picked element** (A3.11, D10)
- [ ] A **Pick element** button lets the reporter click an element. Chirp records its selector, box,
      outerHTML with parents, and computed styles. Event listeners aren't included (deep capture,
      later).

**S-5.9 One clock** (A6.5)
- [ ] All events share one list ordered by `t`, in milliseconds from when capture started, so "click
      at 0:07" lines up with "error at 0:07.3" and the video frame.

**S-5.10 DOM snapshot** (A3.12)
- [ ] `page.html` is the main document at capture time, with styles resolved and secrets masked
      (S-10). Cross-origin iframes are marked as gaps rather than captured.

### 3.6 Composer (right panel)

**S-6.1 Fields** (A2.4–A2.6, A4, D17, D20)
- [ ] The header shows "Files to {database} · {project}", with **Change** to pick another database,
      then a project.
- [ ] Fields:
  - Title (required).
  - Description.
  - Project (required, defaulted from the site mapping).
  - Priority (default Medium).
  - Deadline (date).
  - Assignee (a Notion person, chosen from the workspace's people).
- [ ] There's no Owner field. Reported by is filled automatically (S-7.2).
- [ ] Only fields that exist and are editable in the chosen database are shown (A2.7).

**S-6.2 Attachments** (A2.5)
- [ ] A drop zone accepts extra images and files. They're listed with remove buttons and added to the
      body (§4.2).

**S-6.3 Slack toggle** (D13)
- [ ] "Post to #channel" is shown and on when the mapping has a channel. Switching it off skips Slack
      for this chirp only.

**S-6.4 Copy for agent** (A2.9)
- [ ] Copies a prompt with the Notion link (after sending), the summary line, errors and failed
      requests inline. It works pasted into any AI agent, without MCP.

**S-6.5 Create card** (A2.10, A2.11)
- [ ] The button and ⌘↵ send the chirp. A double press creates one card, not two.
- [ ] On any failure, the draft (media, annotations, fields, captured data) is kept and **Retry** is
      shown. Closing and reopening the popup on the same tab restores an unsent draft.

### 3.7 Notion card

**S-7.1 Properties** (A4)
- [ ] Every property in §4.1 is filled as specified. Status is set to Triage.

**S-7.2 Reported by** (D20)
- [ ] Filled with the signed-in person's Notion user, from their OAuth sign-in, never typed.

**S-7.3 Body** (A5)
- [ ] The blocks appear in the order and with the limits in §4.2.
- [ ] Each capped section's first line says what was cut, e.g. "Showing 20 of 212 requests. All
      requests in chirp-context.json."
- [ ] Long text is split into runs and never cut mid-line.

**S-7.4 Files** (A6)
- [ ] `chirp-context.json` (§5), `network.har.json` (valid HAR 1.2; it opens in Chrome DevTools after
      renaming to `.har`), `page.html`, and the original `screenshot.png` or `recording.webm`.

### 3.8 Sending (Worker)

**S-8.1 Order of operations** (A7)
1. Check for an existing page with this Chirp ID. If found, return it.
2. Upload files (multi-part above 20 MiB).
3. Create the page with properties and the first blocks (media, description, callout, summary, fact
   sheet), within one hour of upload.
4. Append the remaining blocks in batches of up to 100.
5. Post to Slack, if on.
6. Return the page URL.

- [ ] New direct reports call Notion from the extension background using the signed-in person’s
      request-memory access token (D28). The Worker owns OAuth/refresh secrets, primary permit
      checks, rate coordination and the global immutable/create ledger. Legacy frozen reports keep
      their pinned relay transport. A possible create is never reopened after a lost receipt.
- [ ] Rate limits are respected: requests are queued and `Retry-After` is honored on 429.
- [ ] **Retry safety:** a retry after any failure, including a 503 on create, never produces a
      second card for the same Chirp ID.
- [ ] A Slack failure never fails the chirp. The card is still created, and the sent screen notes
      "Slack post failed".

**S-8.2 Sent screen**
- [ ] Shows "Card created" with an **Open in Notion** link and **Copy for agent**.

### 3.9 Agents (A8, D16)

**S-9.1 Agent callout and Notion MCP**
- [ ] Every card has the grey callout in §4.2.
- [ ] Fetching the card with Notion MCP returns properties, description, fact sheet, errors, failed
      requests and timeline as readable markdown.

**S-9.2 `chirp-fix` skill**
- [ ] Lives in one shared BlueNest skills repo, installed once per developer.
- [ ] Given a Chirp link, an agent following it:
  1. reads the card;
  2. downloads `chirp-context.json` if needed;
  3. states the root cause in one sentence;
  4. makes the smallest fix and runs the tests;
  5. comments on the card (cause, change, files touched);
  6. sets Status to In review, never Done.

### 3.10 Privacy (D15)

**S-10.1 Masking, applied in the page before anything leaves it**
- [ ] Request and response bodies are kept only for failed requests.
- [ ] Fields that look like email, phone, address, password, token, or card number are replaced with
      `████` in bodies, typed values, `page.html` and the JSON.
- [ ] On checkout and account pages (Shopify `/checkout`, `/account` and equivalents), no bodies are
      kept at all.
- [ ] A test fixture page with known personal data produces a chirp containing none of it.

### 3.11 Quality and limits

**S-11.1 Speed**
- [ ] The popup opens in under 1 second.
- [ ] A screenshot chirp is created in under 15 seconds on a normal office connection.

**S-11.2 No harm to the page**
- [ ] With capture running, the client site behaves normally and has no visible slowdown (measured in
      the network spike on the heaviest client theme).

**S-11.3 Permissions** (D14)
- [ ] Only what v2 needs: `activeTab`, `scripting`, `storage`, `identity`, `offscreen`,
      `tabCapture`, `notifications`, and narrow host access to the Worker and `https://api.notion.com/*`. No all-sites access and no
      `debugger`.
- [ ] The Notion host grant is used only by trusted background code for direct delivery/discovery.
      No access token reaches content scripts, editor messages or persistent browser storage (D28).

**S-11.4 Distribution** (D14)
- [ ] A private Chrome Web Store listing for the BlueNest Google Workspace domain, with a beta
      listing for testers (D19).

---

## 4. Notion database and page layout

### 4.1 Properties (A4, D18, D20)

| Property | Type | Set by | Notes |
|---|---|---|---|
| Name | Title | Reporter | Required |
| Project | Select | Reporter, defaulted from the site mapping | Required |
| Priority | Select | Reporter | Low, Medium, High, Critical. Default Medium.  |
| Deadline | Date | Reporter | Optional |
| Assignee | People | Reporter | Optional |
| Status | Select (created by Chirp) | Chirp sets **Triage** | Triage, To do, In progress, In review, Done.  |
| Reported by | People | Chirp | The signed-in person (D20) |
| Page URL | URL | Chirp | Max 2,000 characters |
| Environment | Text | Chirp | e.g. "Chrome 142 · macOS 15.2 · 1780×1296" |
| Console errors | Number | Chirp | Count of error-level entries |
| Failed requests | Number | Chirp | Count of 4xx, 5xx and network failures |
| Chirp ID | Text | Chirp | Short unique ID, used to prevent duplicates |

### 4.2 Page body, top to bottom (A5)

1. **Media.** The annotated screenshot (image block) or recording (video block), then any dropped
   images and files.
2. **Description.** As written by the reporter.
3. **Agent callout** (grey): "For AI agents: read this page, then download chirp-context.json for the
   full logs. Fix, then comment on this page with the cause and the change."
4. **Summary line**, written by Chirp, not AI. Example: "2 console errors, 3 failed requests. Last
   action before capture: clicked button.product-form__submit at 0:07."
5. **Fact sheet**, a two-column table: URL, captured at (with timezone), browser, OS, window size and
   pixel ratio, network speed (approximate), locale, custom logs, Shopify theme and template.
6. **Errors** (toggle). One code block per error and warning, first 20, newest first.
7. **Failed requests** (toggle). Method, status, URL and duration, then masked bodies, each cut at
   4 KB. First 20.
8. **Timeline** (toggle). Actions, navigation, console and network merged in time order, one per line,
   typed values masked. Last 200 events.
9. **Element** (toggle, only if picked). Selector, box, outerHTML with parents, computed styles.
10. **Files** (heading). The attached files.

Toggles contain code blocks only, never deeper nesting.

---

## 5. `chirp-context.json`

Axel's shape (see [AXEL_REQUIREMENTS.md](AXEL_REQUIREMENTS.md) §A6.1), with these changes:
- **`environment.emulatedDevice` is removed** (D10). `environment.viewport` is the window size.
- **`chirp.reporter`** becomes `{ "name": "...", "notionUserId": "..." }` (D20).
- **`events[].kind: "request"`** gains `"beforeOpen": true` for Resource Timing entries (S-5.5).
  Their bodies are always empty.
- **`truncated`** also lists any sections capped in the page body.
- **`chirp.version`** is `2`, so agents can tell the format apart.

The JSON is the full record. The page body is a capped view of it.

---

## 6. Build order (summary)

This follows [WORKFLOW.md](WORKFLOW.md). The time budgets are limits: when one runs out, we cut scope
rather than extend.

| Step | Contents | Budget |
|---|---|---|
| Spikes | Video + multi-part upload via the Worker; fetch/XHR patching on the heaviest theme; Resource Timing coverage | 2–3 days |
| Phase 0 | WXT + TypeScript monorepo, CI, Playwright test that files a real chirp, staging Worker and test database | 1 week |
| Phase 1 | Popup, screenshot, composer, Settings (S-1), Worker send, Notion card with full schema. **Beta to testers.** | 2 weeks |
| Phase 2 | Console, requests, actions, Shopify, element, DOM, JSON/HAR, summary and fact sheet, privacy, Slack, Copy for agent | 2 weeks |
| Phase 3 | Video, trim, multi-part upload, `chirp-fix` skill | 2 weeks |
| Release | Production listing; v1 databases kept as an archive (D19) | — |

---

## 7. Assumptions (confirmed by Axel at sign-off, 2026-11-16)

1. **Priority options:** Low, Medium, High, Critical (same as v1 Severity).
2. **Status options:** Triage, To do, In progress, In review, Done.
3. **Screenshot modes:** region, visible area and full page all stay from v1.
4. **The element picker** is a button in the popup. It's not shown in the Figma file.
5. **Unsent drafts** survive closing and reopening the popup on the same tab.
6. **Direct delivery with a small coordination backend (D28).** Chrome background sends media/cards
   and discovers metadata directly; the Worker retains OAuth/refresh, permits, rate queue and global
   duplicate coordination. Provider access is request-memory only; no application/refresh secret in Chrome.

---

## 8. Sign-off

- [x] Axel: scope and acceptance checks agreed (date: 2026-11-16)
- [x] Umer: buildable as written (date: 2026-11-16)

## Change log

| Date | Version | Change | Agreed by |
|---|---|---|---|
| 2026-11-15 | 0.1 | First draft from Axel's spec, the Figma file and D9–D20 | — |
| 2026-11-16 | 1.0 | Signed off; the six assumptions in §7 confirmed as written | Axel, Umer |

| 2026-12-09 | 1.1 | D28: Umer approved direct delivery to stay on Free; request-memory access, backend refresh/ledger, narrow Notion host, pinned legacy retries. Product scope unchanged. | Umer; transport amendment not separately signed off by Axel |
