# Native bootstrap input readiness — 2026-12-10

[Hosted ca385dd failure](hosted.json): Close click returns, no DOM-click marker, session remains
at5s and host stays. [Full log](hosted-failure.txt)/[stages](hosted-diagnostics.json).
This narrows the observed failure to input/handler delivery, not a successful background close.
It does not by itself prove which focus/compositor condition consumed the click.

![Actual failed hosted frame; pixels alone do not establish input readiness.](hosted-stalled.png)

## Controlled regression and correction

The new test delays only the successful INPAGE_OPEN reply in the owned launch popup. The actual
background operation completes and the real in-page heading is visible, but launch.html remains
open. [Before correction](before.txt) fails: open resolves while that popup is still present.
[Controlled before diagnostic](controlled-before-diagnostics.json) retains the evidence.

The capture driver now waits for its own launch popup to disappear after the expected heading,
then brings the source tab forward before declaring ready. No arbitrary delay, click retry,
programmatic Close, assertion relaxation or application workaround. Error/refusal popup checks
still use raw trigger and keep their expected popup visible. The controlled test releases the
reply gate, confirms popup closure and verifies a real native Cancel removes the host/no draft.

[Workspace types](types.txt)/[all15 affected capture cases](native.txt) pass in45.8s, including
navigation, exact pixels/styles, identity, worker loss and tab switch. [After controlled markers](controlled-after-diagnostics.json),
[navigation click/session/removal markers](navigation-after-diagnostics.json) and cleanup retained.
Total255:44root/88extension/103Worker/20native; no new full255local run claimed for test-only change.
Latest runtime metadata step had full254local pass. Hosted confirmation now passes: [run48494294387 at4a85210](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48494294387), full255/types/build/dry-run. No universal claim that every historical close/region/cancel failure is resolved.

## Continuous work and publication

[Idle safety continuation](continuation.json) uses1minute minimum interval and no deadline; active
work does not pause for it. It replaces the old paced task; the separate noon-stop task stays off.
No guarantee of provider/app availability. Standing source/permission/billing/release limits remain.

The preceding metadata case’s inline Notion image update returned object_not_found for a freshly
uploaded file ID. Text/evidence publication then succeeded with a link to the real repository image;
no inline-image success is claimed. Whole-image download verification is still connector-blocked.

No production/app/permission/deployment/version/reference/paid/collector change. Retained login/
drafts untouched. Next inspect the new hosted result, then address the next concrete acceptance
blocker without rerunning successful receipts for coverage already established.
