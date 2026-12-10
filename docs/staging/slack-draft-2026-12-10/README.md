# Durable per-report Slack preference preparation — 2026-12-10

An optional destination-bound Slack preference can now live in a saved draft and its editor view.
It is local metadata only: no property was added to the strict Notion send request, reserve/receipt
payload or immutable duplicate ledger. Existing drafts with no preference stay readable and do not
gain a channel automatically. Present metadata requires explicit enabled boolean and valid IDs/name/
destination. A mismatched destination or malformed preference refuses a write before erasing data.

`EDITOR_SLACK` permits only a boolean change for an existing snapshot. Existing identity, pinned
Chirp ID, revision, flow lock and frozen-send checks apply. It increments the shared editor revision,
keeps request/image/identity bytes unchanged, and survives reread. No arbitrary channel/team field
is accepted from the editor. Changing database/project clears the old channel; an identical selected
destination retains it. Frozen/failed/sent reports cannot change the preference for a retry.

## Verification

[Workspace types](types.txt)/[all unit checks](unit.txt)/[workspace build](build.txt) and [all22 native
cases](native.txt) pass:317 total (47root/109extension/139Worker/22native), native about1minute.
Six new unit cases cover roundtrip/off/no network/no image/request mutation, invalid injected fields,
no channel/stale/frozen refusal, old draft compatibility/bad metadata preservation, other person/
workspace refusal and clearing on destination change. Existing native reload/worker console, saved
editor/Retry, capture/privacy/recovery and Slack Settings cases all pass. No actual provider/CPU/
new Slack delivery receipt is claimed. Native contexts close through their existing finally paths.
A passing Close case does not explain the historical intermittent CI failure.

No capture path currently populates this new metadata, and composer checkbox is not wired yet.
No UI changed in this step, so no new screenshot is claimed; the prior actual [Settings screenshot](../slack-settings-ui-2026-12-10/slack-preference-saved.png)
remains the latest Slack UI evidence. This does not satisfy S-6.3 or live mapping acceptance.

Next negotiate optional Slack metadata on the existing shared-mapping GET, keeping old strict
clients/responses intact and inactive/older backends usable. Capture should pin the matching site's
snapshot without an extra Slack lookup on every screenshot (the15s speed gate is still failed).
Then wire the durable composer choice using this revisioned message. Actual posting remains Phase2;
no live permission/config/migration/deploy, collector or Figma reference change. Strict editor16,913
remains failed, not waived by these tests.
