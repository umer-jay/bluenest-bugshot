# Saved pending draft after same-tab navigation — 2026-12-10

Native reproduction found a real warning gap: the captured screenshot/request remained unchanged
when the same browser tab navigated, but a pending destination screen did not display the existing
original-source notice. The fully selected editor already displayed it. A tester could otherwise
interpret destination/mapping choices as belonging to the newly loaded page.

[Before regression failure](before.txt), [actual before screenshot](before.png). The native test
captures through the toolbar, leaves destination pending, navigates to a different path/query/hash,
reopens through the toolbar, and compares the entire saved request/image before expecting the notice.
It fails before the fix specifically because the warning is absent, not because capture was lost.

The fix reuses the existing notice/style in both pending destination and selected editor states;
no new reference/wording, capture/media mutation, mapping change or authorization behavior. Original
Figma/reference nodes are untouched; aligned reference metadata was read through official Figma MCP.
This is a navigation safety state outside the supplied normal-editor reference, not a strict visual
parity fix. Last measured aligned mismatch16,913 remains open; no new zero-pixel claim.

The regression also verifies notice absence on the original page, exact saved state after closing,
and notice absence again when returning to the captured URL. Provider routes are mocked and Notion
requests fail the fixture immediately. No live login/capture/card or customer site state is touched.
Fresh disposable browser/profile/server are removed in finally; retained staging profile untouched.

## Verification

[Full pnpm check log](check.txt) passes247 checks:44root +84extension +103Worker +16native,
plus typecheck/build. The new navigation test passes1.7s; the whole native suite passes51.6s.
This loads the rebuilt extension in a disposable native profile; no retained login needed.
The test fails before the fix and passes afterward with exact saved state equality, including PNG
bytes/request/source URL, both before/after closing and upon return to the original page.

![Actual native fixture after navigating: original-source notice is visible before destination choice.](after.png)

No product provider send or real client navigation is claimed. Notion requests are explicitly
forbidden by the fixture, and backend requests are mocked. No deployment or production package.
A new hosted result remains pending after push; prior full246 heads do not prove this247-check head.

No Worker deploy/new permission/paid/production/version/collector change. Speed acceptance unchanged.
