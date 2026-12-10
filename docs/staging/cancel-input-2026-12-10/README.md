# Native full-page cancellation input diagnostics — 2026-12-10

[Hosted run48503786533](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48503786533)
failed the existing cancel-preserves-site-style case. [Raw failure](hosted-failure.txt): after native
coordinate click, scrollY remains0 instead of exceeding500 within5s.22other native cases, types,
build and units passed. [Hosted stage receipt](hosted-diagnostics.json) records source-front/popup
closure before click; no console/page/network error. The final actual screenshot still shows the
picker. These observations do not prove whether input missed, geometry moved or capture rejected.

![Actual failed hosted fixture, still showing the picker.](hosted-picker.png)

Extended the existing credential-free input probe to this exact case. Records source focus/scroll/
font status; target geometry/hit/disabled; trusted pointer/mouse/click delivery and whether the target
button was in the composed path. Geometry/font status at input time distinguishes movement from
missing events. Failure-only trace records native mouse action and input point without screenshots
or source archive. Old Close probe retains its trace path and also gains these bounded fields.
No application code, retries, sleeps, click substitution or acceptance assertion changes.

[Workspace typecheck](types.txt) and [both affected native cases](native.txt) pass6.7s. The [successful
local input](local-input.json) has trusted pointerdown/up/click on the exact Full page target, with
stable geometry and loaded fonts; cancellation retains the site's changed styles and no partial
report. [Local diagnostics](local-diagnostics.json) retain cleanup. This is not a recurrence/root-
cause fix or a whole-suite claim. Added instrumentation can affect timing; a green run does not
waive the historical failure.

A temporary throw immediately after native mouseClick exercised failure export once. [Receipt](controlled-export.json)
confirms trace/input point, screenshots disabled and browser/server closure; [expected failure log](controlled-export.txt).
The throw is removed. Raw ZIP stays in ignored test-results, where current CI uploads failure
artifacts for1day; it contains only the synthetic fixture. Next real recurrence should distinguish
trusted input delivery/layout from capture state. Do not rerun until green or weaken scroll/style/
no-partial-draft assertions. Strict Figma16,913, speed and other acceptance gates remain unchanged.
