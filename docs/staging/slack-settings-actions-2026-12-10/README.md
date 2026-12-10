# Authenticated Slack Settings actions — 2026-12-10

The prepared Slack client now connects to the existing exact-Settings-sender background route via
three strict actions: channel page, mapping catalog and mapping selection write. Every action pins
the expected Notion person/workspace; channel pagination and mapping operations also pin Slack team.
A late account change refuses the reply. Slack errors expose only fixed safe text/code and bounded
retry seconds, without provider bodies/tokens. Slack-only actions do not request Notion access tokens
or inspect Notion schema. No UI button invokes them yet and Settings startup remains quiet.

[Workspace types](types.txt), [103 extension checks](unit.txt), [extension build](build.txt) pass.
Four new unit cases cover action routing/no Notion request, missing/stale/invalid identities or
messages, safe429/no storage change and late account switch. [Actual Chromium test](native.txt)
passes1.3s/1.6s total: only the exact Settings page invokes requests through the real worker; the
popup page cannot. Startup makes zero Slack requests, replies contain no credential, and there are
zero console/page errors. [Native request receipt](slack-settings.json). Disposable browser/profile
closed/removed. No full310-suite or real Slack/Notion receipt/Free CPU proof is claimed.

![Actual native Settings; no Slack controls have been added yet.](settings.png)

## Design reference and limits

Official Figma sessiona6bb0942-125b-4aac-8d90-45ce60c0899b read Page1 metadata and high-fidelity
button44:104 with the resource figma-design-to-code skill. [Exact source IDs](figma-source.json).
Page1 has original2:17532/2:17667/2:18903 and approved aligned44:14; no Settings/Slack setup frame.
No Figma node, static asset or Settings/editor CSS changed. This is a functional backend/message
integration, not Settings pixel-parity proof. Existing editor strict difference16,913 remains failed.
Reuse this Figma session for the same ongoing setup work; do not create another solely for a turn.

Hosted50b7799 run48497760513 completed successfully; it does not resolve the earlier intermittent
Close failure. Its new input probes now upload on a real failure. Next setup controls/dropdown and
mapping defaults using existing functional Settings styles, keeping the absent reference explicit;
then per-report toggle, actual activation review and live checks. Do not invent a Settings1:1 pass.

No real Slack/API traffic, new permission, live config/secret, staging migration/deployment, customer
profile/draft change, version/main/release or collector change. Worker configuration still lacks
Slack activation; apply migration0006 before any actual mapping use. Slack posting remains Phase2.
