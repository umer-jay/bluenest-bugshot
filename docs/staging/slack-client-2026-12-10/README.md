# Extension Slack setup client preparation — 2026-12-10

Checkpointc60d718. The client is now used by [explicit Settings actions](../slack-settings-actions-2026-12-10/README.md); the unimported bundle receipt below is historical.

`src/slack-setup.ts` prepares typed channel-page and shared mapping requests using only the existing
Worker host/Chirp session credential. No Slack bot token enters the extension. It is not imported by
UI/background routes; its error marker is absent from the built runtime. No host/permission/config
activation, staging migration, deployment or real API request occurred.

The client pins person/workspace and credential before request, after headers, and after response
JSON decoding. Disconnect/account switch or a new credential for the same person rejects late
responses rather than populating the picker. Directory pagination requires the expected team and a
bounded opaque cursor header; successful responses use strict shared schemas. Catalogs must match
Notion workspace and expected Slack team. Writes normalize strict input/default-on and reject
arbitrary credential/workspace fields. Existing mapping path/contract remains unchanged.

Stale409, rate-limit429, reconnect401, forbidden403 and disabled503 get fixed typed messages. A
validated Retry-After is available for explicit UI Retry; the adapter never retries automatically.
Raw response/transport errors are not displayed. No credentials, mappings or screenshot drafts are
persisted by this client. Display/UI and per-report toggle behavior remain unimplemented.

## Verification

[Workspace types](types.txt) pass. [Initial full unit run](unit.txt) passes47root/97extension/139Worker.
Two added boundary cases then bring [final extension suite](extension-final.txt) to99passing (11new
client cases total), including account/credential/disconnect during fetch and credential change
inside response-body decoding. Invalid cursor/team/schema, cross-workspace catalogs, strict writes,
no storage mutation, safe stale/rate/errors and malformed JSON/Retry-After are covered. [Workspace
build](build.txt) and [final extension build](build-final.txt) pass. No new native/full305-suite or
actual provider/CPU/UI acceptance claim. There is no new UI screenshot; previous actual evidence
remains in the case study.

The latest50b7799 hosted input-trace run48497760513 was still in progress when checked, so no new
failure trace/result is inferred. The earlier Close failure remains open. Next inspect completed
CI failure evidence if available, otherwise integrate this client with the design-backed setup UI
and authenticated handler. Scope approval is still required before live Slack activation; actual
posting remains Phase2. Strict Figma16,913 and full-flow speed targets remain failed.
