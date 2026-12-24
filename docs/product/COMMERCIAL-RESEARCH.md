# Commercial and apparel research

**Checked:** 2026-12-24
**Purpose:** turn the owner's revised agency-funded SaaS direction into practical product decisions. This is a short desk review, not a market-size study or proof of demand.

## Verified observations

| Reference | Observed on its public pages | Product implication for Catalove |
|---|---|---|
| [24 Hour Merchandise: polo catalog](https://24hourmerchandise.com.au/create/Polo-Shirts?c=7783266) | Product discovery is organized by category, manufacturer, price and text; product entries expose colors and sizes. The page advertises online design and instant pricing, with separate production methods/turnaround notes. | A useful apparel demo needs catalog filtering and clear stock/production context before asking users to configure a garment. Keep method and turnaround visible beside the quote assumptions. |
| [PrintLocker: bulk quote](https://www.printlocker.com.au/request_quote) | The quote form collects product, color, quantity, decoration method, artwork upload, desired print dimensions, deadline and extra information. It explains that method depends on quantity, artwork and garment, and that setup costs affect screen printing. | Guided shopping should collect the inputs that actually change the recommendation or price. Artwork and deadline belong in the inquiry; setup and print placement should be explicit estimate rows instead of hidden fees. |
| [PrintLocker: custom clothing](https://www.printlocker.com.au/page/custom-clothing) | It presents an online designer for selecting a garment and creating or uploading artwork; it supports small runs and bulk orders. | Demonstrate a small, useful 2D artwork preview and quote summary. Do not attempt to reproduce an entire production platform or promise manufacturing. |
| [Halo Print Co: ordering process](https://haloprintco.com/pages/whats-the-process) | Its process separates estimating, human quote review, customer acceptance/payment, proof approval and production/dispatch. The page asks for garment, print method, quantity and artwork before the team confirms options. | Keep estimate, seller-confirmed quotation, payment and production as separate states. A Catalove demo can help qualify an inquiry without implying the estimate is final. |
| [Halo Print Co: hoodie product guidance](https://haloprintco.com/hoodie-printing) | The page distinguishes methods by artwork/quantity and gives indicative order and turnaround examples; the seller says the job quote depends on method, amount and complexity. | Show recommendation reasons and assumptions. Use fictional demo pricing only and avoid treating another printer's prices or lead times as transferable. |

Sources were opened on the checked date. Public pages can change. These observations describe the cited pages, not the entire companies' operations or performance.

## What the evidence supports

1. Apparel decisions depend on garment, quantity, size/color mix, decoration method, artwork, placement and deadline. A generic “add to cart” is too thin for a high-value custom inquiry.
2. Guided configuration should show only the next useful choice, then expose the effect on price and time. Each recommendation should explain its rule (for example, a large quantity with simple artwork makes screen printing worth asking about).
3. A price estimate should show unit amount, setup, quantity tier/discount and assumptions. Unknown shipping, taxes, actual stock and production capacity stay “to confirm”.
4. The customer should be able to review and export/share an inquiry summary; external communication must be initiated by a user tap.
5. The flagship demo must be separate from actual merchant inventory and clearly labeled as a concept. Its sample brand, pricing and artwork must be original or properly licensed.

## Actionable demo slice

Build a reusable, deterministic guided inquiry for one fictional custom-print shop with:

- product family and garment choice;
- color, supported sizes, and quantity breakdown by size;
- print method and placement;
- optional local artwork preview/upload (kept in the browser for this demo);
- target date and intended use;
- an estimate breakdown from explicit fixture rules;
- a final review summary that can be saved locally and copied into WhatsApp/email drafts.

Keep the demo rules in typed, versioned fixture data. Add boundary tests for minimum quantities, invalid size totals, unavailable combinations, discounts, rounding and missing artwork. Do not send the artwork or inquiry to a server and do not state that a printer accepted the job.

## Research gaps

- No authenticated hands-on customer journey or current supplier/production contract was inspected.
- No direct customer interviews, willingness-to-pay tests or time-on-task measurements were run.
- Competitor rates are deliberately not copied into Catalove. Build an illustrative ruleset and label it as fictional.
- More references (including Shopify custom-option apps, Printavo and InkSoft) should be added only when comparing a specific feature or integration decision.

## Readiness distinction

The current Catalove feature branch can support local engineering and an SSO-protected portfolio preview. Publicly accessible sales-demo readiness is still unverified. Custom-client delivery and hosted SaaS readiness require separate infrastructure, privacy, support and operational checks. Supabase activation is deferred and does not block the local demo work above.

## Implementation status

The `/demo/apparel` local concept now covers three fictional product families; use-case starters; color and size-run selection; decoration method and minimums; placement; local artwork preview; needed-by date; an illustrative rush option; deterministic AUD pricing with explicit rule version and visible breakdown; local save/restore; and a reviewable/copyable inquiry summary. Its example pricing, urgency add-on, and use-case recommendations are interaction fixtures, not supplier-backed claims. Browser checks covered 320, 375, 390, 430, 768, 1024 and 1440px. The existing product/editor/buyer P0 audit remains open.
