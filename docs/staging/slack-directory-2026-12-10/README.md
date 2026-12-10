# Slack channel discovery adapter — 2026-12-10

Preparation for S-1.5 only. `apps/worker/src/slack-directory.ts` is not imported by any route,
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

Next: authenticated disabled-by-default route, bind configured Notion workspace to Slack team,
and test denial before any provider call. Then prepare compatible mapping/UI integration before
requesting concrete staging-only activation approval. Actual posting remains Phase2. Never expose
Slack metadata to every arbitrary Notion OAuth workspace, or put a bot token in the extension.
