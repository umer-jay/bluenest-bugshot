# Native transient field-loading recovery — 2026-12-10

One ordinary-network native in-page Pastael region capture and retained real staging login. The
bounded diagnostic replaces the third successful owned data-source schema GET response (editor
field loading, after preview/confirmation) with one503. It never reads/exports headers or response
bodies; it does not mutate Notion schema or simulate a real permission revocation. The real server
returned200; the503 is deliberately injected. No product code changes.

Expected: screenshot stays local, Create card stays disabled while fields unavailable, title edits
still persist. A native Retry loading fields revalidates from the provider, retains the same Chirp
ID/destination/image hashes and title, loads Assignee and enables Create card. Connection identity
must remain the same. This scenario deliberately ends with the unsent draft and no provider card/
upload: established sending evidence is separate. No new OAuth sign-in should be required.

## Actual result and driver correction

[Initial native evidence](initial-evidence.json) records one injected503 replacing an actual200
schema response. Create card remains disabled, title edits save, native Retry succeeds and keeps
the same report/destination/both image hashes/title. Deadline/Assignee load, Create card enables,
and the exact connection identity remains signed in. No media-upload/card-create requests appear
in its16 observed metadata requests, and no browser extension/site errors.

The initial driver then exits1: it used the sent screen's `Close Chirp` name in the editor. This is
retained as a real diagnostic failure, not rewritten as a successful complete run. Source confirms
editor's actual `Close editor` label, which the helper now uses.

[Bounded same-draft resumption](resume.json) opens only that exact owned unsent draft through its
trusted saved-editor link; no new capture/ID/card, no auth seeding/provider mutation. It verifies
saved title/image hashes/identity, clicks actual Close editor, observes Screenshot saved, reopens
and closes again. It passes with zero browser errors and no media/card requests. All37 other
report summaries stay unchanged during this resumption. The initial driver's final baseline
comparison was not reached; do not claim this37-report comparison spans the earlier fault run.
The unsent test draft is deliberately retained; browser is closed and private login kept.

![Actual unavailable-fields screen; edits saved and Create card disabled.](field-error.png)

![Actual recovered in-page fields before the driver's initial close-name error.](recovered.png)

Node syntax/whitespace checks and targeted native fault/resumption evidence pass as described.
No product changes, full-suite rerun or new live provider receipt is claimed. [Hostedf2a464e
full246 checks/dry-run](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48460044393) is green.
 No performance or real-outage
reliability claim, no deployment/grants/paid/production/version/collector change. Existing visual/
speed acceptance remains open. Retained staging profile/drafts must be preserved.
