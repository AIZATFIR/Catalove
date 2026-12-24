# Catalove Catalog Creator — MVP Roadmap

Product goal and owner intent: [Product Vision](PRODUCT_VISION.md).

**Status:** PRD aligned; local editor and buyer flows are in verification; live Pro service awaits an active Supabase project and production environment configuration (updated 2026-12-24)
**Companion PRD:** [Catalog Creator PRD](../superpowers/specs/2026-12-08-catalove-catalog-creator-prd.md)  
**Requirement IDs:** [Structured requirements](catalog-creator-requirements.json)
**Project guide:** [Catalove Project Guide](../../PROJECT_GUIDE.md)
**Supabase activation:** [Resume, migrate, configure, and verify](SUPABASE_ACTIVATION_RUNBOOK.md)
**Commercial and apparel research:** [Evidence and product implications](COMMERCIAL-RESEARCH.md)

This roadmap orders work so the editor becomes dependable before it gains more controls. The owner asked to continue beyond the initial preview slice and finish the remaining features, then push the branch and verify Vercel. Do not treat the previous build/deploy as completion. Use the current PRD's releases A through D as the product scope; use this document for implementation evidence and exact exit checks.

## Release sequence from the approved product direction

1. **Release A — dependable catalog creator:** private no-account sample preview and visual customization; active Pro product setup/edit; section operations, theme customization, mobile/desktop preview, manual availability, WhatsApp product/cart handoff, external checkout and clear publish state.
2. **Release B — paid pilot readiness:** Google OAuth, Pro billing at Rp47.000/month, verified QRIS callbacks, server-published catalog/media only, live database migrations/RLS, quotas, backup/restore, expiry/deletion lifecycle, monitoring and end-to-end checks. Code-only completion does not close this release.
3. **Release C — custom quote and catalog import:** typed price inputs/rules for custom products and reviewed CSV/XLSX import. PDF/image extraction stays out until source accuracy and human review are demonstrably reliable.
4. **Release D — growth capabilities:** aggregate analytics, premium themes, custom domains and reseller/distributor catalogs. Build only after seller evidence and operating cost/permissions are clear.

The owner's opportunity note is recorded in the PRD appendix. Interactive quotation and catalog import follow the catalog foundation; they are not evidence of demand. The agreed setup prices remain “mulai Rp299rb” and “mulai Rp799rb”; no recurring Business/white-label price is committed.

## Current product simplification — make the next action obvious

The core audience is social and local sellers who want a proper catalog link, can arrange pickup, delivery, custom work or courier directly with buyers, and do not need marketplace onboarding or commission. Catalove does not dispatch couriers, take a cut from seller transactions, or guarantee incoming traffic. Area-based marketplace discovery is a later opt-in hypothesis.

For an active Pro seller, the first product task foregrounds **photo → product name → price → how the buyer continues**. The no-account preview uses sample products only. Categories, variants, preparation time, custom prompts, tags and technical/design options remain optional. P0 implementation now uses a photo step followed by core product info; its local browser journey is verified, while authenticated Pro runtime and deployment remain blocked by the inactive Supabase project and Vercel deployment quota.

## Release model

- **Preview MVP:** can be used with sample content only after its current host and data boundaries are understood. The existing Free database is not a promise of continuous production service or backups.
- **Production pilot:** requires separate operational gates: reliable owner authentication/recovery, currently applied migrations, verified tenant isolation, backup/restore process, deployed host, media limits, a complete production order journey, privacy/terms/retention, monitoring, support contact and transparent client terms.
- A code change or local test does not prove the live deployment. Do not label a production pilot ready until the actual project and public URL are checked.

## Milestone 0 — Map and protect current behavior

**Goal:** know how current stores, editor state and current order paths work before replacing anything.

### Work

1. Inventory each catalog section ID, renderer, default configuration, current add/remove rules, settings serialization and public route.
2. Trace save and hydration from editor to API/service to tenant-scoped database and back to preview/public storefront.
3. Trace editor mode entry/exit on desktop and mobile; capture failure behavior for stale IDs, invalid order, unknown section and network error.
4. Trace products from create/edit form through validation, API, Supabase, public card/detail and WhatsApp action.
5. Record current legacy settings fixtures and expected render so migration has a before/after reference.
6. Inventory all bundled audio references/assets and remove them only in the audio milestone, after no feature still depends on them.

### Exit evidence

- A file/route map and data flow are recorded in the implementation plan.
- Current supported sections and product fields are enumerated.
- No unsupported assumption about remote DB state is used.
- Existing sample storefront remains renderable from current data.

### Current evidence (2026-12-08)

- The canvas toggle handler already respects an explicit `open: true/false` request. That was a disproven root-cause hypothesis; do not add another toggle resolver without a reproduction.
- The preview tab had a stale Next.js `ChunkLoadError` for `app/layout.js`. Moving the generated `.next` cache aside and restarting `next dev` restored the page.
- Empty homepage demo was traced both to an empty local override AND to `ensureMarketingDemoCatalog()` only checking total product count rather than active product count (`is_active: true`). Fixed so inactive stale entries reseed active demo products while tenant storefronts stay empty (`tests/catalog-mode.test.ts`).
- Canvas section recovery (`recoverCanvasSectionOrder`), stable-ID reordering (`reorderCanvasSection`), registry-derived available sections (`getAvailableCanvasSections`), session Undo/Redo (`CanvasHistoryState`), observable sync states (`catalove-settings-sync-saving` / `-ok` / `-error`), explicit retry (`retryBusinessSettingsSync`), and `beforeunload` unsaved warning are implemented and verified by unit tests (`tests/canvas-sections.test.ts`, `tests/business-settings-sync.test.ts`).
- Product create (`/admin/products/new`) and edit (`/admin/products/[id]`) now share `PRODUCT_ORDER_PATH_OPTIONS`, `validateProductFormInput`, and `buildProductEditPayload` (`src/lib/admin/product-edit.ts`), persist per-product `orderPath` via `assignProductOrderPath`, and mark store-disabled options cleanly. Store settings tab `workflow` uses accessible `<button role="checkbox">` toggles and lets sellers set a store default.
- Buyer handoffs (`buildProductInquiryWhatsAppUrl` in `src/lib/utils/store-whatsapp.ts`) assemble product/variant/quantity/requested date/fulfillment/custom answers without claiming confirmed/booked/paid status; `OrderForm.tsx`, `DiscoveryFeed.tsx`, and `catalog/page.tsx` keep showcase owner phone numbers isolated from product links.
- Bundled copyrighted music (`public/audio/`, `playlist-data.ts`, `skiper25.tsx`, `BakeryMusicPlayer.tsx`) has been removed and replaced with an opt-in HTTPS external audio URL setting (`safeExternalAudioUrl`, `sanitizeExternalAudioConfig`, `ExternalAudioPlayer.tsx`) with explicit user Play tap and required seller rights attestation (`tests/external-audio.test.ts`).
- Full `npm test` (41 test scripts), `npx tsc --noEmit`, `npm run lint` (0 errors), `npm run build` (29/29 static pages), `git diff --check`, JSON parse, and standalone SSR HTTP `200` checks (`/`, `/catalog`, `/admin/login`, `/api/settings`) all passed locally. Interactive Chrome DevTools verification could not connect (`DevToolsActivePort ENOENT`) and remains open alongside all live Supabase/deployment/security-hardening gates.

### Current status

**Current evidence (2026-12-23):** after clean local browser storage, landing rendered six demo products. On `/canvas`, adding the Katalog section brought the six products into the page and the section survived reload. The local product form creates a named, priced product with an uploaded photo in browser storage; the saved product appeared on the canvas and remained after navigation/reload. The detail editor opens from each canvas product and has been exercised by saving a local product back to the catalog. A browser pass found that a local product card linked out of the `canvas-sandbox` storage scope and showed 404; detail, related-product, carousel, recommendation, storefront-section, bio, and cart links now use a sandbox-scoped route. The local product detail and WhatsApp draft were then observed on `/canvas/product/{slug}` after reload. The local builder now exposes the seller WhatsApp destination in Brand settings, and new drafts do not default to Catalove's contact. Product images are resized and compressed before being persisted in IndexedDB; product records and section/theme drafts remain local to the same browser. Desktop flows were observed; mobile viewport, quota exhaustion, cart-to-WhatsApp live handoff, and production server persistence still need their own checks. Lint has 75 warnings and 0 errors. Live Supabase/payment gates remain separate.

The latest implementation also aligns the register, privacy, and terms pages with the actual preview: the primary route goes to the no-account editor, and the pages state that accounts, database-backed catalogs, Pro checkout, and real orders are not available. Regression tests now enforce those statements. Full `npm test` passes, `npx tsc --noEmit` passes, `npm run lint` reports 75 warnings and 0 errors, and `npm run build` succeeds with 37 static pages. Standalone SSR returned HTTP 200 for `/admin/register`, `/privacy`, and `/terms`. Commit `8af08f0` is pushed to `catalove/hybrid-preview`. Vercel created a deployment for that commit; CLI inspection still reports `BUILDING` while its build object reports `READY`, and the branch alias redirects to Vercel SSO. The Vercel project has no environment variables, so the current preview has no remote auth/database connection. This does not validate a public Vercel runtime or close Release B.

**Verification boundary:** product and section flows were observed on desktop only. Mobile layout and touch drag, quota limits, browser-storage failure/recovery, buyer cart WhatsApp handoff, and remote multi-device publish remain unverified. Local builds do not prove Vercel runtime behavior.

**Section reorder follow-up (2026-12-23):** the Canvas section list now has a 44px-plus handle with dnd-kit pointer, long-press touch, and keyboard sensors. Move-up/down controls remain available. A local browser keyboard drag moved Hero below Katalog; Undo returned the list to Hero then Katalog. The interaction is included in the section history path and updates the same `canvas_draft_order` used by the existing section controls. Physical touch-device testing remains open. After the dependency audit fix, `npm test`, `npx tsc --noEmit`, and `npm run build` all passed; `npm audit` reports 0 vulnerabilities. Existing lint warnings remain at 75 with no errors. Commit `5b99bf8` is pushed and its Vercel Preview is Ready; the branch alias still redirects through SSO.

**Section settings draft boundary follow-up (2026-12-23):** the shared inspector helper now reads Canvas draft settings while editing, merges section config patches without discarding other sections/theme values, and writes tenant Canvas changes to browser-local draft storage. Outside Canvas Mode, the existing business settings writer remains in use. Tests cover merge preservation and the tenant Canvas/non-Canvas/sandbox writer boundary. Commit `f7e6fc6` is pushed and its Vercel Preview is Ready; the branch alias redirects through SSO. Runtime tenant publishing and multi-device visibility still require the unavailable Supabase deployment and must not be inferred from these local tests.

**Quick product entry and mobile editor follow-up (2026-12-23):** removed the scroll-drawn flourish from `/canvas` and `/admin` so it cannot cross editor controls. On a 390×844 mobile viewport, the product form was observed without the overlaid line. Product photo selection now enforces the displayed 10-photo maximum for gallery files and HTTPS URLs; URL input rejects non-HTTPS schemes. Unit coverage verifies capacity, overflow, URL protocol and form validation. Full mobile file-picker/upload/save remains open; the local browser has no real seller publish path.

**Preview product boundary correction (2026-12-23):** the local sandbox routes `/canvas/products/new` and `/canvas/products/[id]` no longer open the seller product form. They show a short Pro gate; the sample catalog and visual customization remain available. Existing local browser records are not deleted by this route change. Server product writes already require an active catalog-access check; UI routes now match the owner's private sample Preview and Pro-only real product decision. Regression coverage asserts both sandbox routes render the gate. Google sign-in, Pro purchase, transfer of local drafts and published server catalog remain unavailable until live providers/configuration exist.

**2026-12-23 release correction:** free use is a private sample-only preview with local draft; real products and sharing require active Pro at Rp47.000/month. Do not replace this with a free public 10-product plan. Public client catalogs cannot be claimed live while Supabase is inactive or QRIS merchant/webhook configuration is incomplete.

**Mobile landing hierarchy follow-up (2026-12-23):** a 390px browser viewport exposed the sample-product carousel above the Catalove headline and primary action, leaving a large unexplained image area at the top. The generic split Hero now orders the Catalove copy and actions first on narrow screens and the product sample second; desktop order still follows the configured left/right composition. A regression assertion covers the responsive order. Recheck the 390px Hero and the published Preview after deployment; this does not close the other mobile editor and touch-flow checks.

**Canvas and Preview follow-up (2026-12-23):** add-section choices now stay collapsed behind one 56px “Tambah section” control and open in a two-column grid at 390px, with 48px choices. In the local sample Canvas, adding “Sorotan” changed the draft from 3 to 4 sections and removing it restored 3; all offered choices remained available. The sample FAQ no longer describes Google/QRIS checkout as available while production signup/payment are closed. Unit suite, TypeScript, lint (0 errors; 72 warnings), and production build (37 static pages) pass. Commit `505547b` is pushed to `catalove/hybrid-preview`; its Vercel deployment is Ready and `/canvas` returns HTTP 200. Health remains `unavailable`; local and public DNS-over-HTTPS currently report no A record for the configured Supabase host. Online authentication, tenant persistence, Pro payment, published catalog, and real buyer WhatsApp flows remain unverified; production is not ready.

**Sample product route follow-up (2026-12-23):** an actual click from Catalove's landing sample opened `/product/sample-01-apparel` and rendered a 404 because the marketing list was local demo data while the default route queried the configured database. Sample links from `/`, `/catalog` and `/bio` now resolve to `/canvas/product/{slug}`, and Canvas sandbox reads stay browser-local even when Supabase is configured. Tenant `/s/{slug}/product/{slug}` routes are unchanged. Regression coverage verifies route selection and sandbox local mode; a 390px browser check opened Kemeja Linen and related sample products, while the order form correctly stayed disabled without a real seller WhatsApp number. Actual seller WhatsApp and multi-device ordering remain unverified until production catalog access is configured.

**Catalog document and section registry (2026-12-24):** settings carry a Zod-validated `catalog_document` v2 with design theme, stable section IDs (`section:{type}`), visibility, order, section configuration, and existing custom block IDs. Legacy `canvas_draft_order`, `section_order`, `hidden_sections`, and `section_configs` remain readable and mirrored; v1 section documents are upgraded while retaining the theme fields from legacy settings. Save, settings sync, settings API reads, Canvas publish, and add/reorder/hide/remove section operations normalize through the document adapter. Invalid documents and duplicate records produce safe recovery messages in the editor while legacy-compatible content remains available. A single typed registry now drives section IDs, labels, add choices, and tenant availability; TypeScript enforces an exhaustive renderer switch. Undo/redo snapshots now contain document section records and restore them without reverting unrelated theme changes. Tests cover legacy conversion, v1 upgrade, duplicate singleton types, hidden sections, retained custom-block IDs, canonical section operation writes, registry parity, hydration, diagnostics, document undo, and rejection of unsupported/invalid versions. CAT-EDITOR-001 remains partial because section types are singleton. Full test suite, TypeScript, lint (0 errors, 72 warnings), and production build passed. No remote Supabase migration or live database write was made.

## Milestone 1 — Catalog document and section registry

**Goal:** make section state deterministic and recoverable.

### Work

1. Define a versioned `CatalogDocument` shape containing theme, ordered section records and custom blocks. Preserve existing public settings as a compatibility input.
2. Use a discriminated union for supported section/block types and Zod validation at persistence boundaries.
3. Add a pure normalizer that maps old `section_order`, `canvas_draft_order`, `hidden_sections`, and `section_configs` into the document; preserve existing order and visible content.
4. Introduce stable IDs for each section instance. Distinguish singleton sections from repeatable content sections.
5. Implement pure operations: add, move-before/after, hide, show, remove, duplicate-where-safe, update-config, undo/redo patch application.
6. Reject or recover duplicate IDs, unknown types, orphan config and invalid content without clearing the whole catalog.
7. Create a section registry that binds type, default config, schema, renderer, inspector fields, allowed multiplicity, and prerequisites.
8. Derive available-to-add and remove behavior from the registry plus current document. Avoid arrays/allowlists that diverge from the renderer.

### Exit evidence

- Normalizing saved legacy fixtures yields the same visible order and content.
- Add/move/hide/delete/restore/undo maintain unique IDs and never lose unrelated config.
- Invalid input returns a recoverable document plus error details.
- All renderable sections have a registry entry; every addable section has a renderer and editor schema.

## Milestone 2 — Persistence, dirty state and recovery

**Goal:** keep edits honest across slow networks and page reloads.

### Work

1. Connect the document adapter to existing authenticated, tenant-scoped settings persistence.
2. Define whether edits autosave to the live public catalog or a separate draft. Trace current behavior first; the UI must label the chosen model.
3. Debounce settings saves, skip serialization while dragging, and commit one new document after drag end.
4. Add dirty/saving/saved/failed status and an explicit retry action. Preserve local in-memory edits on save failure.
5. Serialize writes or use revision/updated-at checks so late requests cannot overwrite newer document state.
6. Warn before navigation if changes could not be saved.
7. Add undo/redo history for user operations in the current editing session. Keep history out of the persisted public schema.
8. Add a compatibility migration only if existing settings JSON cannot carry the versioned document safely; use additive data migration and keep fallback readers until verified.

### Exit evidence

- Save then reload restores the same document and order.
- Deliberately failed save stays visibly unsaved, keeps the editor usable and can retry.
- Two out-of-order save responses do not revert newer content.
- Existing tenants are not forced into an empty catalog by a parser or migration failure.

## Milestone 3 — Product editor parity and buyer-path model

**Goal:** make each product accurately describe how a buyer can proceed.

### Work

1. Extract shared product field definitions, validation and field groups used by create and edit.
2. Surface all existing persisted fields in edit, including tagline, badge, comparison price and specs.
3. Add clear price wording: exact price, starts-at, or request a quote; do not fake a numeric value when price is undecided.
4. Define store-level enabled paths and product-level primary path while mapping legacy `workflow_mode` safely.
5. Configure variants/prices, lead time, availability label, fulfillment options and custom buyer questions according to selected path.
6. Keep numeric availability and quota manual; no implied reservation or decrement.
7. Validate WhatsApp number and external HTTPS checkout link. Explain external links leave Catalove.
8. Keep image controls within existing tenant path, upload quotas and orphan cleanup.

### Exit evidence

- Add/edit/reload/public detail preserve all fields.
- A legacy product with no new path displays the same CTA it had before.
- Enabling more than one store path does not create ambiguous CTAs; each product has one primary path.
- A malformed seller contact or checkout URL cannot create a broken buyer action.

## Milestone 3A — Spreadsheet catalog import

**Goal:** let a seller bring an existing product list into Catalove without copying every name and price by hand.

### MVP contract

- Accept UTF-8 CSV and `.xlsx` from Excel or Google Sheets. PDF, images, archives and older `.xls` files remain unsupported.
- Read Indonesian and English headings for name, price, category, description and preparation days. Handle UTF-8, quoted commas and comma, semicolon or tab delimiters.
- Parse locally in the browser. Cap each file at 200 KB, each workbook at 50 columns, and imported data at 100 rows. Reject spreadsheet formula cells and report invalid rows before save.
- Review imported rows in the existing batch form. Keep text editable; allow photos to be added before or after save. Missing categories stay unassigned and are reported.
- Keep import local until the seller presses save. Pro API authorization still runs on every product write. Use a stable idempotency ID for each row so retry does not duplicate successful products.
- Never evaluate spreadsheet formulas, fetch arbitrary URLs or claim that images were imported. Keep only the bounded first visible worksheet.

### Exit evidence

- A representative UTF-8 spreadsheet export imports and keeps names, Rupiah prices and descriptions intact.
- Quoted commas, semicolon delimiters, blank rows, invalid values, negative prices, formula cells, duplicate retries, 101 rows, malformed quotes and oversize CSV/XLSX files produce a clear and bounded result.
- Seller can edit, remove, add photos and save the reviewed rows on a phone; a failed save preserves edits and retry does not duplicate prior successes.

**Implementation status (2026-12-23):** CSV and XLSX parsing, bounded template and review form are implemented locally. Spreadsheet data is parsed in the browser; formulas are excluded, product rows are editable, no generic marketing text is generated, and selected photo files stay in the browser until Save (unless the seller explicitly requests an AI suggestion). Save uploads each selected file and creates its product with the row's stable request ID. Product descriptions are optional. Tests cover CSV and XLSX parsing, formula rejection, size/row/column limits and negative-price rejection. SheetJS CE is pinned to the official versioned 0.20.3 CDN tarball; the stale npm `xlsx` package is not used. Pro-authenticated save, actual device file-picker behavior, upload failure recovery and mobile save remain open because the preview has no live auth/database connection.

**Dependency note:** the official SheetJS installation guide directs bundler users to its versioned CDN package because the public npm `xlsx` release is stale. Keep the dependency pinned and recheck its audit before upgrades.

**P0 create/edit integrity follow-up (2026-12-23):** the regular new-product form also stopped generating default descriptions and promotional labels when those optional fields are blank. Product-label parsing is shared with edit; tests cover blank and populated optional values. This removes unverified claims from published product data, but does not close CAT-SETUP-003 or CAT-PRODUCT-001: manual availability controls and complete field parity still require an end-to-end audit.

**P0 field feedback follow-up (2026-12-23):** new and edit product forms now share the same basic name/price/photo validation result and associate those errors with the corresponding controls. Errors are announced and clear when the seller edits the field or changes photos; values remain in component state. This covers only core required fields; variant and server/persistence errors still need focused inline feedback and browser testing.

**P0 product availability follow-up (2026-12-23):** create, full edit and quick edit now persist a typed `availability_mode`: ready, made-to-order, date-based preorder or unavailable. The seller can leave an unavailable item visible with its product details while the public detail page and catalog cards suppress order/cart actions; cart submission also rejects it server-side. This remains a manual availability statement and does not count or reserve units. The additive `202612230002_product_availability_modes.sql` migration backfills legacy lead-time/order-path states and extends the service-role product publish RPC. Local tests cover allowed values, legacy mapping, buyer WhatsApp/cart blocking and migration wiring. Live Pro save and buyer behavior remain unverified until the Catalove database is reachable and both migrations are applied.

**Custom content element parity (2026-12-23):** the custom-content section now supports a divider alongside text, photo and link blocks. Divider blocks use stable IDs and the same local draft save, reorder, remove, and publish filtering path as other blocks; their preview renderer uses a semantic separator without adding a framed content card. Add controls meet the 44px touch target. Local logic tests cover divider preservation and published output.

**Complete starter catalog follow-up (2026-12-23):** a fresh Canvas draft now begins with Hero, Katalog, and Alur pesan so sellers can see products and the buyer's next step immediately. This replaces the one-Hero-only starter for new drafts and sample profiles; existing saved section orders are preserved. The order is a single shared default used by the editor and sample settings, with regression coverage.

**Platform-first landing hierarchy (2026-12-23):** Catalove's landing page now puts its value, workflow, and seller benefits before one compact demo catalog. Redundant lookbook, carousel, and product showcase sections remain available for a seller to add from Canvas, but no longer lead the product story by default. Pricing, FAQ, and a direct CTA remain in the starter page.

**Lookbook accessibility follow-up (2026-12-23):** the visual sticky cards are hidden from assistive technology because they overlap and animate as a stack. Their visible detail links are now removed from sequential keyboard focus, with one screen-reader-visible list of direct product links provided after the stack. Local production build and Canvas interaction confirmed the list exposes all five product-detail links after adding Lookbook. This improves the optional section's keyboard/screen-reader path; it does not close the remaining mobile viewport, touch, Pro persistence, or buyer-order release checks.

**Storefront crawler/accessibility follow-up (2026-12-23):** product detail now exposes a concise H1 while async product data loads, avoiding a heading-less loading shell. A refreshed 16-route local audit no longer reports missing H1 on sample product detail routes; the error is covered with a source-contract regression test alongside Lookbook keyboard alternatives. The audit still flags canonical production-domain and HTTPS mismatches on localhost, which are environment artifacts, plus separate metadata/asset/performance warnings that require their own triage.

**Current branch deployment (2026-12-23):** commits `3658ca6`, `5e16ff4`, and `74250d4` are pushed to `catalove/hybrid-preview`. Vercel Preview for `74250d4` is Ready at `https://catalove-17bpm5jc9-zafirs-projects-5b3c6ef2.vercel.app`; CLI-bypassed responses for `/`, `/canvas`, and `/canvas/product/sample-01-apparel` contain the updated landing, Canvas and loading heading. Plain HTTP access returns a Vercel SSO redirect, so this preview is not public without team login. The Production project currently has no Vercel environment variables and `https://catalove.vercel.app/api/health` returns `{"status":"unavailable"}`. Do not treat preview deployment as a live Pro service: Supabase runtime, Google OAuth, QRIS activation, public catalog publishing, and real buyer order round-trip remain blocked/unverified.

**Current branch check (2026-12-29):** `c3c3902` is pushed to `catalove/hybrid-preview`. The full local `npm test`, `npx tsc --noEmit`, lint (0 errors; 72 warnings), and production build passed for this commit. Vercel CLI refused a new Preview deployment because the team reached its 100-deployments-per-day limit; the most recent Ready Preview is from `fcd5ff9`, before the latest section-control polish. Production has no environment variables and `/api/health` returns `{"status":"unavailable"}`. The Supabase dashboard session is signed out, so remote schema, RLS and live billing cannot be verified or enabled from this session.

**Touch target polish (2026-12-29):** the Canvas add-section choices in the page now use section-specific icons, 56px minimum-height buttons, clear focus-visible state and short labels. The customizer panel also uses a two-column grid with 48px minimum-height choices. These controls call the existing stable-ID section operations; the change does not alter document content or persistence. Full local test, type, lint (0 errors; 72 warnings), and production build checks pass. A Vercel preview is pending the deployment quota reset.

**API throttling follow-up (2026-12-29):** middleware now applies method/endpoint-specific shared rate limits before every `/api` route, hashes trusted proxy addresses with HMAC, returns 429 with `Retry-After`, and fails closed when configuration or the limiter is unavailable. AI and upload endpoints have lower limits. Migration `202612290001_api_rate_limits.sql` creates the atomic, service-role-only RPC and an indexed, expiring counter table. Local middleware and migration-contract tests pass. The migration is not applied to the remote Catalove project; live throttling remains unverified and API traffic must not be enabled until that project is confirmed and the migration applied.

**Local UI spot check (2026-12-29):** on `/canvas`, adding the Gallery section changed the count from three to four and rendered the section; removing it returned the count to three and restored Gallery to the available-section choices. After reload, the page returned to its normal storefront state. `/canvas/products/new` clearly blocks real product entry in Preview and points to Pro; Pro purchase is explicitly unavailable there. This is not an authenticated Pro create/edit/upload verification, and no mobile viewport was checked in this pass.

**Push/deploy status (2026-12-29):** shared API rate limiting and the updated requirements were committed as `4a59e65` and pushed to `origin/catalove/hybrid-preview`. A manual preview deploy was rejected by Vercel's free daily deployment limit, but the later Git-integrated deployment completed for commit `4e64230` at `https://catalove-8sj761ww0-zafirs-projects-5b3c6ef2.vercel.app`. Build logs show the branch and commit, and the deployment reports Ready. Plain HTTP requests to `/`, `/canvas` and `/api/health` return Vercel SSO redirects, so those routes could not be inspected anonymously. The preview is deployed, but not publicly accessible without team sign-in; production and live Supabase remain unverified.

**Mobile entry cleanup (2026-12-29):** at a 390px viewport, the landing had three redundant editor entry controls (hero, navigation, floating). Hero and navigation toggles are removed; the landing now uses its single `Coba editor` CTA, `/canvas` uses the sticky `Edit Canvas`/`Preview` action, and the style panel remains reachable from the edit toolbar. Browser accessibility output confirmed the duplicate controls are gone. The full test suite, TypeScript, lint (0 errors; 72 warnings), tenant migration tests, and production build pass on this worktree. Commit `4e64230` is pushed and its Vercel Preview reports Ready; Vercel SSO blocks anonymous runtime inspection.

**Product entry refinement (2026-12-29):** kept gallery upload as the main photo action and moved paste-by-URL into a secondary disclosure. Form feedback now distinguishes errors from successful draft recovery/save and AI suggestions, with matching accessible alert/status semantics. Full test suite, TypeScript, lint (0 errors; 72 existing warnings), and production build passed. Commit `e4bdeba` is pushed to `catalove/hybrid-preview`; Vercel reports a new Ready Preview at `https://catalove-8un5ha2tr-zafirs-projects-5b3c6ef2.vercel.app`. Browser seller-form verification remains gated by the Pro route and inactive Supabase; this change is verified in code/build, not an authenticated seller journey.

**Product order-path alignment:** create/edit now show only the store-enabled order paths, while quote-priced products also expose the inquiry path they require and explain that it will be enabled for the store. Coverage checks both filtering and quote behavior. Full test suite, TypeScript, and production build pass; authenticated seller UI remains unverified until Pro access and Supabase are available.

**Spreadsheet import review:** CSV/XLSX imports now stop at an explicit review step before rows enter the editable product list. Sellers can preview imported names/prices and cancel. Column mapping is prefilled from known aliases and can be changed for each supported field, including files with custom headers; formula cells remain rejected. Local CSV/XLSX parser tests cover custom mapping. Live authenticated UI and publication remain unverified.

**Spreadsheet import integrity:** duplicate normalized slugs are retained for correction and identified by source row. Spreadsheet photo columns are explicitly called out because media is not imported; sellers are told to attach photos after review. Parser tests cover duplicate reporting. Lint (0 errors, 72 warnings) and production build pass.

**Spreadsheet row recovery (2026-12-29):** CSV/XLSX rows with invalid names, prices, preparation times, formula-derived values, or duplicate slugs now stay in the local review screen instead of disappearing from the import. Sellers can correct the name, price, and preparation time or skip a row; add-to-list stays disabled while any remaining row is invalid. The valid rows remain reviewable alongside invalid ones. Parser tests cover rejected row retention and source row numbers. Full `npm test`, `npx tsc --noEmit`, lint (0 errors, 72 existing warnings), and production build passed. Pro-authenticated runtime and public catalog publishing remain separate live-state gates.

**Environment check (2026-12-29):** Vercel Preview variables exist and the configured Supabase hostname matches `vrugrxcajlkhsvmnayfc.supabase.co`; no values were printed. Supabase CLI confirms the Catalove project is `INACTIVE`, so live migration status and rate limiting cannot be verified or changed yet. The isolated PostgreSQL migration suite now includes the rate-limit migration and its RLS, function privilege, input validation, and cap assertions; local execution passed.

**Hero copy on mobile (2026-12-29):** a 360px Canvas browser pass found the inline Hero subtitle editor was a single-line input, clipping most of the copy while editing. All Hero layouts and the Gaya inspector now use multiline text areas. Recheck at 360px measured no document overflow (`scrollWidth 345px`, viewport `360px`) and the sample subtitle fit inside its three visible rows (`scrollHeight 110px`, `clientHeight 110px`). This closes the inline Hero-copy visibility issue only; the full Pro form, file picker, and publish path still need authenticated device testing.

**Canvas section controls on mobile (2026-12-29):** in a clean local browser profile at 360px, opened the add-section menu, added FAQ (3 → 4 sections), removed FAQ (4 → 3), then moved Hero below Katalog using its visible move control. Reload preserved the Katalog/Hero/Alur order. Each state kept `documentElement.scrollWidth <= innerWidth`. This verifies add/remove/reorder through touch-sized controls and reload for the sample local draft; Pro multi-device persistence and physical touch sensors remain unverified.

**Local product draft form flow (2026-12-29):** the form was exercised at 360px with a local-only harness: selecting a photo, entering a name and price, saving, returning to Canvas, and reloading retained the local product and photo without horizontal overflow. The harness route was removed and the public no-account product route remains Pro-gated. The test exposed that local draft save still waited for a server settings sync; local-preview mode now keeps settings local and proceeds without that network step. Actual device gallery/camera picker behavior and authenticated Pro publishing remain unverified.

**Supabase and Vercel release gate recheck (2026-12-24):** the latest branch code (`dbba6ae`) is deployed to Vercel Production and is the current deployment. Public requests to `https://catalove.vercel.app/` and `/catalog` return HTTP 200. Production has no environment variables configured, and Supabase project `vrugrxcajlkhsvmnayfc` is still `INACTIVE`; `/api/health` returns 503. This deployment serves the preview/sample experience only and does not provide live Pro publishing or paid onboarding. Resume the project in Supabase Dashboard, inspect and apply migrations to that exact project, configure and verify Production environment values, then exercise an authenticated seller-to-buyer journey before enabling those features.

**Latest code deploy state (2026-12-24):** commit `0648449` is pushed to `origin/catalove/hybrid-preview`. The latest Ready Preview is still manual deployment `dpl_AfHatwN6k7U9HTDeH1MmKNkgcuvr` from before this commit, and Production still serves `dbba6ae`. Vercel rejected a new deployment with `api-deployments-free-per-day` (more than 100 deployments); do not report `0648449` as live until a new Ready deployment identifies the commit or its output is verified.

## Milestone 3B — Configurable custom quote

**Goal:** handle custom products where the buyer needs to describe a job before the seller can confirm the price.

### Work

1. Validate the job with print, apparel, florist or furniture sellers before deciding a formula model.
2. Let a seller configure a bounded list of input fields (such as material, print sides, quantity and requested date) and explicit price rules.
3. Show a transparent estimate with input assumptions and a seller-confirmation notice. Only calculate a deposit when the seller sets it.
4. Include all inputs and estimate context in a reviewable WhatsApp draft. Keep buyer answers on device until the buyer chooses to send.
5. Prevent arbitrary formulas, script input, hidden charges, final-price language and claims of production capacity.

### Exit evidence

- Seller can reproduce a known quote case and explain every amount.
- Changing a field changes only the formula outputs defined by the seller.
- Buyer sees the estimate disclaimer, checks all details, and explicitly opens the correct seller WhatsApp.
- A custom quote stays distinct from payment, invoice, confirmed production or order status.

**Status:** the product form now has explicit fixed, starting-at, and ask-for-a-quote price modes. Quote products suppress numeric comparison and external-checkout prices, are forced to the inquiry WhatsApp path, and are blocked from cart totals. Their label is shared across catalog cards, product details, discovery, canvas sections, bio page and carousel. The additive `202612230001_product_price_modes.sql` migration extends the atomic publish RPC; it must be applied before Pro products can persist the mode on the live database. Local unit and schema checks cover wording, input validation and RPC wiring, but a live migration and mobile seller/buyer browser pass remain unverified. Bounded quote estimates continue to work only when the seller chooses a numeric starting price and explicitly configures estimation rules. Arbitrary fixed-fee/formula rules remain intentionally unsupported until a seller workflow proves they are needed.

**Quote handoff breakdown (2026-12-24):** the inquiry WhatsApp draft now includes the same quantity × estimated unit price = total calculation shown on the product page, plus selected option surcharges and the applicable quantity tier. Incomplete required answers produce no estimate breakdown. Deterministic tests cover the 150-piece example, tier/add-on details, and the incomplete-input case. Live seller WhatsApp remains gated by the inactive Supabase project.

**Mobile catalog and custom-block check (2026-12-24):** a real Chromium run of `/canvas` showed product names squeezed beside long price labels in two-column cards. Cards now stack name and price below `sm`, while desktop retains the side-by-side row. At 390px the six demo product names and prices are fully legible; 360px custom-block editing stays within viewport width. Added a Kustom section, added and edited a text block, and confirmed it survived reload with no browser errors. Product-card checks at 390px and 1440px both reported `scrollWidth === innerWidth`. This verifies the local Canvas UI only; authenticated seller publish and physical phones remain unverified.

**Mobile cart action (2026-12-24):** the product-card quick action used the English label “+ Bag” and wrapped on narrow cards. It now says “Tambah”, stays on one line, and exposes a product-specific accessible name. Related add-to-cart actions in discovery, favorites, bio and custom sections use the same Indonesian label. At 360px and 390px, all six sample product buttons measured 84×42px, the document had no horizontal overflow, add-to-cart responded, and the product detail link opened the correct `/canvas/product/` route.

**Catalog guidance copy (2026-12-24):** shortened the long catalog intro to the buyer's next action. Tenant catalogs now tell buyers to choose a product and variant, then send the summary to WhatsApp; the sample catalog keeps the clear demo/no-real-orders boundary in one short sentence.

**Two-step product entry (2026-12-24):** `/admin/products/new` now starts at photo selection, validates that at least one image was chosen, then moves to name, price, availability and buyer path. Editing starts at product info and can return to photos. Optional product details remain collapsed in the info step. A temporary local-only browser harness at 390px confirmed missing-photo feedback, image selection, step transition, product save and return to Canvas with the saved product; it also reported no JavaScript errors. The harness route was removed before the production build. This does not verify authenticated Pro upload, mobile camera behavior or live publish.

**Photo-entry friction correction:** product photos are optional during create/edit save. The underlying product schema and spreadsheet-import path already permit products without images; the previous UI alone blocked continuing and saving. The new-product photo step now states that a photo can be added later. A 390px Chromium run saved a product without an image, returned it in the local Canvas, showed the neutral “Foto belum tersedia” fallback and reported no horizontal overflow or JavaScript errors. The previous bakery illustration fallback was removed because it misrepresented apparel and other products. This does not relax publish-time content review or verify a live Pro upload.

## Milestone 4 — Responsive structured editor surface

**Goal:** create the comfortable creator flow without reverting to a fragile free-position canvas.

### Desktop workspace

- Left: section list/layers, current visibility, selection and add-section control.
- Center: live storefront preview with desktop/phone switch and a stable selected-item outline.
- Right: inspector for the selected section/block, with focused controls and field help.
- Top/action row: catalog identity, public preview, undo/redo, save state, publish/open link according to actual save model.

### Phone workspace

- Preview remains the central task; the section list and inspector open as full-height drawers/sheets.
- A persistent bottom/top action row provides add, layers, edit selected item, preview and save status without covering the storefront.
- Drag target areas are large enough for touch; move-up/down actions provide a precise alternative.
- At 360px, no page-level horizontal scroll is required to edit content.

### Work

1. Install/adopt official shadcn source primitives needed for accessible forms, tabs, menus, sheets, alerts and controls; keep Catalove component styling and current Tailwind version.
2. Implement selected section state by stable ID and inspector rendering from the section registry.
3. Add insert menu grouped by content purpose with preview/description; disabled options explain prerequisites.
4. Implement responsive reorder using the currently supported dnd-kit React APIs after compatibility review, with pointer/touch and keyboard sensors. Use a drag handle and activate only when the handle is used.
5. Keep editing controls out of the persisted storefront render; public preview must look like the buyer page.
6. Add text/image/divider/button-link custom blocks inside eligible sections, with constrained layout presets.
7. Add color/background/surface/text/accent, typography, card style, spacing and layout controls. Use clear defaults and show a phone preview after visual changes.
8. Provide reduced-motion behavior and never use motion as the only signal of selection, save, or error.

### Exit evidence

- Add, select, configure, reorder, hide, show, remove, undo and reload all work on desktop and phone.
- Typing in a text field never starts drag; dragging never loses selection or editor focus unexpectedly.
- Keyboard reorder and touch reorder produce the same canonical order as pointer reorder.
- Section selected in the inspector remains the same stable section after reordering.
- Preview has no editor affordances and reflects only persisted/publishable data according to the chosen save model.

## Milestone 5 — Buyer handoff and seller presets

**Goal:** the catalog answers “what do I send the seller?” without promising that a sale is confirmed.

### Work

1. Create seller setup checklist with multiple order paths and plain-language examples.
2. Provide editable starter catalog presets: custom bakery, florist/gifts, preorder batch, general products, external checkout. Keep content replaceable and avoid invented testimonials or unsupported market claims.
3. Build product detail actions for choose options/quantity, requested date, custom questions, fulfillment and WhatsApp summary.
4. For a selected item, generate a concise, URL-encoded message with store/product/variant/quantity/date/fulfillment/custom fields.
5. For external checkout, display an “opens another checkout” cue and never report payment/order status.
6. Add availability and lead time as descriptive seller controls, not system-confirmed facts.
7. Add operational preview notice that real orders are not enabled until production gates are verified.

### Exit evidence

- One sample journey for each enabled path sends the correct details or opens the correct HTTPS checkout.
- An actual user tap is required before opening WhatsApp or audio.
- The order CTA copy does not say booked, paid, accepted or confirmed unless a separate verified system state exists.

## Milestone 6 — Remove bundled music; optional external audio

**Goal:** remove unlicensed bundled tracks from Catalove and avoid converting music into a storage bill.

### Work

1. Remove bundled playlist data and MP3 assets from the app and repository.
2. Add optional direct HTTPS audio-file URL field only if it does not impair editing or browsing.
3. Use a native browser audio element, explicit play button, no autoplay, no server-side URL fetch, clear external-host privacy copy and seller-rights confirmation.
4. Handle unsupported codecs/404/blocked playback without breaking the catalog; allow remove/disable audio.
5. Reject script/HTML/embed/data/javascript URLs. Do not load a third-party player bundle or scrape streaming sites.

### Exit evidence

- No bundled track or playlist URL remains in runtime assets/references.
- No network request is sent to the audio host until buyer chooses to play.
- Audio error leaves product browse and WhatsApp actions usable.

## Milestone 7 — Verification and release decision

### Required verification

- Unit/domain coverage: schema validation, legacy normalization, stable IDs, duplicate/unknown IDs, operations and undo/redo.
- Service/API coverage: save/retry, concurrent write, tenant authorization, product path compatibility, URL validation and handoff formatting.
- Browser journeys at desktop and phone sizes: add/edit/reorder/delete/undo/reload/preview/publish/WhatsApp and external checkout.
- Keyboard-only and touch checks, 360px layout, reduced-motion check, visible error states and network failure simulation.
- Confirm audio assets/references removal and media use is opt-in.
- Verify current Supabase target, applied migration list, public order gate, backup/restore, auth, deploy URL and real end-to-end order path before accepting a real client order.

### Release decision labels

- **Preview-ready:** creator flow works with sample/pilot data and limitations are visible.
- **Pilot-ready:** named pilot seller can edit independently; production data controls and support limits are known; the seller has consented to the pilot terms.
- **Production-ready:** current live infrastructure, schema, data isolation, recovery, privacy/legal process, operational monitoring, commercial terms and end-to-end buyer journey are verified.

Never substitute a passing local build for one of these live-state checks.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Sections disappear after insert/delete/reorder | Stable IDs, a single registry, pure document operations, legacy fixtures, undo and save/reload checks. |
| Dragging feels broken on phones or steals form input | Handle-only drag, explicit touch/keyboard sensors, large targets, move buttons, touch review. |
| Rich customization overwhelms a first-time seller | Progressive disclosure, useful editable presets, path-dependent fields, sensible visible defaults. |
| Save appears complete while server rejected it | Observable save state, serialized/revisioned saves, retained draft, retry, navigation warning. |
| Arbitrary custom forms become unsafe or unmaintainable | Limited typed field kinds and validation; no arbitrary HTML or script. |
| Catalog claims stock or date is confirmed when it is not | Label manual availability and state that seller confirms by WhatsApp. |
| Audio URL leaks visitor metadata or is not licensed | External URL notice, no autoplay/fetch, rights confirmation, playback only after tap, optional feature. |
| Free preview database pauses or lacks recovery | Use sample data; keep production order intake gated until plan, backup and recovery are verified. |
| User mistakes Catalove for a traffic source | Explain that social channels bring visitors; Catalove provides the current catalog and cleaner handoff. |

## Accepted product decisions for implementation

The owner has confirmed the following direction in this conversation:

1. WhatsApp is the default buyer handoff; multiple paths can be enabled and assigned per product.
2. Editor is structured and responsive, with drag-and-drop plus non-drag alternatives; it is not a freeform pixel canvas.
3. No payments or automatic inventory decrement in this MVP.
4. Music files are never uploaded to Catalove; optional direct external audio URL has no autoplay.
5. Do not accept real production orders until live infrastructure gates are verified.

**Editable order-flow suggestions (2026-12-29):** business presets now include more than one suggested buyer path per industry and always retain WhatsApp as an option. Applying a preset clearly warns that it changes the suggested paths; sellers can change them later from Settings. Order-path tests verify each preset includes its default and has no duplicate choices. These are editable setup defaults, not claims about what every business should use.

## Commercial portfolio slice — THREADSET apparel concept

**Implemented locally and pushed to Preview:** `/demo/apparel` is an original fictional apparel order-studio concept. The Preview deployment is Ready but protected by Vercel SSO; it is not a public demo. It supports three demo products, colors, per-size quantity distribution, decoration method and minimums, artwork placement, optional local image preview (PNG/JPG/WebP up to 5 MB), due date, rush illustration, deterministic AUD estimate, device-local save/restore, and a visible inquiry summary that can be copied. UI copy identifies the brand/pricing as illustrative and says no artwork is uploaded and no production order is placed. The estimate excludes taxes, freight, supplier stock, proofing and real production capacity.

**Verified:** `npm run test:apparel-quote` covers method minimum, whole-number quantity validation, setup, volume reduction, rush math and currency format. `npm test`, targeted ESLint, TypeScript, and production build passed after the local feature changes. Chromium browser checks at 320, 375, 390, 430, 768, 1024 and 1440px found no horizontal overflow; at 390px, starter selection, local artwork, method minimum feedback, save/restore and inquiry summary worked. Latest commit `5fd4c02` is Ready in Preview, and authenticated CLI fetch confirmed the page content. Anonymous access redirects to Vercel SSO. This is not public access, supplier pricing validation or customer research.

**Next:** finish the existing P0 seller/editor/buyer workflow audit separately. The demo provides three simple, editable use-case starters; it does not yet ask budget or delivery-date questions, explain method recommendations beyond the selected use-case copy, export PDF/email, check supplier stock, confirm quotes, calculate tax/freight, or persist on a server. Add the next fields only after a concrete client case justifies the scope.
