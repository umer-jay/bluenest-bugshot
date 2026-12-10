# Public-channel Slack activation review — 2026-12-10

**Prepared only. No app, scope, token, environment or deployment has been changed.**
The live directory is the remaining Phase1 integration gate for the implemented Settings dropdown,
site default and captured local toggle. Production/team extension, paid plans and Phase2 posting
remain outside this proposal. The proposal is deliberately limited to public-channel metadata;
private-channel support is not implemented or silently accepted as complete S-1.5 scope.

## Exact approval scope

[Importable app manifest](app-manifest.json): a dedicated internal “Chirp staging directory” bot
installed only in the approved BlueNest Slack workspace, with exactly **channels:read** as a bot
scope. No user scopes, message history, private-channel/DM scopes, chat posting, incoming webhooks,
event subscriptions, Socket Mode or org-wide deployment. Do not reuse the assistant connector's
credentials or a broad existing production bot. [Slack manifest fields](https://docs.slack.dev/reference/app-manifest/)
support the prepared bot/OAuth settings; local JSON/policy checks pass, but Slack app import or
apps.manifest.validate has not been exercised without approval/credentials.

Slack describes channels:read as public-channel basic information and lists compatible metadata
methods. It also permits other public-channel reads beyond names; Chirp's adapter calls only the
three methods below and projects channel ID/name into the picker. [Scope definition](https://docs.slack.dev/reference/scopes/channels.read/).

| Existing adapter call | Purpose | Requested authorization |
|---|---|---|
| auth.test | Verify bot and pinned workspace before each directory/info operation | No additional scope ([reference](https://docs.slack.dev/reference/methods/auth.test/)) |
| conversations.list | Up to100public, nonarchived channels/page, explicit pagination | channels:read ([reference](https://docs.slack.dev/reference/methods/conversations.list/)) |
| conversations.info | Fresh canonical selected public channel and team before save | channels:read ([reference](https://docs.slack.dev/reference/methods/conversations.info/)) |

The primary Chirp session must belong to the configured Notion workspace. **Any authorized Chirp
session in that bound Notion workspace can request this shared public-channel directory; there is
no per-person Slack membership proof.** Review this actual access boundary, not a claim that Notion
and Slack membership are equivalent. Channel names are returned; topics/purposes/provider extras
are not persisted in the client contract. No Slack messages are read or posted by these routes.

## Closed configuration and target

[Review plan JSON](activation-plan.json) is **not a Wrangler config** and must not replace the company
config. Its disabled flag and empty team ID intentionally cannot activate the directory. Bot value
is absent. After explicit approval, request the token through the private secret card/file flow,
never chat, Git or command output. Verify expected team ID against the approved workspace's app
installation; do not merely trust whichever workspace a supplied token reports.

Target only chirp-v2-staging in account5ece423fd08e9afa3c6641223740cd57; Notion workspace
d6caf3b2-2c7d-453e-a7b3-091050cda9ac. Existing D1/migration0006 is already present. No Chrome
permission, Worker code, billing upgrade, customer mapping or production target is proposed.
The [last disabled rollout](../slack-rollout-2026-12-10/README.md) is version6b4f1c49-e455-4f79-b5fb-294294caa375;
re-read live target/settings/version before any later activation rather than assume unchanged state.

## After approval, bounded execution

1. Install the exact app manifest in the approved workspace, with only the reviewed bot scope.
   Stop on unexpected scopes/admin requirements; do not grant more. Obtain the bot token privately.
2. Check auth.test bot identity/team, public directory and selected-channel info through the existing
   adapter. Keep token/raw provider responses out of logs/evidence. Pin independently verified team.
3. Re-run relevant checks; verify company account/script/D1/settings and retain active rollback.
   Store only SLACK_BOT_TOKEN as a staging Worker secret; stage the Notion/team binding while flag0.
   Enable flag1 atomically with the reviewed complete binding, preserving all unrelated config.
4. Read back whitelisted settings, perform real Settings load/pagination/error/default/save checks.
   Use one unique owned localhost path mapping, not a customer mapping. Native capture must save
   the channel/default, toggle locally and preserve it across worker restart. Posting stays unavailable.
5. Verify other mappings/drafts remain unchanged; remove only the exact owned test mapping revision.
   Check sampled Free CPU using established observability; response wall time is not CPU. Disable
   directory again on CPU/error/binding failures. No general10ms/latency/Slack acceptance guarantee.

Existing request limits remain10s combined deadline/256KiBprovider body, no automatic retry, strict
team/workspace/identity checks, primary revocation/CAS and stale-selection protection. This review
is not a new live Slack result or an independent audit of every private-channel/workspace policy.

## Disable/rollback

Set SLACK_DIRECTORY_ENABLED0 first, preserving drafts, mappings and unrelated bindings. Use the
fresh pre-activation Worker version for rollback if needed; current6b4f1c49 is the last known disabled
baseline, not a promise it is still active later. Remove only the newly introduced staging bot secret
if reverting fully; coordinate revocation/removal of the newly installed app through its owner.
Do not drop migration0006, purge mappings or delete customer/provider data.

## Why approval is required

[AGENTS.md](../../../AGENTS.md) requires explicit approval to “add permissions.” Current continuous
run also forbids new grants. Routine staging deploy permission does not approve a new Slack OAuth
scope. Review artifacts are ready so approval can be the final prerequisite to the actual grant.

[Actual deployed unavailable-state screenshot](../slack-rollout-2026-12-10/slack-disabled.png) is prior
readback evidence, not a newly fabricated live activation screenshot. No scope/install/secret/
activation/paid/production change has occurred in preparing this review.
