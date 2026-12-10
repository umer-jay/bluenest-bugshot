# Hosted blob failure classification — 2026-12-10

The new failure-only artifact works. [Hostedd58bec0 run48472953051](https://github.com/umer-jay/bluenest-bugshot/actions/runs/48472953051)
fails the saved-editor errors assertion; [exact failure](hosted-failure.txt), [downloaded diagnostic](hosted-diagnostics.json).
The1,181,942-byte native-failure artifact identifies a GET **image** request to a **blob** URL with
ERR_FILE_NOT_FOUND; it is not a missing packaged file. Blob IDs stay redacted. The earlier preview
release invariant passes in that run, so that fix did not establish the full hosted root cause.
The separate local region pixel failure remains open, not rerun/masked by this investigation.

![Actual hosted failed-run end state; mocked Card created UI does not override the console failure.](hosted-end-state.png)

## More precise ownership evidence

Test-only extension-page instrumentation labels created blobs by small integers, Blob/File kind,
MIME/size and compiled-code callsite; it records releases, image assignments and image-error labels.
Original native URL methods/image setter still execute; no request/body/media mutation or error
suppression. Window events stream as allowlisted metadata to the native test recorder, so reloads
cannot erase the history. Document clocks distinguish reset labels; opaque blob IDs/contents,
filename, queries, credentials and external origins are not saved. Non-extension pages are not
instrumented. A local bridge-unavailable marker records a closing-document delivery loss rather
than creating a product exception. Existing console/error assertions remain strict.

[Three bounded initial proof probes](three-probes.txt) pass28.4s without reproducing the error.
After adding cross-document streaming, [one final modified-native run](final-native.txt) passes9.7s
and [workspace types](typecheck.txt) pass. [Actual final labeled record](local-labeled-diagnostics.json)
contains67 events across11 editor documents, with no revoked assignment/image error. Counts remain
248; this is not a new full248 run or evidence that the intermittent error is fixed. No blanket
retries/delays/timeout increases or production instrumentation are introduced.

Next inspect the updated hosted failure artifact if it recurs to correlate the failing image's
label with its creation/release callsite. Raw region reference/crop capture remains a follow-up;
no pixel tolerance/mask or semantic requirement changed. No retained profile/live Notion/card,
permission/deploy/paid/production/version/collector/Figma reference changes. Fresh fixtures cleaned.
