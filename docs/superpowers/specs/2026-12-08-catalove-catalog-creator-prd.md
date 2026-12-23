---
title: Catalove social catalog and quote builder
status: final
created: 2026-12-08
updated: 2026-12-29
---

# PRD: Catalove social catalog and quote builder

## 0. Purpose and current release truth

This PRD is the product source of truth for Catalove's seller workflow, buyer handoff, operating model, and sequence from a private preview to a dependable paid catalog service. It combines the owner's direction in [Product Vision](../../product/PRODUCT_VISION.md), the product opportunity notes supplied in the conversation, and the current repository plan. Implementation status lives in the [MVP roadmap](../../product/catalog-creator-mvp-roadmap.md); requirements IDs live in [catalog-creator-requirements.json](../../product/catalog-creator-requirements.json). Code and local tests do not prove live database, payment, or production readiness.

The project has two product layers: a **private sample preview** that anyone can try without an account, and a **seller catalog** backed by an active Pro account. The preview cannot be shared as a real seller catalog and cannot create, edit, import, or upload a seller's own products. A Pro seller's unpublished draft may remain on that device. Only a published Pro catalog and the media it references are stored by Catalove. A payment flow may activate Pro only after an authenticated provider notification is verified against a server-created invoice. Until provider credentials and a live database are configured and exercised, signup, payment, publishing, and production buyer orders must remain clearly unavailable.

## 1. Vision

Catalove gives social sellers one stable, professional catalog link they can put in a bio, send in WhatsApp, and keep current themselves. A seller can add products from a phone, show clear choices and availability, arrange the page, and choose how buyers continue. Buyers can browse a multi-product catalog, select variants or a small cart, then continue to WhatsApp or the seller's existing checkout with the relevant details already included.

Catalove is useful for products and services that do not fit a plain marketplace checkout: made-to-order work, custom print and apparel, florist requests, hampers, catering, local pickup, and catalogs whose price depends on material, quantity, or deadline. It replaces stale PDFs and repeated copying of details. It does not create social traffic, promise sales, dispatch couriers, take a cut from seller transactions, or claim that a WhatsApp draft is an accepted order.

Longer term, the product may include interactive quotations, catalog import, distributor/reseller networks, analytics, custom domains, and premium templates. These are separate capabilities with explicit gates; they must not make the simple catalog harder to set up.

### Product principles

1. Start with a useful catalog, not a tour of settings.
2. Large touch targets, familiar icons, short labels, and progressive disclosure make core tasks obvious on a phone.
3. Give sellers control over routine edits while protecting published content from accidental loss.
4. Keep the buyer's next step unambiguous and label manual availability, estimated quotes, external checkout, and WhatsApp handoff honestly.
5. Separate private device drafts from published Pro data and make save/publish states visible.
6. Preserve tenant ownership, accessible interaction, data portability, and service-cost integrity.
7. Use purposeful visual design; samples, motion, and optional audio must not compete with the product or obscure actions.

## 2. Target users and jobs

### 2.1 Primary users

- **Social seller / owner-operator:** edits products and availability on a phone, shares catalog links in existing channels, and personally confirms custom or local orders.
- **Buyer:** arrives from the seller's social post or referral, compares products, selects relevant options, and starts a clear inquiry or checkout.
- **Catalove operator / setup partner:** helps a business prepare a catalog or brand adaptation under a written one-time scope; does not silently take ownership of client data or promise ongoing infrastructure.

### 2.2 Jobs to be done

- Update a product photo, price, variant, or availability once while keeping the same public link.
- Let a buyer choose several products and send an accurate WhatsApp summary instead of manually copying product names.
- Collect the details needed to quote a custom order and show an estimate from seller-defined rules when those rules are configured.
- Bring an existing product list into Catalove without retyping everything, while requiring human review before publishing.
- Make a storefront feel like the seller's own brand without a developer editing every revision.

### 2.3 Non-users and non-goals for first launch

Catalove v1 is not an open marketplace, courier network, payment processor for seller transactions, ERP, automatic inventory reservation system, or arbitrary website/CSS builder. Buyers do not need a Catalove account. Sellers do need an account and active Pro before using real products in a published, shareable catalog.

## 3. Key user journeys

### UJ-1: Nisa builds a local catalog draft on her phone

Nisa sells custom printed shirts through Instagram and WhatsApp. She opens Catalove without an account, tries the example catalog, and changes its sample theme and sections to understand the buyer experience. She cannot add or upload her own products in Preview. The preview clearly says it is private and cannot be shared as her store. Product entry becomes available after Pro is active; her unpublished Pro draft remains on that device.

### UJ-2: Nisa upgrades and publishes a stable link

When Nisa is ready to use real products, Catalove asks her to sign in with Google, explains Pro at Rp47.000/month and what Catalove stores, then creates a server-priced invoice. The QRIS page shows a real expiry and payment status. Catalove activates Pro only after a valid provider notification or safe reconciliation proves payment. Nisa publishes the reviewed catalog, copies one stable link, and can change product data without changing that link. Failed payment or publishing never appears successful.

### UJ-3: Dimas chooses several items and continues in WhatsApp

Dimas follows a seller's bio link, opens a product, chooses options and quantities, adds products that support the same WhatsApp path to cart, reviews the total as an estimate, then taps one primary action. WhatsApp opens with a draft that identifies the store, each item, chosen option, quantity, price wording, requested date, and fulfillment preference. Dimas still sends the message himself; the seller confirms stock, final price, payment, and delivery.

### UJ-4: Rani requests a custom quotation

Rani needs 150 printed shirts by a date. She selects material, print sides, sizes, quantity, and deadline. The seller's configured rules produce a clearly labeled estimate (or a request-for-quote when no rule applies). Rani reviews the assumptions and asks the seller to confirm via WhatsApp. Catalove never represents the estimate as a binding offer or payment.

### UJ-5: Bima imports an existing catalog

Bima uploads a supported CSV or spreadsheet and optionally maps a folder of photos. Catalove previews field mapping, reports invalid rows and duplicate slugs, and lets Bima correct or skip records. Nothing publishes automatically. A full PDF/image extraction workflow is offered only when it can show source snippets and require owner verification.

## 4. Glossary

- **Local Draft:** unpublished Pro catalog and design data stored only in the current browser/device until the seller explicitly publishes a Pro catalog.
- **Preview:** private sample catalog and visual customization experience for visitors without active Pro; it cannot create real seller products or be represented as a public seller catalog.
- **Published Catalog:** the last complete seller-approved catalog snapshot and its referenced product media stored for an active Pro account.
- **Order Path:** the process a buyer follows, such as product inquiry, preorder, custom quote, cart handoff, or external checkout.
- **Destination:** the channel receiving the buyer after the chosen Order Path, such as WhatsApp or a validated external checkout.
- **Manual Availability:** the seller's stated readiness/stock/quota. It is not an automatic reservation or decrement.
- **Estimate:** a result calculated from seller-configured quote rules, explicitly subject to seller confirmation.
- **Catalog Import:** draft records created from seller-provided CSV/spreadsheet/media, never an automatic publication.

## 5. Features and functional requirements

### 5.1 Private preview and Pro lifecycle

**Description:** The no-account Preview is usable for trying the builder and sample content. It is not a free hosted storefront. Real seller catalog data and a shareable link require active Pro. Real published data is isolated by tenant and only the published snapshot plus referenced media is stored server-side.

- **FR-1 Preview:** A visitor can browse and customize the visual presentation of sample content without an account. Sample product names, prices, badges, photos, order, and availability are read-only in Preview; product create/edit/import, product deletion/reorder, and seller image upload are unavailable until active Pro. It is clearly marked private and has no public slug or share action. Preview changes must not be represented as a seller's real catalog.
- **FR-1a Local product preview routes:** Product cards, search/recommendation surfaces, related products, and cart item links opened from the sandbox or Catalove's sample landing/catalog/bio stay under `/canvas/` so the browser reads the `canvas-sandbox` sample. These URLs must not be presented as published or shareable seller links; tenant product links remain in that tenant's `/s/{slug}/product/` path.
- **FR-2 Pro purchase:** A seller can review the Rp47.000/month offer, service limits, data responsibility, and cancellation/expiry behavior before paying. Prices, user IDs, and entitlements are decided server-side.
- **FR-3 Activation:** Pro activates only after a signed, idempotent payment-provider event is reconciled with an unexpired server invoice for the authenticated account. Browser redirects or client-supplied status cannot activate Pro.
- **FR-4 Publish:** An active Pro seller can publish a complete validated snapshot. Failed save/publish keeps the previous public version and exposes retry; draft changes remain local.
- **FR-5 Expiry:** An expired account cannot publish or update public catalog. Public availability and deletion follow a disclosed retention/backup policy; Catalove must not claim immediate deletion until provider backups, logs, and all copies follow the same rule.

### 5.2 Fast seller setup and product entry

- **FR-6 First product:** Seller can start with photo, product name, price wording, Manual Availability, and one primary Order Path. The photo control opens device gallery/camera and keeps the form usable after upload failure.
- **FR-6a Seller contact:** A seller can enter the WhatsApp number that receives product inquiries from the local Canvas Brand setup. New local drafts start with no seller number; Catalove's own contact must never be used as a seller default. Until the number is valid, WhatsApp handoff shows setup guidance instead of opening a wrong destination.
- **FR-7 Product editing:** Create/edit share the same schema and preserve name, slug, category, tagline, description, badge, fixed/starting/on-request price, comparison price, variants, specs, tags, images/alt text, lead time, and active/featured state.
- **FR-8 Manual Availability:** Seller can mark ready, made-to-order, preorder, limited/manual count, or unavailable. Buyer copy says the seller confirms availability; WhatsApp handoff does not decrement or reserve stock.
- **FR-9 Product-specific path:** Store can enable multiple Order Paths; each product gets one clear primary path and optional subordinate contacts. A product cannot silently use a disabled or invalid path.
- **FR-10 Presets:** Seller can begin from general catalog, apparel/print, florist/gift, bakery, hampers, or preorder presets. Every preset value is editable and no preset is a locked business vertical.
- **FR-11 Import:** Seller can import CSV/XLSX products with preview, mapping, row errors, duplicate handling, and staged confirmation. Import never changes a Published Catalog until explicitly reviewed and published. PDF extraction is not a v1 promise unless accuracy evidence and review provenance are implemented.

### 5.3 Storefront and structured visual editor

- **FR-12 Storefront theme:** Seller can choose curated layouts and templates, edit brand identity, supported palette colors, typography, product card layout, section copy/images/links, and preview phone/desktop. Theme choice must not overwrite product data.
- **FR-13 Sections:** Seller can add, select, edit, reorder, hide/show, remove, and restore supported sections. A canonical registry defines IDs, types, default values, validation, renderer, inspector, and multiplicity. All operations use stable IDs.
- **FR-14 Custom blocks:** Seller can add/edit text, image, divider, and button/link blocks only inside supported sections. No arbitrary HTML, JavaScript, or absolute-positioning controls are accepted.
- **FR-15 Editor recovery:** Undo/redo, keyboard alternatives, visible save state, retry, and recovery from invalid legacy documents are provided. A failed request never reports “saved” and cannot replace the last published version.
- **FR-16 Responsive/accessibility:** Core editor actions remain reachable at 360px and desktop, work with touch and keyboard, show accessible labels/errors, and honor reduced motion. Drag starts only from a handle and does not steal input focus. Landing and sample-preview surfaces each show one obvious way into the editor; editor mode exposes one Preview action, while the style panel opens from the editor toolbar rather than duplicated hero, nav, and floating toggles.

### 5.4 Buyer catalog, cart and handoff

- **FR-17 Browse:** Buyer can browse searchable/filterable product cards and detail pages with price wording, variants, Manual Availability, lead time, and one obvious action.
- **FR-18 WhatsApp cart:** Buyer can add multiple eligible products, set quantities/options, edit/remove cart items, and generate a single URL-encoded WhatsApp draft. The cart is store-scoped and local to the buyer's browser. Unsupported mixed paths cannot silently enter the same cart.
- **FR-19 Product inquiry:** Product-specific WhatsApp draft includes store, product, selected options, quantity, price wording, date, fulfillment, and seller-configured custom answers. Missing/invalid contact shows useful guidance.
- **FR-20 External checkout:** Seller-provided HTTPS checkout is visibly external and opens only after buyer action. Catalove does not claim the remote checkout status.
- **FR-21 Confirmation boundary:** No WhatsApp link claims that an order is booked, paid, accepted, reserved, or confirmed. The seller confirms availability, exact price, payment, and fulfillment outside Catalove unless a separately verified system implements those states.

### 5.5 Interactive quotation for configurable work

- **FR-22 Quote form:** Seller can define typed inputs (quantity, material, dimensions, print sides/options, deadline/lead time, packaging, and custom fields) with explicit units, requiredness, allowed choices, and validation.
- **FR-23 Quote rules:** Seller can define auditable fixed, per-unit, option-add-on, tiered-quantity, and deposit rules. Invalid or uncovered combinations produce “Minta penawaran” instead of a fabricated amount.
- **FR-24 Estimate:** Buyer sees line items, quantity, unit estimate, estimated total, deposit estimate if configured, and the rule assumptions/version. The display clearly says estimate and requires seller confirmation.
- **FR-25 Quote handoff:** Buyer can open an editable WhatsApp draft that carries all selected inputs and calculated breakdown. PDF quotation/export can only be offered if generated from the same immutable estimate version and marked non-final until seller approval.

### 5.6 Analytics, themes and domain options

- **FR-26 Basic analytics:** Active Pro seller can see aggregate catalog views, product views, add-to-cart, and outbound handoff clicks by period. No contact details or message contents are collected. Bot/owner traffic handling and retention are documented; numbers are labelled as clicks, not sales.
- **FR-27 Theme catalog:** Seller can preview and apply curated themes without losing content. Paid theme purchases remain disabled until entitlement and refund terms are implemented. The initial Pro offer must not imply premium themes are included if they are not.
- **FR-28 Custom domain:** Domain mapping requires ownership verification, clear setup guidance, SSL readiness, and no claim of availability before DNS and hosting checks pass. This is not enabled for a seller until operations and cost are defined.

### 5.7 Media, privacy and trust

- **FR-29 Audio:** No bundled commercial tracks. Optional audio is a seller-supplied direct HTTPS URL, explicit-play only, with a rights confirmation and external-host notice. No Catalove audio storage, autoplay, player embed, or server-side URL fetch.
- **FR-30 Media:** Demo assets are licensed/owned/permitted. Seller upload limits, storage ownership, image retention/deletion, and backup scope are stated before Pro publication.
- **FR-31 Data separation:** A seller cannot read/write another tenant's catalog or media. Buyer personal data is not sent to Catalove in WhatsApp handoff. Export and deletion paths match the actual server/backups lifecycle.

### 5.8 Distributor/reseller catalog (later release)

- **FR-32 Source catalog:** A manufacturer can create a source catalog and invite named reseller tenants with explicit role, product access, and revocation.
- **FR-33 Reseller branding/pricing:** Reseller can apply own theme, allowed price/margin, contact and public link while source owner controls source product fields and availability.
- **FR-34 Change propagation:** Source updates are versioned and previewable; reseller changes cannot overwrite source data. Reseller sees availability timestamps and cannot imply stock reservation.
- **FR-35 Reporting:** Source owner sees privacy-limited aggregate clicks/interest per reseller catalog, not customer message contents or personal information.

## 6. Non-functional requirements and guardrails

- **Performance:** Home and storefront should remain usable before noncritical animation/media loads. Product upload provides progress and retry. No auto-playing media.
- **Reliability:** An edit survives reload after its stated save boundary; concurrent changes cannot silently overwrite newer published state; operations remain idempotent.
- **Accessibility:** WCAG 2.2 AA target for core paths; keyboard/touch alternatives; semantic labels; visible focus; reduced motion.
- **Security:** Keep secrets server-only, validate authorization and tenant ownership per request, apply shared atomic rate limits to every API endpoint before route handling, use parameterized DB calls and context-safe rendering, enforce RLS, and use signed media URLs where required. Rate-limit storage failure must fail closed with a generic response. No feature may weaken current checks.
- **Privacy:** Minimize analytics and payment data; do not capture WhatsApp content. Document external media/checkout requests and data retention.
- **Cost:** Shared infrastructure costs are Catalove's operating cost and cannot be represented as free/unlimited. Do not set server price, media quota, or custom domain promise without measured cost and terms. Ads are not an assumed subsidy.
- **Portability:** Published catalogs/products and media references have an export path; external dependencies are isolated behind adapters where practical.

## 7. Monetization and operating model

- **Preview:** Rp0, no account, sample catalog and visual customization only, not shareable; no seller product create/edit/import and no server catalog/media storage.
- **Pro:** Rp47.000/month, real catalog, published link, media quota and clear support/service limits. All features and limits must be visible before payment. QRIS auto-verification is the intended payment flow but remains unavailable until a merchant account, credentials, signed notification, live Supabase, and reconciliation checks are configured.
- **Business setup:** from Rp299.000 one-time as an individually scoped setup service, not a promise of recurring hosting.
- **Enterprise setup:** from Rp799.000 one-time pending written scope. White-label/reseller recurring prices and premium themes are hypotheses, not current offers.
- **Traffic:** seller brings visitors from social channels, referral, or other campaigns. Catalove does not sell traffic or promise increased sales.
- **Free public plan and ads:** not in the current agreed model. Do not show an ad-funded promise before cost, privacy, and demand are validated.

## 8. Release sequence and exit gates

### Release A — Complete dependable catalog creator (current build goal)

Private sample Preview with visual customization, plus product CRUD for active Pro sellers; manual availability, multiple order paths, structured editor operations and persistence state, curated themes, WhatsApp cart/product handoff, external checkout, preview/publish semantics, readable pricing/service boundary, and regressions for reload and failures.

**Exit:** independent seller can create, customize, review and test buyer handoff on desktop and phone; all data is either explicitly local or saved to the correct authenticated tenant; no control is fake; suite/build pass.

### Release B — Paid pilot readiness

Google sign-in/recovery, live Supabase migrations/RLS, hosted catalog publish, private product media, QRIS invoice and signed webhooks, expiry handling, backup/restore, quota and cleanup, privacy/terms, monitoring, support process, and end-to-end paid publish + buyer order journey.

**Exit:** end-to-end verified on the intended live projects with documented operational cost, data recovery, domain/email setup, owner access, and seller-facing terms. This cannot be inferred from local tests.

### Release C — Configurable quotation and catalog import

Typed quote inputs/rules, estimate breakdown, seller-reviewed quotation handoff; CSV/XLSX catalog import with robust mapping and error review. PDF/image extraction requires provenance and human review before it can be added.

**Exit:** seller can model at least one real custom workflow without coding or unsupported price promises; imports preserve source fields and do not publish unreviewed data.

### Release D — Growth products

Aggregate analytics, premium theme purchase, custom domains, and reseller/distributor catalogs. Each is independently gated by cost, trust, data permission, support, and pilot evidence.

**Exit:** named paid pilot demonstrates the feature solves an observed repeated job and support/operating obligations are funded.

## 9. Success measures

Validate with 3–5 cooperative sellers first. Do not infer market-wide demand from that sample.

- Seller completion and assistance required for: first product, first complete catalog, first change from phone, and first publish.
- Section and product edits retained after reload; failed saves recovered without data loss.
- Buyer can find required details and produce a useful WhatsApp draft with chosen data.
- Quote estimate matches visible seller rules and clearly distinguishes estimates from accepted offers.
- Import rejects/makes visible bad rows instead of silently corrupting products.
- Counter-metrics: time to first useful preview, abandonment from too many controls, lost-edit incidents, ambiguous buyer CTAs, spam/bot analytics, and support time per seller.
- Do not use catalog views, WhatsApp clicks, or impressions as evidence of revenue or conversion.

## 10. Assumptions and unresolved launch facts

1. The business model is Preview local + Pro Rp47.000/month; real published data is server-backed only after Pro purchase.
2. The current repo already has foundations for cart, per-product paths, custom fields, billing, media, and theme editor; actual end-to-end status must be verified rather than assumed.
3. Interactive quotation rules, import from spreadsheets, analytics, custom domains, premium-theme sales, and reseller network are not all validated as launch requirements. They are ordered beyond Release A, with quotation/import ahead of reseller growth.
4. Live Supabase project, Google OAuth redirect/consent config, QRIS merchant credentials, webhook URL, scheduler, and production Vercel variables are external prerequisites not present in source code.
5. Retention after Pro expiry is not yet finalized. The product may not claim immediate physical deletion until database, object storage, logs, and backups share a verified deletion policy.

## 11. Architecture boundary (implementation detail)

Keep the existing Next.js/Supabase tenant architecture unless evidence shows it cannot meet the product contract. Keep seller-owned draft and published data separate, use versioned validated catalog content with stable IDs, and maintain service adapters for payment, media and analytics. Official shadcn source components may be used selectively for consistent dialogs, sheets, menus and forms; preserve Catalove design tokens. Drag-and-drop must have keyboard and touch alternatives. Do not add external providers or paid plans without user authorization.

## Appendix: Owner opportunity note

The owner-provided market note identifies three hypotheses beyond a standard bio catalog: interactive custom quotation (print, apparel, furniture, florist, catering), importing existing Excel/PDF/photo catalogs, and a manufacturer-to-reseller network. The note also recommends Supabase PostgreSQL for initial operations and independent object storage backups. Its pricing and vendor cost examples are research snapshots, not Catalove commitments. Quote-engine and import work precede reseller infrastructure; the catalog foundation remains the first release.
