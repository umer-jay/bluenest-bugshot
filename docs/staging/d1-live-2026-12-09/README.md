# Deployed D1 reduction and retained-login verification — 2026-12-09

**Real session survives browser restarts; two real two-image receipts verified. CPU gate stays open.**
Worker source4e1ac6d is active as`7fba9d17-9896-467c-9776-b020ba33429d`. Settings readback matches;
rollback73e90a8f retained. [Deployment evidence](../d1-deployment-evidence.json).

## Stop repeating Google/Notion sign-in

Umer asked why each test needed sign-in. The helper previously created/deleted a fresh profile every
run. Routine checks now reuse a dedicated0700/gitignored Chrome profile at
`secrets/chirp-staging/browser-profile`, separate from everyday Chrome. No credentials are copied
into fixtures or Git. Explicit `CHIRP_FRESH_PROFILE=1` retains clean OAuth isolation.

After Umer signed in once, actual close/relaunch retained the real Chirp connection. The authenticated
proof capability returned200, and `connect` skipped OAuth. Another restart before the repeat report
again reused it without a login prompt. These are real stored sessions, not seeded identities or
provider mocks. Session expiry/revocation can still require sign-in; this is not permanent access.

The helper loads the same extension identity at startup and targets its own service worker. It
reads/exports only the current fixture tab's draft; it will preserve rather than overwrite an older
unfinished proof if a browser tab ID is reused. An unnecessary startup reload raced a stale SW target
and was removed. A direct auth/session GET403 was kept separate from valid proof-capability reuse;
no Worker origin check was loosened. The helper retains credentials on network/config failures and
requires visible mode for necessary new sign-in, instead of opening hidden OAuth.

A separate fresh-mode control has no stored connection/marker, makes0 API requests when headless
sign-in is refused, and deletes its temporary profile after stop. The saved profile remains. The
control confirms fresh isolation still works without making routine tests repeat authentication.

## Actual real reports

- [First headed report](https://app.notion.com/p/431d8c3ba71581ee9246e6913129e694): all tools,
  pixelation, nested crop, Undo/Redo and close/reopen, with the real retained connection.
  Annotated116,004 bytes/1584×1124; original91,442 bytes/2200×1560.
- [Repeat headless report after another restart](https://app.notion.com/p/431d8c3ba715812b962fd38efafafd92):
  actual Chromium extension and real provider/session, all tools/privacy/crop again. Annotated47,355
  bytes/792×562; original29,244 bytes/1100×780. Headless Chrome's actual capture dimensions differ
  from headed capture despite configured DPR2. Metadata follows captured pixels; nothing is upscaled.
- Independent query finds exactly1 row per successful Chirp ID. Reporter/priority/Chirp ID/context
  match saved requests. Both reports have distinct media file IDs and byte-exact downloaded PNGs.
  Privacy flags are true. This run checks output hashes/roles; source-mask geometry remains supported
  by the earlier [independent privacy proof](../DUAL-OUTPUT-LIVE.md).

![Actual first native editor, before the real headed send; session retained across restart.](first-editor.png)

![Actual headless native editor before the repeat send; real session/provider, not a synthetic response.](repeat-editor.png)

[Full sanitized evidence and hashes](evidence.json). Saved exports and actual downloads match:

| Output | First SHA256 | Repeat SHA256 |
|---|---|---|
| Annotated |`7c3cb9db438ad6a0ed6d90ff22282b4de2d084e18cb5d0270fc0f8af1371b205`|`7d16bbe516f7b6f0175c1ce8e245dc2fa5b93c609d4736ee63553d671180c832`|
| Original |`5bfde875b63d8e8d32076ebfe8810085a0f27adf929818fbabeaf690fcb6b136`|`9be2d441223b984f0c54f21730b88f49a0274f3103a51182d6fa13182d2ef347`|

## Interrupted headed attempt was blocked

Between those reports, a headed Move gesture lost pointer capture. [Pointer trace](interrupted-pointer-trace.json)
shows native zero-button moves at different coordinates interleaved with automated pressed-button moves.
Focus checks alone do not prevent that interference; the exact OS/browser source remains unconfirmed.
Product cancellation was preserved. The live send guard rejected the subsequent send attempt before
any upload or create; independent query finds0 rows for Chirp ID`2bc216cf94ba4d3dbbffc2dd465ec432`.
Its unfinished draft remains local. This is a failed gesture check, not an annotation pass.

Routine automated repeats can use headless Chrome to avoid desktop pointer/focus interference;
`CHIRP_HEADED=1` stays available for visible sign-in/UI review. No automatic retry or ignored
lost-capture event manufactured a success. The repeat used a separate fresh capture and its own ID.

## Runtime measurements and limits

| Real run | Annotated PUT CPU /wall | Original PUT CPU /wall | Send POST CPU /wall |
|---|---|---|---|
| First, headed |17ms /3670ms|12ms /2156ms|34ms /4903ms|
| Repeat, headless |11ms /1942ms|9ms /1790ms|24ms /4793ms|

All six events have outcome=ok and version7fba9d17. Role/run mapping follows sequential requests;
the provider redacts asset paths. Both sends exceed the recorded10-ms budget. Different mode/image
sizes, uncontrolled isolate state and the small sample prevent a causal performance comparison.
No demonstrated live CPU improvement or guaranteed cold/warm isolation.23ms startup is a separate
metric. No paid upgrade or budget waiver. Local query count reduction is verified, not a live budget pass.

The first run has1 baseline diagnostic ERR_ABORTED from cancelling the metadata probe response;
the helper now drains it. No new capture/send errors. Repeat has0 console/request errors. Initial
login/provider noise and the separate origin-policy probe were not image-send failures. The
staging-only IPv4 resolver diagnostic remains; general IPv6 acceptance is still open.

## Finished state

Owned browsers, fixture servers and live tail are stopped. The saved private test profile is
intentionally retained; the fresh-control temporary profile was deleted. All signed download URLs
and credentials stay private/ignored. Source121 checks/types/builds remain the prior valid build
verification. Helper-only changes pass syntax and real restart/retained-session/fresh-mode/receipt
checks; no extension/Worker runtime-source edit was made during this verification.

Repository and Notion case study updated with actual screenshots. Commit/push the checkpoint.
Next review CPU-budget feasibility before more small optimizations, alongside existing Figma1:1,
general fields/files/in-page and broader product gates. Normal native user cancellation behavior
must remain even when the automated headed pointer is interrupted.
