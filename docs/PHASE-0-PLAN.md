# Phase 0 — foundation plan

_2026-12-08. P0-A and P0-B local checks verified; P0-C prepared locally; GitHub/deployed staging and P0-D open. Phase0 remains In progress._

Build the v2 workspace alongside v1, then prove that the new extension can file one real screenshot
chirp through a staging Worker. The signed budget is **one week** ([SPEC §6](SPEC.md#6-build-order-summary));
this sequence is a proposed allocation, not a delivery-date commitment. If the budget runs out,
record what failed and propose a cut or budget decision; never relabel a mock as a live pass.

Sources of authority: [D21 and D22](DECISIONS.md), [BUILD](BUILD.md), [SPEC](SPEC.md).
This plan changes no requirement, extension identity, permission approval or release decision.

[P0-A implementation and evidence](FOUNDATION-RESULTS.md), [P0-B scope and evidence](BACKEND-FOUNDATION.md), [P0-C preparation](STAGING-PREP.md), [local OAuth/session evidence](AUTH-RESULTS.md). The remaining gates below still apply.

[P0-D path prepared locally](SCREENSHOT-PROOF.md); real capture/consent/staging-card gates below remain open.

## What research established

- [Large video/upload proof](../spikes/video-upload/LIVE-RESULTS.md) verifies recording, metadata
  repair and a real large Notion transfer. Its disk/Node driver and research credentials are not
  product implementations. Video integration remains Phase 3.
- [Capture result](../spikes/capture/REDESIGN-RESULTS.md) is Inconclusive. Foundation work can proceed
  without its fetch/XHR collector; collector integration and S-11.2 acceptance remain held.
- Existing OAuth and screenshot sends work in v1. Carry proven algorithms and API knowledge over
  deliberately, with tests; do not import v1's UI or extension-side Notion client into v2.

## Four deliverables, in dependency order

| Slice | Deliverable | Completion evidence | Depends on |
|---|---|---|---|
| P0-A | Local pnpm/WXT/TypeScript workspace | Clean install, type-check, build and unpacked-extension smoke pass; generated manifest reviewed | This plan |
| P0-B | Shared transport contracts and local Worker boundary | Invalid/unauthenticated sends refused; draft/error contracts tested in browser mocks and actual workerd | P0-A |
| P0-C | CI and isolated staging preparation | Credential-free PR checks pass in CI; staging config, database schema and deployment diff ready to review | P0-B |
| P0-D | Real screenshot chirp through staging | Playwright creates a real Notion card and independently verifies image, properties, ID and URL | P0-C, approved staging/access/host changes |

### P0-A — first implementation slice

Create only the settled structure: `apps/extension`, `apps/worker`, `packages/shared`, root pnpm
workspace/lockfile and common TypeScript settings. Use WXT + Preact for the extension and module
Workers for the backend. Choose compatible versions during bootstrap, record the Node/package-manager
versions and pin the tested dependency set. Do not copy the disposable spike's dependency cache.

The extension initially has a minimal action/UI and background entrypoint. No network collector,
recorder, full composer, settings migration or Notion sender is needed to prove the workspace.
Preserve the existing public manifest key and version through generated configuration; no private
signing key enters the repository and the release owner still owns version changes. Load development
builds only in an owned test profile. Review generated permissions/host access against v1; add none
for an unused later feature. Research-only tabCapture/offscreen approval is not production approval.

Implemented root commands: `pnpm typecheck`, `pnpm build`, `pnpm test`, `pnpm test:e2e`.
These commands are verified locally; see [setup](ONBOARDING.md#v2-foundation-development). P0-A is complete when
a clean install/build works, the extension loads, its action responds, its service-worker console
is clean and a generated-manifest check confirms identity/version/permission constraints. It does
not claim a working capture or send. Leave `bluenest-bugshot/` and the deployed `worker/` unchanged.

### P0-B — contracts and local tests

Keep shared TypeScript types plus runtime validation at extension/Worker boundaries. Start with the
minimum screenshot draft, stable Chirp ID, destination, media metadata, send states and readable
error codes needed by P0-D. Link fields to SPEC §4/§5; do not invent a second full context schema.
Flow/draft state belongs in extension storage, not service-worker globals. Tests should verify
malformed input, denied auth, preservation of a failed-send draft and relevant carried-over crop
math. Broader annotation/capture coverage belongs to the later slices that implement it.

Proposed v2 authentication direction: a Worker-issued opaque per-install session credential maps
to server-held OAuth state; expose connection status, not a Notion access-token endpoint, to v2.
Specify session issuance, validation, expiry and reconnect behavior before live sends. Reusing v1's
public `/token` endpoint or research upload capability is not the v2 auth implementation. No auth
change is made by this plan; implement and test it in isolation before enabling P0-D.

Run extension/shared tests with Vitest and WXT's browser mocks, and Worker tests inside workerd.
Reject unauthenticated/invalid requests before side effects. Use explicit fake upstreams for local
tests, separate from the credentialed suite. Do not claim S-8.1 retry safety until its durable
reconciliation/concurrency behavior is implemented and tested, including ambiguous create outcomes.

### P0-C — CI and staging, prepared before approval

PR CI installs from the frozen lockfile, type-checks, tests, builds and runs an isolated persistent-
Chromium smoke test. It must work without Cloudflare/Notion secrets. A skipped credentialed suite
is reported as **not run**, not as a passing real-send test. No deploy or store submission on PRs.

Prepare a separate staging Worker and bindings, with local/staging/production configuration clearly
separated. Never reuse production token storage, site mappings or resource IDs for staging. Keep the
current OAuth Worker live while the new backend is tested. Prepare a dedicated Bugs test database
with SPEC §4's exact schema; the older QA Pipeline/test database is not the new Bugs database.

Prepare the concrete deployment/manifest diff, proposed staging resource names, callback/origin
configuration and required secret names before requesting deployment or new-host approval. The
existing public extension identity stays unchanged. Do not request secrets in chat or provision
production resources as a shortcut. A gated manual staging/live-test workflow can follow only after
the specific environment and changes are authorized. Database setup alone does not authorize deploys.

### P0-D — one real chirp, not the whole Phase 1 product

Use an owned synthetic fixture and the **new** unpacked extension in Playwright's persistent
Chromium context. Through a narrow test sender, capture an actual visible screenshot and send it
through the authenticated staging Worker to the dedicated Bugs test database. This developer test
surface is not the final popup/composer. It must use the real capture/transport/formatter path;
seeding a page from Node or calling the existing v1 extension does not satisfy this check.

Independently fetch the saved Notion page and check the image bytes, one intended card for the run's
Chirp ID, required property names/types and values, signed-in person's Reported by People value,
the selected Project, Medium Priority, Triage Status, URL/environment and applicable §4.2 body blocks.
Keep empty captured sections truthful; no fabricated console/network evidence. Return and verify
the real page URL. Use a screenshot fixture with no visible personal data; seed synthetic personal-data markers in
input/context fields and verify none appear in the serialized outbound payload.

Keep CI artifacts redacted: no raw tokens, install/session credentials, signed URLs or private
browser profiles. Label staging test cards and retain the proof link; do not delete unrelated cards.
Record fresh consent/reconnect and retry cases separately when verified. One successful send is
not full S-1/S-8 acceptance, a migration test, a latency pass or permission to distribute v2.

## Exit and handoff

Phase 0 is complete only when all four deliverables have recorded evidence, relevant checks pass
in CI, staging is actually deployed under approval, the dedicated database exists and the real
chirp test passes. A build, local fake or earlier research video cannot substitute for P0-D.
Record failures and unmet approvals/access explicitly. Keep Phase 0 incomplete if any gate remains.

Then begin Phase 1's screenshot/composer/settings work using the
[Figma implementation handoff](design/README.md#implementation-handoff-after-preview-review). Review the
shared in-page shell/composer early; video controls join that shell in Phase 3. P0-C/D remain the
next foundation steps; recovered previews do not change their completion gates. Carry capture's open acceptance forward
without integrating its collector. Each implementation slice gets its own claim and small diff;
update BUILD/HANDOFF/DEVLOG and onboarding as executable commands become real. Commit/push only
when authorized. The one-week budget is a checkpoint for a scope decision, not permission to
silently drop staging, the real-send check or privacy requirements.

## Tooling checks made while planning

Checked official documentation on2026-12-08; package versions remain to be tested in P0-A:

- [WXT unit tests](https://wxt.dev/guide/essentials/unit-testing): its Vitest plugin supplies WXT
  integration/browser mocks; keep tests separate from proof that Chrome APIs really work.
- [WXT frontend integration](https://wxt.dev/guide/essentials/frontend-frameworks): use Preact through
  the appropriate Vite integration, rather than selecting a React starter by habit.
- [Playwright extensions](https://playwright.dev/docs/chrome-extensions): use bundled Chromium and
  a persistent test profile. Do not depend on the user's normal Chrome profile or Chrome's removed
  command-line sideload flags.
- [Cloudflare Vitest](https://developers.cloudflare.com/workers/testing/vitest-integration/): current
  `@cloudflare/vitest-plugin` runs tests in local workerd. Pin a compatible Vitest/plugin set; do not
  copy an old pool configuration or treat Node mocks as the Worker runtime.

Original planning-only validation covered specification traceability, links and consistency.
P0-A has since implemented the local foundation; [results](FOUNDATION-RESULTS.md) records the checks.
No staging resources or Worker deployment have been introduced.
