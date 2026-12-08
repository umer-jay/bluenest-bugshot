# P0-A — local workspace verified

_2026-12-08. Local acceptance verified; Phase 0 remains In progress._

**Later checkpoint:** [P0-B](BACKEND-FOUNDATION.md) adds local contracts/draft/auth-boundary tests
and pins Vitest5.0.4 for compatibility. The P0-A measurements/tool versions below are historical.

The new pnpm workspace builds alongside v1: `apps/extension` (WXT/Preact), `apps/worker` (module
Worker skeleton) and `packages/shared` (foundation constants only). The extension has a temporary
toolbar-popup preview with a **Check Chirp** button; it reaches its actual extension service worker.
This is not the final Figma in-page interface, a screenshot feature, an authenticated send or a release.

## Verified

| Check | Result |
|---|---|
| Initial clean dependency installation | Pass; exact direct versions and pnpm lockfile |
| Fresh scratch installation from lockfile | Pass; frozen/offline,202 packages reused, no downloads |
| Scratch and working-copy TypeScript checks | Pass; shared, extension, Worker and test/config tooling |
| Scratch and working-copy builds | Pass; extension16.87 kB and Worker446-byte module |
| Built-manifest Vitest checks | 2 pass; original key/version, MV3, no permissions/hosts/content scripts/external connections, explicit CSP |
| Real Chromium Playwright smoke | 1 pass; popup/worker round-trip, extension reload, old worker closes, replacement responds, no observed console/page errors |

The isolated test uses bundled Chrome for Testing159.0.8154.6 (Playwright chromium1255), a private
temporary profile and explicit unpacked loading. It opens the declared popup document directly;
it does not click Chrome's physical toolbar. The test removes its profile and closes the browser.
The normal team Chrome profile, v1 extension and production Worker were not changed.

The public key and release version are read from `bluenest-bugshot/manifest.json` when WXT builds;
the generated ID is `gmknjfdedebmobcefndohefichghmdfj` and version remains1.6.0. No private signing
key is copied. Current generated permissions and host access are both empty because no feature
requiring them has been introduced. Research-only recording grants are not carried into this build.

## Tested toolchain and commands

- Node26.12.1 on macOS arm64; pnpm10.23.0. `.node-version` records the tested Node version.
- WXT0.21.5, Preact11.3.0, Preact Vite preset2.10.6, Vite8.4.2, TypeScript5.9.3.
- Vitest5.1.2, Playwright1.65.2, esbuild0.27.0, Node types26.0.0.
- Root `typecheck`, `build`, `test` and `test:e2e` commands were each run successfully. `check`
  composes them in that order. The manifest tests and browser smoke require a preceding build.
- Clean frozen/offline install/type-check/build/manifest tests also passed in a fresh temporary
  workspace copied without node_modules, generated types or build outputs. That copy was removed.

[Onboarding](ONBOARDING.md#v2-foundation-development) contains executable setup commands.
Root package versions0.0.0 are private workspace metadata, not an extension release/version bump.
Only the already-used esbuild dependency build script is allowed by workspace installation policy.

## Harness failures and resolution

Initial smoke attempts exposed test setup issues: waiting for an idle worker before opening the
popup, a dangling replacement-worker waiter during cleanup, and navigation during extension reload.
Opening the popup first and observing worker lifecycle events made those stages explicit.

The decisive failure was `ERR_BLOCKED_BY_CLIENT` after reload. A separate diagnostic of the owned
profile showed the extension **DISABLED**, with `unsupportedDeveloperExtension:true`. Writing a
developer_mode preference file did not enable the actual Chrome profile setting. Enabling Developer
Mode through Chrome's own extensions-page configuration API, then checking it, fixed reload.
The final test passed in2.1s; earlier failed runs are not counted as passes. All diagnostic browsers
and scratch profiles were closed/removed. The unsafe-debugging switch exists only in the isolated
test launcher, not the extension manifest or normal browser configuration.

## What remains

P0-B implements real draft/send contracts, boundary validation/auth and actual workerd tests.
This Worker's health route and501 fallback are only bundled/type-checked here; no workerd execution,
auth/session, Notion call or runtime performance acceptance is claimed. No deployment configuration,
live binding, CI workflow, staging resource, new Bugs database or real-v2-send test exists yet.
P0-C and P0-D remain planned; [Phase0 plan](PHASE-0-PLAN.md) retains their completion gates.
Capture collector integration stays held by its separate Inconclusive result.

The Figma reference remains [BlueNest Bug Reporter](https://www.figma.com/design/wDPf3PQbym860jK1TwrA6s/BlueNest-Bug-Reporter?node-id=2-17532)
([recorded sources](AXEL_REQUIREMENTS.md)). Live design access could not be verified through the
current web tool. No design-fidelity claim is made for this temporary foundation screen.

Changes remain uncommitted; last local checkpoint16aa3a9, last pushed checkpointd02a9c3.
No permission addition, production edit, deployment, push, main update or frozen SPEC change.
