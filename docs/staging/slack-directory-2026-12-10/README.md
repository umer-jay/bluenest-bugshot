# Slack channel discovery adapter — 2026-12-10

Adapter checkpoint ef03887, preparation for S-1.5 only. `apps/worker/src/slack-directory.ts` is not imported by any route,
configuration or UI. Build output confirms its error marker is absent. No Slack request, secret,
new grant, schema migration or deployment occurred. This does not complete Slack setup/toggle.

The adapter authenticates a bot against an expected Slack team before listing one page of public,
unarchived channels. It passes an opaque bounded cursor, preserves an empty page's continuation,
and returns only team ID/channel ID/name/next cursor. No topics, member lists or messages are read.
The token stays in the Authorization header/closure. One ten-second deadline covers both calls;
response size is capped at256KiB. Provider, network and validation failures return fixed errors;
HTTP429 carries a validated Retry-After value without retrying.

[Check receipt](checks.json): Worker types/build and all111 Worker checks pass (9files,2.84s),
including8 new adapter cases. Cases cover team mismatch/non-bot refusal before discovery, picker
projection/request policy, empty-page cursor, invalid configuration without calls, rate-limit/no
retry/error sanitization, malformed/oversized/non-JSON data and aborting a stalled request. All
provider calls are mock responses. No new full-suite, live Slack, CPU or browser acceptance claim.

Official API references: [auth.test](https://docs.slack.dev/reference/methods/auth.test/) supplies
team/bot identity; [conversations.list](https://docs.slack.dev/reference/methods/conversations.list/)
supplies cursor pages; [channels:read](https://docs.slack.dev/reference/scopes/channels.read/) is the
public-channel metadata permission. Existing requirements D13 mention it; activation still requires
explicit approval under AGENTS.md. No private-channel grant or posting permission is added here.

Following adapter checkpoint: authenticated disabled-by-default route, bind configured Notion workspace to Slack team,
and test denial before any provider call. Then prepare compatible mapping/UI integration before
requesting concrete staging-only activation approval. Actual posting remains Phase2. Never expose
Slack metadata to every arbitrary Notion OAuth workspace, or put a bot token in the extension.

## Authenticated route preparation (following ef03887)

`GET /v1/slack/channels` now imports the adapter, but is disabled unless all four optional Worker
bindings are provided: `SLACK_DIRECTORY_ENABLED=1`, `SLACK_NOTION_WORKSPACE_ID`, `SLACK_TEAM_ID`,
and `SLACK_BOT_TOKEN` (future Wrangler secret only). None was added to a configuration or deployed.
The prior bundle-absence receipt is the adapter-only checkpoint, not this imported route's build.

Existing primary D1 session/origin authentication runs first. An active session in a different
Notion workspace receives403 before contacting Slack; incomplete/disabled setup receives503.
Only GET is accepted, no query string, cursor via existing bounded X-Chirp-Cursor header. Success
uses no-store/CORS policy and only safe picker metadata. HTTP429 carries bounded retry information;
fixed failure messages do not disclose Slack identity, raw body or credentials. No automatic retries.

[Route receipt](route-checks.json): full workspace types, Worker build and all118 Worker tests pass
(10files,2.82s). Seven new real-D1/mocked-provider cases cover missing/revoked sessions, disabled/
incomplete configuration, mismatched Notion workspace, origin/method/query/cursor denials before
network, safe success/native GET,429 propagation, Slack-team mismatch and readonly CORS. The initial
[test-helper type failure](route-types-initial.txt) is retained and corrected; no acceptance waiver.
No native-browser/live-Slack/Free-CPU/full270-suite acceptance claimed for this preparation.

Remaining: version-compatible channel/mapping contracts and UI integration; private-channel scope
is not included in this public-only preparation. Approval is still needed before any real Slack
scope/secret/config activation. Actual Slack delivery stays Phase2 and cannot block Notion send.
