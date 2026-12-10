# Second client storefront: Poubel popup isolation — 2026-12-10

Client provenance is confirmed by connected BlueNest QA records and the public [agency case study](https://www.bluenestfashion.com/poubel).
The [actual public product](https://poubel.com/products/evil-eye-charm-silver) returns200, exposes
Shopify main-theme metadata and loads in ordinary native Chromium. No admin/Shopify API access,
password bypass, new permissions, checkout/cart/wishlist/input submission or storefront code edits.

[Raw native evidence](evidence.json): frame363ms/picker373ms from toolbar action. Before/during/after
sampled body/h1/main/header computed styles, scroll and original html/body style attributes compare
unchanged. Closed Shadow DOM contains the isolated extension iframe; no direct Chirp iframe in the
page's light DOM, bundled Chirp Inter Tight font retained. Native Cancel removes host/session and
public Product Details summary still toggles. No capture API calls or staging/Notion requests;
43existing full-record/Blob draft digests unchanged, retained login reused/reloaded, browser closed.

![Actual native picker on Poubel's public product.](popup.png)

![Actual source after closing Chirp and toggling its harmless product details.](after-close.png)

Page snapshot:6,134DOM elements,128script tags,67stylesheets,286resource entries,3,825px totalheight.
These describe this page/time, not a normative heavy-theme label, baseline slowdown comparison or
resource-byte/CPU benchmark. No extension-origin errors identified; one site/unattributed page error
was counted without raw message/phase, so its cause and relation to the popup are not established.
No error-free-site/general no-slowdown acceptance claim. Future runs should retain safe error phase
metadata rather than assume ownership from the source URL alone.

This is second actual client storefront popup evidence alongside Pastael, **not** a Poubel image/
annotation/card receipt or the complete three-theme gate. Public Picante candidate is password-gated
and not counted. Lexxola is identified in the public agency portfolio as a next candidate, untested.
Strict Figma16,913, collectorOFF, wider performance/input-history/live Slack/beta/release gates stay.
Only the reusable QA driver/docs are added; no product/Worker/version/archive/billing/grant change.
