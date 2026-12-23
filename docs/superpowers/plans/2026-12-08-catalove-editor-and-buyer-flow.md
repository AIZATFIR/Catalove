# Catalove Complete Catalog Build Plan

> **For agentic workers:** Execute inline in the existing Catalove checkout. Do not delegate or deploy. Steps use checkbox syntax for tracking.

**Goal:** Complete Catalove's owner-approved social catalog, custom quote and import product contract; verify the real product flows; then push the Catalove branch and check its Vercel preview. Do not stop after a plan, passing unit tests, or a successful build.

**Architecture:** Keep the existing Next.js and Supabase tenant-aware app. Stabilize legacy settings and product persistence first, then introduce typed, backward-compatible path configuration and structured editor operations. Use supported sections and blocks with stable IDs; preserve explicit draft/public semantics and existing order-intake gates.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 3, Supabase/Postgres, existing `tsx` test scripts, accessible shadcn source primitives only where they solve an identified UI need.

## Global Constraints

- Work only in the Catalove repository; do not modify SofizCake.
- GitHub push and Vercel preview deployment are authorized by the owner after implementation and verification. This does not authorize remote Supabase migration, paid plans, public signup, client onboarding, or production-order activation.
- Preserve tenant scoping, existing auth checks, current RLS, and legacy product/settings values.
- A product has one prominent primary action. Store owners may enable several reusable paths and contact destinations.
- WhatsApp opens a draft only; Catalove does not claim to send or confirm an order.
- Never silently clear a catalog or present a failed save as successful.
- Do not add bundled music, unlicensed demo media, or arbitrary HTML/JS editor controls.
- Security audit/hardening is a follow-up after the catalog build; preserve existing protections while implementing.

---

## Current Evidence and File Map

- `src/app/(storefront)/page.tsx` owns preview/public section order, canvas mode, and rendering.
- `src/components/storefront/LiveCustomizerDock.tsx` owns section add/remove/reorder and theme controls.
- `src/lib/canvas-sections.ts` owns pure section ordering operations.
- `src/lib/business-settings.ts` owns local draft, debounced API sync, and settings hydration.
- `src/app/api/settings/route.ts` reads/writes tenant `content_config`.
- `src/types/catalove.ts` owns product/settings types; `src/types/bakery.ts` re-exports them.
- `src/app/(admin)/admin/settings/page.tsx` currently offers a single `workflow_mode` selection.
- `src/app/(admin)/admin/products/[id]/page.tsx` omits editable `tagline`, `badge`, `compare_at_price`, and `specs`, although service/schema support these fields.
- `src/components/storefront/OrderForm.tsx` shows only generic contact for non-showcase stores when public order intake is gated.
- `src/lib/services/cake-service.ts` and `src/lib/services/catalog-mode.ts` own demo data initialization and local catalog override behavior.
- `src/components/ui/skiper-ui/skiper25.tsx`, `src/lib/data/playlist-data.ts`, and `public/audio/` reference bundled tracks.
- Homepage preview previously rendered empty when an explicit local override had zero products. The root marketing page and `/catalog` share the default store storage; the homepage initializer was preserving that empty override. A regression test now reproduces the empty local state and verifies that the homepage seeds samples while a separate empty tenant remains empty. Browser storage inspection is still needed when the local preview can be safely inspected.

## Task 1: Reproduce and fix the empty preview catalog

**Files:**
- Inspect: `src/lib/services/cake-service.ts`, `src/lib/services/catalog-mode.ts`, `src/app/(storefront)/page.tsx`, `tests/catalog-mode.test.ts`
- Test/modify only after identifying the failing boundary.

- [x] Trace the relevant empty local override branch in the homepage initializer; record the actual state without printing catalog contents.
- [x] Add a focused regression case for the confirmed local override boundary. Test the named behavior, not implementation details.
- [x] Fix only the responsible initialization/hydration branch while preserving an intentionally empty seller catalog where applicable (`ensureMarketingDemoCatalog()` now counts active products so stale inactive items reseed on marketing `/`, while tenant storefronts remain empty).
- [x] Load the local homepage and confirm the six sample product cards render on a clean browser; root demo and `/canvas` preview load in the CUA browser.
- [ ] Verify a deliberately empty tenant catalog remains empty.
- [x] On the local sample sandbox at 390×844, capture the phone editor, verify its local draft restores on reload, and confirm product cards remain read-only.

## Task 2: Make section draft operations recoverable and clear

**Progress:** Immutable section operations, `recoverCanvasSectionOrder`, `reorderCanvasSection`, `getAvailableCanvasSections`, session undo/redo (`CanvasHistoryState`), observable sync states (`catalove-settings-sync-saving` / `-ok` / `-error`), and explicit retry (`retryBusinessSettingsSync`) are implemented and unit-tested. UI wiring is complete in `LiveCustomizerDock.tsx` and `page.tsx` (`Menyimpan...` / `Tersimpan` / `Gagal menyimpan ke server`, `Coba simpan lagi`, `beforeunload`, `Terapkan draft ke katalog`, recovery notice, and `aria-live` announcements). Interactive browser reload/drag verification remains open pending Chrome DevTools access.

**Files:**
- Modify: `src/lib/canvas-sections.ts`
- Modify: `tests/canvas-sections.test.ts`
- Modify: `src/components/storefront/LiveCustomizerDock.tsx`
- Modify: `src/app/(storefront)/page.tsx`

- [x] Add failing tests for adding after remove, remove/re-add preserving section config, repeated add/remove, and empty/invalid legacy order recovery.
- [x] Run `NODE_OPTIONS=--conditions=react-server npx tsx tests/canvas-sections.test.ts` and confirm the new case fails for the intended reason.
- [x] Implement immutable operations that preserve unrelated theme fields and make removed sections available to add again.
- [x] Make draft order vs public order visible in the UI. Confirm that apply is the only operation that publishes section order.
- [x] In the local sample sandbox at 390×844, test section add, move, remove, re-add, and reload; restore the sample draft to its initial one-section state. The fixed Canvas Mode chip was overlapping edited content, so a sticky “Gaya” action now opens the style dock and the chip is hidden while editing.
- [ ] Test publish and failed settings sync in a real Pro tenant without losing prior edits *(domain and retry behavior have unit coverage; tenant/database path remains unavailable in the local sample sandbox)*.

## Task 3: Model multiple buyer paths and destinations compatibly

**Files:**
- Modify: `src/types/catalove.ts`
- Create: `src/lib/order-paths.ts`
- Create: `tests/order-paths.test.ts`
- Modify: `src/app/(admin)/admin/settings/page.tsx`
- Modify: `src/app/api/settings/route.ts`
- Modify: `src/lib/business-settings.ts` only if normalization at hydration is required.

- [x] Define one canonical list of supported paths and destinations (`ORDER_PATHS` in `src/lib/order-paths.ts`, `PRODUCT_ORDER_PATH_OPTIONS` in `src/lib/admin/product-edit.ts`). A path describes required buyer details/process; a destination describes where the buyer continues.
- [x] Add failing tests mapping every legacy `workflow_mode` to a compatible enabled path and preserving an existing primary default (`tests/order-paths.test.ts`).
- [x] Add typed, additive settings fields for enabled paths and contact destinations (`enabled_order_paths`, `product_order_paths`); retain `workflow_mode` as a compatibility/primary field until consumers migrate.
- [x] Add a keyboard-accessible multi-select setup control and default store path selector in `src/app/(admin)/admin/settings/page.tsx`, explaining that channels bring visitors and sellers enable several paths then assign one primary path per product.
- [x] Persist only validated known values through the existing settings API (`src/app/api/settings/route.ts`).
- [x] Confirm a legacy store renders the same action before the seller changes path settings (`tests/order-paths.test.ts`).

## Task 4: Close product edit parity and assign a path per product

**Files:**
- Modify: `src/app/(admin)/admin/products/[id]/page.tsx`, `src/app/(admin)/admin/products/new/page.tsx`, `src/lib/admin/product-edit.ts`
- Add/update focused tests for the actual persistence shape.

- [x] Add controlled edit state for tagline, badge, comparison price, and structured specs; include those fields in the update payload, and share `validateProductFormInput` + `buildProductEditPayload` + `PRODUCT_ORDER_PATH_OPTIONS` between create and edit forms.
- [x] Define product path storage (`product_order_paths` in tenant `business_settings.content_config` without overloading display specs or mutable slugs).
- [x] Add failing round-trip cases for old products with no path and updated products with a selected enabled path (`tests/order-paths.test.ts`, `tests/product-edit-payload.test.ts`).
- [x] Add the product path selector in both create and edit forms, marking store-disabled paths with `(belum aktif di toko)` plus an inline auto-enable notice and one-click `"Aktifkan di toko sekarang"` action.
- [x] Keep external checkout URL validation and require the path to be HTTPS; do not claim payment completion.
- [ ] Save, reload, and render a product with a legacy path and one with a custom path in browser *(blocked on interactive browser/auth session; unit tests and ESLint/TSC pass)*.

## Task 5: Produce useful product-specific buyer handoffs

**Files:**
- Modify: `src/lib/utils/store-whatsapp.ts`
- Create/update: focused WhatsApp message tests.
- Modify: `src/components/storefront/OrderForm.tsx`, `src/components/storefront/DiscoveryFeed.tsx`, `src/app/(storefront)/catalog/page.tsx`.

- [x] Add a pure builder (`buildProductInquiryWhatsAppUrl`) for product, variant, quantity, requested date, fulfillment, price label, notes, and configured answers; returns `null` for a missing/invalid destination.
- [x] Verify the builder test fails before implementation and then passes for Indonesian text, URL encoding, length cap, and missing contact (`tests/whatsapp-url.test.ts`).
- [x] Keep showcase order intake disabled and keep the sample owner number out of buyer order links (`DiscoveryFeed.tsx` and `catalog/page.tsx` suppress owner WhatsApp links on showcase; `OrderForm.tsx` gates showcase preview).
- [x] When database order intake is gated, offer interactive product controls and a product-aware WhatsApp draft without collecting/storing name, phone, or address in Catalove (`OrderForm.tsx`).
- [x] Render one primary product action and subordinate optional secondary cart/contact actions (`OrderForm.tsx`, `DiscoveryFeed.tsx`, `ExternalCheckoutAction.tsx`).
- [x] Confirm no text says booked, paid, confirmed, reserved, or accepted before the seller confirms outside Catalove (`tests/whatsapp-url.test.ts`, `OrderForm.tsx`).

## Task 6: Remove bundled songs and offer optional external playback

**Files:**
- Traced and removed: `src/components/storefront/BakeryMusicPlayer.tsx`, `src/components/ui/skiper-ui/skiper25.tsx`, `src/lib/data/playlist-data.ts`, `public/audio/`.
- Created/modified: `src/lib/utils/external-audio.ts`, `src/components/storefront/ExternalAudioPlayer.tsx`, `src/components/storefront/Navbar.tsx`, `src/app/api/settings/route.ts`, `src/app/(admin)/admin/settings/page.tsx`, `src/types/catalove.ts`, `tests/external-audio.test.ts`, `package.json`.

- [x] Add failing validation cases for safe HTTPS direct audio URLs and rejection of data/javascript/embed/local URLs and unconfirmed rights (`tests/external-audio.test.ts`).
- [x] Remove bundled tracks and references; seller-provided URL remains optional, explicit-play only (`preload="none"`, `src` attached on Play tap), and requires `rights_confirmed === true`.
- [x] Store validated URL, optional label, and `rights_confirmed` in existing tenant settings JSON (`external_audio` in `content_config` via `sanitizeExternalAudioConfig`).
- [x] Confirm audio failure handles error inline without blocking browsing, product cards, or WhatsApp (`ExternalAudioPlayer.tsx`).

## Task 7: Verify the catalog slice and keep release truth honest

**Files:**
- Update: PRD, JSON, roadmap, handoff, and this plan as behavior lands.

- [x] Run focused tests for each changed domain behavior, the full existing `npm test` suite (all 41 scripts exit 0), `npx tsc --noEmit` (exit 0), and `npm run lint` (exit 0, 0 warnings in edited product pages).
- [x] Run `npm run build` after unit/lint checks (exit 0, 29/29 static pages built).
- [ ] Inspect desktop and 360px browser views: add/edit/reorder/remove/re-add/publish, product path handoff, save failure, and empty states. CUA verified the current demo cards and editor surface; interaction, mobile and persistence evidence remains open.
- [x] Confirm `git status` contains intended changes only; zero changes in SofizCake; no environment variable values printed.
- [x] Keep production readiness as blocked until live auth, migrations/RLS, backup/recovery, media limits, monitoring, terms, and a real buyer round trip have been verified.

---

## Next accepted work after Release A

- Security audit and endpoint-wide rate limit rollout (deferred by product owner; preserve existing checks).
- Release B billing cannot be activated until the owner has set up verified Google OAuth/QRIS/Supabase/Vercel configuration; implement safe code and tests without making up credentials.
- Implement Release C typed quotes and reviewed CSV/XLSX import after the Release A editor and buyer paths pass browser verification.
- Implement Release D analytics, domain, themes marketplace, and reseller capabilities only after cost/permission requirements and product evidence are handled.
- Keep buyer payment processing, automatic stock decrement, ad monetization, arbitrary HTML/CSS/JS, and uploaded audio storage out of scope unless the owner changes the contract.
