# Catalove Catalog Creator — PRD

**Status:** Active product direction; implementation and live readiness still being verified
**Date:** 23 December 2026
**Scope:** Make the existing Catalove storefront editor and product setup a dependable, self-serve catalog creator. This is a product specification, not a claim that production hosting or live order intake is ready.

## 1. Product intent

Catalove gives social sellers one catalog link they can keep current themselves. A seller can share it in an Instagram/TikTok bio, WhatsApp, or another channel; buyers browse real products and move into the seller's chosen order path with useful details already selected. The seller can add products and change photos, prices, variants or availability from a phone without asking a developer to edit a website or regenerate a PDF.

Catalove does not promise to generate traffic. The initial value is reducing friction and stale information for people who have already discovered the seller. WhatsApp remains the default handoff because many custom and preorder purchases need a conversation; other flows can be enabled when a seller uses them.

### Product principles

1. **A catalog is not a promise of demand.** State plainly that sellers bring visitors from their own channels.
2. **The buyer's next step is obvious.** Product, options, timing, fulfillment, and custom details determine the message or checkout handoff.
3. **Seller control without developer dependence.** Common changes must be editable and reversible from a phone.
4. **The editor protects the published catalog.** Unsaved edits, saving state, errors, undo, and preview/published state must be visible.
5. **Flexible structure, constrained layout.** Sellers can add, reorder, hide, edit, and remove content blocks; responsive rules prevent arbitrary positioning from breaking mobile layouts.
6. **Costs and responsibility are explicit.** Storage, external media, order persistence, uptime, and licensing are not represented as unlimited or automatically solved.
7. **First use is fast and obvious.** Use large, familiar controls with short labels. Ask for the few details needed to publish first; keep optional product fields and brand controls one tap away.
8. **Catalove is not a marketplace or courier.** Sellers may agree local pickup, delivery, courier cost, custom work or payment directly with a buyer. Catalove does not add marketplace commission or promise delivery coverage.

## 2. Users and jobs

### Primary user

An owner/operator of a small business who sells through social channels and handles at least some inquiries or orders personally. They may manage the catalog on a phone, have little time for setup, and may not want a full ecommerce system.

### Initial use cases

- Custom cakes and bakery: choose size/flavour, inscription, requested date, pickup/delivery, then confirm through WhatsApp.
- Florist or gift seller: choose a design or request a custom arrangement, provide colour/budget/card message, date and fulfillment.
- Hampers, catering and snack boxes: choose a package/quantity, preorder or delivery date, possibly state a daily or batch limit, then contact the seller.
- Digital/physical catalog sellers: show products and direct a buyer to an existing external checkout when that is already their process.

These examples are product patterns, not a claim that every UMKM has the same needs. The first validation cohort should include actual sellers and observe whether they use the controls without coaching.

### Jobs to be done

- When a price, photo, availability, or preorder status changes, update the shared catalog from a phone without changing the public link.
- When a buyer is interested, let them find a product and send a complete first inquiry without copying product details manually.
- When a product needs custom discussion, collect the relevant prompts before opening WhatsApp.
- When a product is unavailable, mark it clearly without deleting its history or hiding the whole catalog.

## 3. Positioning and boundaries

**Position:** a self-serve social-selling catalog link with clear product choices and flexible order handoffs, more useful than a link list or PDF and lighter than marketplace onboarding or a full commerce/fulfillment suite.

**Not in the first creator MVP:** traffic generation, ads, payment processing for a seller's buyers, automatic stock decrement, a full order-management/fulfillment board, area-based marketplace discovery, courier dispatch, custom domain provisioning, arbitrary code/CSS, pixel-perfect free positioning, or guaranteed production uptime. Area-based discovery may be researched after the catalog and seller workflow are reliable.

## 3.1 Seller setup and product entry UX

The seller's first useful task is to make a product card, not learn a website builder. The setup path should:

1. Start from a clear **Tambah produk** action with a large photo-picker target that works with a phone gallery or camera.
2. Ask for **photo, product name and price** first. These are enough to make a useful preview card.
3. Offer an obvious buyer path: **Chat WhatsApp**, **Pre-order/custom**, **Pilih beberapa produk**, or **Checkout yang sudah dipakai**. The seller can select more than one store path and choose the primary one per product.
4. Keep category, variants, preparation time, pickup/delivery notes, custom questions, tags and extra specifications under **Rincian produk**. Reveal only fields relevant to the chosen path where practical.
5. Save and show the preview immediately, then lead into adding the next product or choosing a catalog style. Explain that changes stay in the private draft until the seller publishes.
6. Use consistent large buttons and short text. Every icon-only control needs an accessible name and a tooltip/help label; destructive actions require clear recovery/confirmation.

Do not promise a “3 minute setup” until observed timing with independent sellers supports that claim. Track the task separately for a first product and for a populated catalog.

WhatsApp is a handoff to the seller's own account. Catalove should not say it processes or confirms a sale when it only pre-fills and opens a message. A buyer's handoff must explain what will happen next.

## 4. Evidence and assumptions

The examined Indonesian product examples expose combinations of variants/prices, preorder dates or sessions, capacity/quota, custom request details, pickup/delivery, and WhatsApp confirmation. Examples include [Open Order](https://openorder.id/), [Kolivo's catalog and order flows](https://kolivo.ai/toko-online), and [MKFlo's florist order form](https://mkflo.com/order-form.html). These are feature observations from live product pages, not independent prevalence research or proof of willingness to pay. Catalove should validate the proposed editor with sellers before making market-size claims.

The business hypothesis to test is: sellers who already share catalogs, PDFs, or link lists will value being able to make routine catalog changes themselves and receive better-structured inquiries. The success criterion is observed self-service and an easier buyer handoff, not page views alone.

## 5. Scope: Catalog Creator MVP

### 5.1 Seller setup: choose the buyer's order path

Onboarding asks **how buyers should continue after browsing**. It is a multi-select checklist, because one store may combine paths and different products may use different ones. Keep the buying process distinct from the destination channel: “preorder” describes the information/date needed; “WhatsApp” describes where the conversation continues. A path can combine both.

1. **Tanya produk → WhatsApp** — select product and, when useful, variant/options and quantity; open an editable message draft.
2. **Preorder / pilih tanggal → WhatsApp** — collect a requested date and lead-time context; the seller confirms availability in chat.
3. **Pesanan custom / minta penawaran → WhatsApp** — collect enabled prompts such as colour, budget, text on card, reference, or notes; send a concise summary.
4. **Keranjang lalu WhatsApp** — combine several catalog items into one summary; there is no Catalove payment or confirmed reservation in this MVP.
5. **Checkout di layanan lain** — open a seller-provided external checkout URL. Never imply Catalove has checked stock, payment or order status there.
6. **Tanya dulu / konsultasi** — a product-specific inquiry before purchase or price commitment.

The seller can enable multiple paths globally and choose one primary path per product. Optional secondary contact destinations (for example WhatsApp, Instagram DM, phone, or an external checkout page) are configured separately and shown only when valid. A product must have one clear primary action; it must not present multiple equally prominent buttons that confuse buyers. A path is a reusable preset of fields and handoff behavior, not a hard-coded industry template. The system stores an explicit default for existing catalogs so changing this feature does not silently switch old stores to a new path.

Paths are extensible: new destinations or field types can be added through validated typed configuration and registry entries. Sellers do not paste arbitrary HTML, JavaScript, or payment credentials. The initial release supports only destinations and fields that Catalove can safely validate and explain.

### 5.2 Product management

The add and edit product experiences use the same field groups and validation. Product fields available in the editor:

- Name, slug (generated but editable with collision feedback), category, short tagline, description, product badge, active/hidden, featured status.
- Base price, optional comparison price, price visibility (`fixed`, `starts at`, `by request`), variant/option names and per-variant prices.
- Product details/specifications as repeatable label/value rows; searchable tags; accessible image alt text; ordered images with primary-image control.
- Availability display: ready, made to order/lead time, preorder/date, temporarily unavailable. Any numeric stock/quota shown is explicitly manual in MVP and is not decremented by WhatsApp handoffs.
- Per-product buyer path, fulfillment choices (pickup, delivery, shipping, seller-defined notes), minimum lead time, optional requested date, and configurable custom questions.
- Optional external checkout URL, validated as HTTPS and visibly described as leaving Catalove.

Form requirements: progressive disclosure by product path; mobile-friendly controls; clear optional/required labels; inline validation; preserve values after validation errors; safe confirmation before destructive delete; and save feedback. Add and edit must be at feature parity, including `tagline`, `badge`, `compare_at_price`, `specs`, variants, and workflow-specific fields.

### 5.3 Catalog editor: structured Canva-like composition

The editor is a structured page builder rather than an arbitrary canvas. Desktop uses three task-focused areas: **sections/layers**, **live page preview**, and **selected section inspector**. At narrow widths, the preview occupies the main surface while sections and settings open in compact drawers/sheets; the persistent save status and preview controls remain reachable.

Seller can:

- Add a supported section or content block from a searchable, categorized insert menu.
- Select, reorder, hide/show, duplicate where safe, and remove sections. Undo restores removal and movement.
- Edit section text, images, links, product selection, background/tone, alignment, spacing, and supported layout variants from the inspector.
- Add custom text, image, divider, and button/link blocks inside an allowed content section; edit block content and order.
- Preview desktop and phone widths, switch between draft preview and published catalog, and open the actual public page.
- Change brand name, headline, logo/story image, palette (background/surface/text/accent), typography pair, catalog/card layout, and supported component styles using curated choices and custom color values with contrast feedback.

The seller does not need to drag arbitrary elements to x/y coordinates. Snapping to supported layouts, defined spacing tokens, and section-level configuration are deliberate limits that preserve readability and responsive behavior. A visual element that cannot be edited must not look like an editable control.

### 5.4 Reliability contract for editing

Treat the catalog as versioned document data, not scattered UI booleans. Each section and content block has a stable ID and a validated type. Visual selection, viewport, open panels, and active drag state are ephemeral editor state and are never serialized as storefront content.

Required behaviors:

- One canonical draft document with schema version, theme, ordered section IDs, section configs, and custom blocks.
- Parse and normalize stored JSON on load. Unknown, invalid, duplicate, or stale IDs produce a recoverable fallback and a clear warning; they must not make all sections disappear.
- Drag operations preview locally and commit one immutable move on drag end. Use stable IDs, not array indexes, for React keys or selection.
- Provide keyboard move controls in addition to pointer/touch drag. Drag must have a handle and must not start when the seller interacts with an input, button, or link.
- Autosave after a short debounce when there is no active drag, show `Belum disimpan / Menyimpan / Tersimpan / Gagal menyimpan`, and retain local draft state on network errors.
- Undo/redo at least for add, delete, reorder, visibility, and content/theme edits in the current session. Confirm before leaving with unsaved changes when persistence has failed.
- Publishing is a deliberate action or clearly defined draft/published model; do not make a failed save look published. Public readers get only the last successfully saved/published state.
- Concurrent saves are serialized or revision-checked so a slow earlier request cannot overwrite newer edits.
- Section registry owns render, default config, editor fields, validation, and supported preview behavior. Add/remove capability is computed from that registry and the current document; no independently drifting allowlist, section-order array, and renderer list.

### 5.5 Buyer catalog and WhatsApp handoff

- Catalog is readable at mobile width and usable without animation or music.
- Product card and detail clearly show name, price wording, variant/availability summary, lead time, and one primary next action.
- WhatsApp message contains the store identity, product name, selected variant/options, quantity, requested date if entered, fulfillment choice, and custom answers. It must encode URL text safely, stay within practical message length, and never invent a confirmed price or availability.
- If the seller has no valid WhatsApp number, the action is disabled with a clear instruction instead of opening a malformed destination.
- For external checkout, show a clear external transition and open only a validated HTTPS URL.
- No automatic outreach or message sending; the buyer initiates the conversation by sending in WhatsApp.

### 5.6 Audio: external URL only

- Remove the bundled commercial/pop-music playlist from the product and public repository assets.
- Seller may save a direct HTTPS audio-file URL (not arbitrary HTML/embed code); playback uses the browser's audio element and is started only by a buyer's explicit tap. No autoplay.
- Show a concise external-media notice. Catalove does not store or provide music and must not present itself as licensing music. Require the seller to confirm they have permission to use the audio. This confirmation is not a substitute for legal review or a guarantee of rights.
- A URL must be editable/removable, display a playable/error state, and fail without blocking catalog browsing. Do not server-fetch the URL. Restrict schemes, sanitize display, and do not accept `javascript:`, `data:`, local network, or embed/script URLs.
- External requests can expose visitor network metadata to the media host; explain this in settings. Respect reduced motion and do not use audio as a sales requirement.

## 6. Technical shape

### Current repo facts

- Next.js App Router, React, TypeScript, Tailwind CSS 3, Supabase/Postgres, existing `components.json` configured for shadcn/ui, and existing tenant-aware catalog services.
- The repo currently has a custom/Skiper UI set rather than a complete shadcn primitive set. Adopt official shadcn source components selectively for forms, dialogs/sheets, tabs, select/combobox, tooltip, and alerts; maintain Catalove's own surface styling. Review third-party registry packages before install.
- Product database already stores tagline, specs, badge, comparison price, variants, images and availability. The current edit form omits some fields that creation and service layers support.
- `business_settings.content_config` stores storefront settings, but `workflow_mode` is currently singular. Product workflow assignment needs a tenant-scoped persistence shape and backward-compatible migration or data mapping.
- Current preview database/order intake is not production-ready. The MVP must not imply live transactions, automatic inventory, backups, or uptime that have not been proven.

### Proposed implementation boundaries

1. **Catalog document/domain:** typed schema, defaults, normalization and version migration; pure operations for insert, move, duplicate, hide, remove, undo and validate.
2. **Editor shell:** responsive section list, preview, inspector, insertion sheet, save/publish status, and keyboard alternatives. Use the current maintained React drag-and-drop APIs with pointer/touch and keyboard sensors; verify dependency compatibility at implementation time. Keep drag state outside the saved document.
3. **Section registry:** single source of truth for section type, defaults, schema, render component, editor inspector and eligibility.
4. **Product form:** shared create/edit field model and validation; preserve compatibility for old products with no per-product flow config.
5. **Persistence adapter:** use existing authenticated tenant-scoped API/service layer. Add an additive migration for workflow/product metadata only if the current schema cannot safely represent it; preserve old records and RLS/tenant guarantees. Do not write the new document to browser localStorage as the authoritative source.
6. **Buyer handoff:** validated WhatsApp URL builder and visible external-checkout handoff; no payment or order database expansion in this MVP.

For drag-and-drop, the current official dnd-kit React docs describe sensors and keyboard operation; implementation should use the maintained React API documented at [dnd-kit sensors](https://dndkit.com/react/guides/sensors/) and [sortable state management](https://dndkit.com/react/guides/sortable-state-management/), after compatibility review. shadcn/ui is source-owned components installed into the project rather than an opaque runtime dependency; see its [Next.js guide](https://ui.shadcn.com/docs/installation/next) and [components.json](https://ui.shadcn.com/docs/components-json).

## 7. MVP sequence

### MVP 0 — Stabilize the editing foundation

- Inventory section IDs, renderers, settings saves, tenant routes, and current editor toggling.
- Define catalog document schema, defaults, parser/normalizer, stable-ID operations, error recovery, dirty/saving states, and undo model.
- Reconcile current settings format without dropping current stores' content. Add a migration path for current section order and hidden sections.
- Establish section registry and derive add/remove/allowed lists from it.
- Remove bundled music assets/references and make the player opt-in external URL playback only.

**Exit:** loading old catalog data preserves visible sections and order; malformed/unknown section data falls back recoverably; changes and reloads agree after successful save.

### MVP 1 — Make product editing complete

- Share add/edit form components and validation.
- Expose all supported existing product fields; add per-product sales path and practical custom-request fields.
- Add clear manual availability/lead-time controls; keep stock/quota behavior descriptive and manual.
- Preserve media limits, upload cleanup and tenant authorization.

**Exit:** create, edit, save, reload and public preview keep every supported field; existing records render with safe defaults; delete has undo/confirmation semantics.

### MVP 2 — Build the dependable catalog editor

- Responsive three-area desktop editor and phone-sized drawers.
- Stable section selection and insertion; drag reorder plus keyboard move; safe hide/show/remove/add; custom blocks.
- Inspector for text/image/link/theme/layout configuration; real preview; saved state, failed save and undo/redo.
- Shadcn primitives used for accessible controls; no full visual-system replacement unless a separate visual direction is approved.

**Exit:** pointer, touch and keyboard users can add, select, edit, move, hide, restore and remove sections without a section disappearing; state survives navigation/reload after successful save; pending/failed saves never appear as success.

### MVP 3 — Product-aware buyer handoff and seller presets

- Multi-select order-path checklist during setup and in settings.
- Apply one path per product from enabled options; configure variants, date/lead time, custom prompt fields, fulfillment and external checkout.
- Build a clear WhatsApp summary or direct external checkout path.
- Presets for bakery/custom food, florist/gifts, preorder/batch sellers, general product catalog, and external-checkout catalog. Presets seed editable content; they never lock a seller into an industry.

**Exit:** at least one representative product for each enabled path creates the correct buyer handoff with no false confirmation or data loss.

### Post-MVP, gated by seller evidence and production readiness

- Automatic stock reservations/decrement, capacity calendar enforcement, Catalove buyer payment, order status pages, staff roles, analytics, ad placement, area-based marketplace discovery, custom domains, audio file uploads, and more design controls.
- Production order intake requires verified owner authentication/recovery, current migrations, tenant isolation, backups/recovery, deployed order round-trip, privacy/terms/retention, monitoring and support process. Preview Supabase Free is not an acceptable production promise.

## 8. Acceptance criteria

### Editing correctness

- Every persisted section has a stable unique ID and a supported type.
- Add, edit, duplicate (where enabled), reorder, hide/show, delete, undo, redo, save, reload and public render produce the same ordered document.
- No item is keyed or selected by index. Selection remains attached to its stable ID after reorder.
- A failed save retains the working draft, displays actionable feedback, offers retry, and prevents a false published/saved state.
- Existing catalog documents migrate in memory and persist only through an explicit successful save.
- Every editor setting has a storefront effect; unsupported controls are absent or clearly marked unavailable.

### Product and handoff correctness

- Add and edit expose equivalent fields.
- Store can enable multiple buyer paths and contact destinations; each product has one unambiguous primary path and separately configured optional secondary contacts.
- WhatsApp handoff includes exact selected options and quantity and opens only after buyer action.
- Requested date and custom fields are optional/required according to seller configuration and appear accurately in the message.
- External checkout opens a validated HTTPS destination and is labeled as external.
- Manual availability is not described as automatic inventory or reservation.

### Responsive and accessibility

- Editing is possible at 360px width without horizontal page scrolling; panels use drawers/sheets and all controls remain reachable.
- Drag has a visible handle and does not steal input interactions; keyboard controls can reorder and focus is announced.
- Inputs have labels, errors are associated with fields, dialogs preserve focus, buttons have accessible names, and color controls show values/contrast cues.
- Reduced motion does not remove editor meaning or block task completion.

### Reliability evidence required before release

- Automated domain tests for normalization, duplicate/unknown sections, stable reorder, insert/delete/undo, dirty state and migration fixtures.
- API/service tests for save failure/retry, tenant scope, owner authorization and concurrent-write behavior.
- Browser-level journeys at desktop and phone widths for create/edit/reorder/delete/reload/WhatsApp handoff.
- Manual keyboard and touch check.
- Verify deployment and current database before saying any live client catalog or order is production-ready.

## 9. Success measures and validation

Do not invent traction targets before a pilot. Observe these with 3–5 real sellers across at least two workflows, starting with one or two cooperative pilot sellers:

- Time and help needed for first catalog setup.
- Whether seller can change price/photo/availability, reorder a section, and preview on phone without coaching.
- Whether the public link stays stable after catalog updates.
- Whether the first WhatsApp message contains enough detail for seller to respond usefully.
- Which enabled paths are used, where sellers abandon configuration, and whether their current PDF/link page already solves the job.
- Incidents: lost edits, save conflicts, broken preview, confusing order CTA, media upload failures.

Report observations with sample size and exact task context. Do not claim Catalove creates traffic, improves conversion, or is demanded by the market from a small usability pilot.

## 10. Open decisions for the first pilot

- Whether the first-order checklist should show all paths at once or ask one primary path then reveal optional paths. Default recommendation: show all concise checkboxes, then guide the user to assign a primary path per product.
- Whether external audio is needed at launch or can be deferred until the no-audio editor is stable. If enabled, use direct HTTPS audio URLs only, no upload and no autoplay.
- Which first pilot workflow to optimize first: custom cakes, florist/gifts, or preorder batch products. Keep other templates structurally available, but validate one primary workflow deeply.
- The exact publish model (autosave directly to public versus explicit publish) must match existing product behavior and be chosen after its current semantics are traced. Never introduce an unlabeled draft that looks live.

## Appendix A — Implementation references

- [Open Order](https://openorder.id/) — preorder sessions, variants, pickup/delivery and WhatsApp notification patterns.
- [Kolivo catalog](https://kolivo.ai/toko-online) — product variants, stock/availability, date/capacity, fulfillment and management patterns.
- [MKFlo order form](https://mkflo.com/order-form.html) — florist custom request, add-ons, greeting card, date, pickup/delivery and WhatsApp confirmation.
- [WhatsApp Business policy](https://business.whatsapp.com/policy/preview?lang=id_ID) — businesses using WhatsApp Business remain subject to messaging and consent rules; Catalove should make the handoff user-initiated and avoid automated messaging in this scope.
- [shadcn/ui Next.js setup](https://ui.shadcn.com/docs/installation/next) and [configuration](https://ui.shadcn.com/docs/components-json).
- [dnd-kit sensors](https://dndkit.com/react/guides/sensors/) and [sortable state management](https://dndkit.com/react/guides/sortable-state-management/).
