# Full-page fixed/sticky content captured once — 2026-12-09

The capture transaction temporarily returns sticky elements to their document flow and includes
viewport-fixed overlays in the first tile only. Later tiles hide the fixed subtree with opacity,
so a child cannot leak through with visibility:visible. Fixed content inside a transformed or
contained ancestor still scrolls naturally and is not suppressed as a viewport overlay.

Exact original inline styles and scroll restore after success, cancel and actual worker termination.
Unrelated site style mutations are preserved, including changes between later tile writes. No
persistent script, new permission, layout deletion or screenshot-pixel patching is introduced.
The watchdog owns restoration even if the service worker disappears. Visible/region modes retain
the page’s normal fixed/sticky appearance. Old v1 capture remains separate.

## Real Pastael result

![Actual delivered full-page screenshot after fixing repetitions.](full-page.png)

[Before](before-full-page.png) includes the identical logo patch at y64,1045,2069; the new native
image includes it only at y64. [Exact patch occurrence audit](logo-occurrences.json) scans every
possible y at the same x without tolerance. This is repetition evidence, not a masked Figma gate.
The sticky product image/gallery also no longer repeats; the natural column leaves its normal
blank lower space. Footer and all major sections remain. Animated photos/content differ across
timed captures; no whole-page dynamic equality claim.

Native toolbar capture on the real public product page produces1440×3972,3,348,536 bytes. Title,
fields and both saved image hashes survive an observed ServiceWorker.stopWorker/reopen. Source
scroll137 and exact root/body inline attributes restore; closing Chirp leaves the gallery clickable.
All27 earlier report summaries remain unchanged.0 extension errors;2 separate website errors.

Created [one staging card](https://app.notion.com/p/431d8c3ba715814bba21f9351dac5688).
[Independent provider query and downloads](verified.json) confirm exactly one card, correct fields/
URL and both complete3,348,536-byte screenshot files with matching SHA256. No duplicate resend.
[Actual reopened editor](editor.png), [source](source.png), [success](sent.png), [run summary](summary.json).

## Native checks

Full pnpm check passes238 checks:44 root,77 extension,103 Worker and14 native Chromium; types/builds
pass. Ten capture checks include exact independent native pixels with fixed/sticky/explicit-visible
children and transformed fixed descendants, gutter/DPI crops, page limits, success/cancel/worker-loss
restoration, and unrelated site edits during capture. The old implementation fails the new exact
fixed/sticky fixture; corrected output matches every RGBA byte. No tolerance or partial capture.
[Complete final check output](checks.txt).

This verifies this desktop storefront and bounded owned fixtures. It does not promise every dynamic,
closed-shadow, cross-origin-frame or infinite-scroll page. Existing size/scroll/geometry guards
still refuse unsupported changes; no clipping/downsampling/limit increase. No Shopify/theme/cart/
order writes, shared mapping, collector, deployment, paid/production/version/key/permission change.
Retained private login/drafts stay local; all owned test browsers close. Literal Figma parity is the
remaining user-prioritized blocker and has not been waived.
