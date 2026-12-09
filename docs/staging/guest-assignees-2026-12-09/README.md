# Guest assignees and teammate setup

2026-12-09. S-6.1 person assignment, with Notion guest discovery bounded to the selected database.
Umer chose automated guest validation for now because the owned staging sources have no guests.

## Supported behavior

The normal picker loads workspace members. **Include database assignees** explicitly reads people
already in the selected source's Assignee property; further pages load on request. Existing guests
can therefore enter the normal picker without an invitation, broader access or a UUID input.
A guest not previously used in that database must first be assigned there in Notion. This is not a
complete guest directory, and returned person objects do not identify their membership role.

Discovery queries only the selected source, filters nonempty Assignee and requests that property
alone (no report titles, body, attachments or unrelated columns). Each row's property values are
paginated20 at a time, including values beyond the page-response25-person limit. Source-bound
cursors validate the source/page parent on continuation; malformed/moved/repeated cursors fail.
Partial users are resolved through Retrieve a user; bots are excluded. Results contain only ID/name.
No email or credential is exposed. Failures preserve choices and keep a retryable page cursor.

Known saved assignees are resolved when reopening, so a guest does not disappear merely because
List users excludes them. A removed user or bot is left unavailable while the picker still permits
clearing/replacing it; other transient lookup failures remain retryable. New direct sends validate
the exact selected user with Retrieve a user before uploading. That endpoint includes guests in the
connected workspace. Reporter remains pinned to the connected person, independently of Assignee.
Notion remains the final authority on writes; directory discovery does not grant page access.

Direct reports use this flow; existing frozen relay reports keep their previous delivery/validation.
No Worker deployment, new host/permission, migration, production change, billing or version/key change.
The UI helper is outside the existing composer reference. Static core layout/styles are unchanged.

## Validation

209 checks valid (39root/64extension/103Worker/3Chromium), types/builds pass. Guest tests simulate a
person absent from the member list: discovery, property/row pagination, moved-source/cursor rejection,
partial resolution, bot/access rejection before uploads, saved selection reopen and actual direct
card body retaining a separate reporter. These are automated provider fixtures, not a live guest pass.

A real retained-session read-only audit found11 members and no guests in Assignee across the4owned
staging sources; Umer chose automated guest validation for now. Initial audit driver failed to start
the lazy worker; opening the installed extension with its explicit load path fixed it without login.
Actual setup/mapping/capture/member assignment/send verification follows; no second-human claim.

## Figma

Fresh official design context: sessione5bc21eb-c609-4885-a782-962e907b2799, editor2:17532. The
strict1440×1024 current-source comparison is still failed:21,194 differing pixels; no masks, scaling
or tolerance. This compares the static composer demo, not the added saved-editor helper. No1:1
claim for either flow; helper has no source reference. [Strict report](pixel-report.json).

## API references (checked2026-12-09)

- [List users excludes guests](https://developers.notion.com/reference/get-users).
- [Retrieve user includes connected-workspace guests](https://developers.notion.com/reference/get-user).
- [Query only requested properties](https://developers.notion.com/reference/query-a-data-source).
- [People property and paginated property items](https://developers.notion.com/reference/page-property-values).
