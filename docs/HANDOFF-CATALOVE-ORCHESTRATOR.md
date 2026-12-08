# Catalove — Handoff for the Next Orchestrator

**Prepared:** 8 December 2026
**Repository:** `/home/aizatfir/Project/Catalove`
**Branch:** `catalove/hosted-catalog-platform`
**Role requested:** This file is context for the user's own next agent to take over as product/build orchestrator. Continue through implementation, integration, and verification. Do not stop after reviewing or writing plans. No agent was handed off by this document automatically; the user will give it to their chosen agent.

> Start here when taking over. Then read the linked product vision, project guide, PRD, requirements, roadmap, and implementation plan before editing.

## 1. Mission

Continue building Catalove until its core catalog creation and buyer handoff features work smoothly enough to use and demonstrate. Improve reliability, seller control, buyer clarity, and commercial trust. Complete and verify the remaining local features. **Deployment and pushing are out of scope for this handoff**; the user will handle them separately with their own agent/process.

**Do not declare success because the docs are complete or because the app builds.** Trace, implement, and verify the remaining accepted plan tasks against the actual UI and persistence behavior. Keep this handoff current as evidence changes.

## 2. Product intent — preserve this direction

Catalove is a **self-service product catalog for sellers who share products through social media and need buyers to ask, choose, or confirm before checkout**. It should be more useful and polished than sending a PDF/photo list or relying only on a bio-link page, while staying much simpler than commissioning a custom website for every revision.

Core promise:

> One stable link to a seller-controlled catalog that stays current and makes the next step clear.

### Latest owner request — keep this goal locked

The owner asked: “lanjutin ya selain deployment, urusin yg lainnya yg blm kelar. sampe bener2 kepake nya gmn ni catalove akhirnya,. mending km taro jelas. jelasin yg mw beli ntar gmn di web. kan masih abu2 di aku gmn urusan server nanti.,, soalnya biayaa itu”.

Interpretation for the incoming agent: finish the useful build work other than deployment, bring the catalog editor/buyer flow toward genuinely usable and verified behavior, and make the service purchase path and hosting costs understandable on the website. Do not treat the source vision below as marketing copy; preserve it as product direction and advance it only with evidence.

The owner's core requests, retained from the conversation and consolidated in [`PRODUCT_VISION.md`](product/PRODUCT_VISION.md), are:

> “catalog standar yg proper dah enak kek catalove.”
>
> “usernya punya kontrol interface” — ordinary catalog updates should not require a coder or a new custom website.
>
> “buat produk yg gabs dimasukkin ecommerce dan alurnya gt pesennya” — serve products where buyers need to ask, customize, preorder, or confirm before purchase.
>
> “feature drag2 dan edit catalog webnya ... blm pernah bener2 work mulus kek catalog creator dengan semua elemen web yg necessary bisa dicostum, section diganti2” — editor reliability and meaningful customization are core acceptance goals, not optional polish.
>
> “yg penting feature work, siap dipake dibeli.”

Preserve the full direction and the owner's other source phrases in `PRODUCT_VISION.md`; do not replace them with generic SaaS assumptions or claim broader market demand without validation.

The initial target is not “every business.” Start with sellers who already have an audience or referrals, manage several products/variants, and need to explain preorder, customization, availability, delivery, or other purchase details. Likely examples include custom bakery orders, florists/gifts, hampers, handmade products, made-to-order clothing, and similar sellers. Treat these as hypotheses until real sellers validate them.

The seller must be able to update their own products and catalog presentation from a phone, without asking a coder for routine changes. The editor should feel creator-like, with templates and meaningful control, but remain structured and dependable: add/remove/reorder sections; edit the actual content; work at mobile widths; recover drafts; and never make content silently disappear. Avoid rebuilding a brittle arbitrary-position canvas. Use the existing stack and accessible shadcn primitives where useful.

Buying process and destination are separate concepts. A seller can enable multiple reusable buying paths, assign one obvious primary action to each product, and configure where it leads. WhatsApp matters for Indonesian small sellers but must not define the whole product. The CTA may start a WhatsApp draft, open a seller-owned HTTPS checkout, or use another validated channel. Catalove must never claim that an inquiry is paid, reserved, accepted, booked, or confirmed when it is only a handoff.

Catalove helps an already-interested visitor browse and continue. **It does not promise traffic or sales growth.** Keep Free useful but capped; paid setup/branding is separate from recurring service/hosting. Ads are not a funding assumption. Never bundle copyrighted songs. Optional direct external audio URL was selected only if implemented safely, with explicit user play and seller rights confirmation; no upload/storage, autoplay, embedded player HTML, or server-side fetch.

Read the source record: [`PRODUCT_VISION.md`](product/PRODUCT_VISION.md). The owner’s own short quotes are preserved there; use them as intent, not as product copy.

## 3. Critical operating boundary: buyer, server, and costs

Explain the model in plain terms in UI and project docs, and keep it truthful:

1. **Now:** Catalove is a preview. The dedicated Supabase project was last reported Free, signup and real order intake are gated, backup/restore and current remote state are not verified. Do not invite real sellers to depend on it or collect payment/real buyer details.
2. **When client service is ready:** Catalove owns and pays the shared production server/provider bill. The client does not create a Supabase/Google Cloud account and must never receive a surprise provider invoice. Catalove charges only fees explicitly set out in the client’s written quote.
3. **One-time setup:** the displayed Business “mulai Rp299rb” and Enterprise “mulai Rp799rb” are indicative one-time setup starting prices, not a server plan, not a final quote, and not payment for indefinite hosting.
4. **Recurring service:** the monthly amount is deliberately **not set yet** because production infrastructure and real usage have not been measured. Before client acceptance, the quote must show Catalove’s fee, billing period, product/photo/traffic limits, what support/backup actually includes, optional domain/renewal, start date, cancellation/export, and any extra scope. The fee begins only on the agreed date. If Catalove cannot calculate and fund the recurring service cost, remain preview-only; do not sell production hosting.
5. **Domain:** optional; price, ownership, registration and renewal responsibility must be stated separately.
6. **Request-to-purchase flow:** visitor browses demo → asks about a plan via WhatsApp (an editable information request only) → when service is actually ready, Catalove qualifies needs → sends complete written quote → client explicitly accepts → only then paid setup/data intake starts → private draft → client checks pricing, imagery, mobile layout and handoff → client approves publication → owner receives editor/support/export handoff. No website auto-charge or binding purchase currently exists.
7. **Host:** Vercel is the current deployment target for the Catalove app. The repo’s longer-term direction for third-party hosted client catalogs is Cloud Run Jakarta + dedicated Catalove Supabase, which is still not operationally deployed/verified. This handoff excludes deploy/push. Do not silently change providers, upgrade paid plans, apply remote DB migrations, or open real client order intake.

### Purchase and server-cost clarity required in the website

- Keep the public offer easy to understand: what Catalove is, who it helps, what a seller receives, and what happens after they ask about a plan.
- State that “mulai Rp299rb” (Business) and “mulai Rp799rb” (Enterprise) are indicative one-time setup starting prices. Explain plainly what setup may cover and that final scope/price is quoted before work begins. These prices do not buy perpetual hosting.
- Explain the sequence: browse preview → send an information request via WhatsApp → discuss needs → receive a written quote covering setup and any recurring service/domain costs and terms → explicitly accept → only then begin paid setup and data intake. The inquiry CTA is not checkout, a binding order, or a charge.
- Explain server responsibility: Catalove plans to own/pay shared provider infrastructure; clients should not need provider accounts or receive surprise provider invoices. But Catalove has not measured production usage/costs, so recurring hosting/service price, limits, and included support/backup are not finalized. Do not imply live hosting is available until those are measured, priced, and verified.
- Make the pricing section, FAQ, WhatsApp prefilled message, quote template, and operational docs agree. Do not invent a monthly amount or imply ads will cover costs.
- A potential buyer must leave knowing what is known, what remains unpriced, and that no payment or production service starts until the written quote is accepted. Keep copy concise and scannable, especially on mobile.

Public PricingSection already contains preview status, plan starting prices, a fee breakdown, a server-cost disclosure, a WhatsApp inquiry, and FAQ. Inspect it before changing: improve contradictions or usability only with evidence. It currently states no payment/order production, signup is closed in this build, monthly service fee unset, and Supabase Pro from US$25 is a provider baseline shared by Catalove (not per client). Source details: [`SELLING-CATALOVE.md`](SELLING-CATALOVE.md), [`CATALOVE-PILOT-COSTING.md`](CATALOVE-PILOT-COSTING.md), [`CATALOVE-QUOTE-TEMPLATE.md`](CATALOVE-QUOTE-TEMPLATE.md), [`CLIENT-LIFECYCLE-AND-TRUST.md`](CLIENT-LIFECYCLE-AND-TRUST.md), [`COMMERCIAL-OPERATIONS.md`](COMMERCIAL-OPERATIONS.md). Treat prices/rates as dated research; browse official provider sources before updating changeable costs.

## 4. Project guide and product docs

Read these before implementation:

- [`PROJECT_GUIDE.md`](../PROJECT_GUIDE.md) — architecture, commands, safety and how to continue.
- [`PRODUCT_VISION.md`](product/PRODUCT_VISION.md) — owner intent, promise, no-go claims, release truth.
- [`Catalog Creator PRD`](superpowers/specs/2026-12-08-catalove-catalog-creator-prd.md) — accepted product behavior and quality bar.
- [`Requirements JSON`](product/catalog-creator-requirements.json) — machine-readable IDs/acceptance.
- [`MVP roadmap`](product/catalog-creator-mvp-roadmap.md) — milestones, gates and status.
- [`Implementation plan`](superpowers/plans/2026-12-08-catalove-editor-and-buyer-flow.md) — ordered actionable work and test evidence.

The plan is a live checklist. Update it and the roadmap only when a work item is actually verified.

## 5. Current repository facts at handoff

- Branch: `catalove/hosted-catalog-platform`.
- Recent committed history: `8ec1916 docs: refresh Catalove pilot cost references`, `7091e28 docs: specify Catalove catalog creator MVP`, `5f05870 feat: prepare Catalove preview and client onboarding`.
- There are **uncommitted changes** from the previous agent/user session. Preserve and inspect them. Do not reset, checkout, stash, or overwrite wholesale.
- Current `git status --short` before handoff:

  ```text
   M README.md
   M docs/product/catalog-creator-mvp-roadmap.md
   M docs/product/catalog-creator-requirements.json
   M docs/superpowers/specs/2026-12-08-catalove-catalog-creator-prd.md
   M package.json
   M src/app/(admin)/admin/products/[id]/page.tsx
  ?? PROJECT_GUIDE.md
  ?? docs/product/PRODUCT_VISION.md
  ?? docs/superpowers/plans/2026-12-08-catalove-editor-and-buyer-flow.md
  ?? src/lib/admin/
  ?? tests/product-edit-payload.test.ts
  ```

  Re-run `git status` at takeover; it is the authority if newer changes have arrived.

- **Latest orchestrator build & verification pass (same day, uncommitted worktree):**
  - Fixed active-product demo hydration in `src/lib/services/cake-service.ts` (`ensureMarketingDemoCatalog()` checks active product count so stale inactive items reseed on `/`, while tenant storefronts remain empty) with regression tests in `tests/catalog-mode.test.ts`.
  - Added recoverable section order helpers (`recoverCanvasSectionOrder`, `reorderCanvasSection`, `getAvailableCanvasSections`), ephemeral Undo/Redo history (`CanvasHistoryState`), observable sync states (`catalove-settings-sync-saving`), retry (`retryBusinessSettingsSync`), `beforeunload` warning, `aria-live` announcements, and dock publish/retry UI across `src/lib/canvas-sections.ts`, `src/lib/business-settings.ts`, `LiveCustomizerDock.tsx`, and `page.tsx` (`tests/canvas-sections.test.ts`, `tests/business-settings-sync.test.ts`).
  - Unified product create (`/admin/products/new`) and edit (`/admin/products/[id]`) validation, fields, universal copy, and multi-path store/product assignment via `src/lib/admin/product-edit.ts`, `src/lib/order-paths.ts`, and `src/app/(admin)/admin/settings/page.tsx` (`tests/product-edit-payload.test.ts`, `tests/order-paths.test.ts`).
  - Added product-specific WhatsApp buyer handoffs (`buildProductInquiryWhatsAppUrl` in `src/lib/utils/store-whatsapp.ts`), gated interactive inquiry details in `OrderForm.tsx`, and isolated showcase owner WhatsApp numbers in `DiscoveryFeed.tsx` and `catalog/page.tsx` (`tests/whatsapp-url.test.ts`).
  - Removed `public/audio/` bundled MP3s and legacy `Skiper25` / `playlist-data` / `BakeryMusicPlayer` files; added strict HTTPS external audio URL support with `preload="none"`, tap-only play, and required seller rights attestation (`src/lib/utils/external-audio.ts`, `ExternalAudioPlayer.tsx`, `Navbar.tsx`, `admin/settings/page.tsx`, `api/settings/route.ts`, `tests/external-audio.test.ts`).
  - Verified full `npm test` (41 test scripts exit `0`), `npx tsc --noEmit` (exit `0`), `npm run lint` (exit `0`), `npm run build` (exit `0`, 29/29 static pages), `git diff --check` (clean), JSON parse valid, and standalone SSR HTTP `200` on `/`, `/catalog`, `/admin/login`, and `/api/settings` on local port `3001` (later stopped).
  - **Open local/live blockers:** Interactive Chrome desktop (`1280x800`) and phone (`360x800`) browser walkthrough was blocked because Chrome remote debugging is not active (`DevToolsActivePort ENOENT`). Live Supabase migrations/RLS verification, tenant DB checks, security hardening pass, and deployment/push remain closed/deferred.

## 6. Required execution approach

Act as orchestrator. If parallel specialist agents are available and useful, assign independent read-only audits or isolated work; keep shared-file implementation owned by one worker at a time. Integrate every patch, inspect the combined diff, and run full verification. Do not let parallel agents edit the same central UI files simultaneously. If delegation is unavailable, do the same sequence yourself. The user asked the next agent to orchestrate through feature completion and testing.

For each behavior:

1. Re-check current branch/status/history and read relevant guide/plan.
2. Trace the complete path from user interface → state → service/API → persistence → public rendering. Establish a reproduction before hypothesizing.
3. Write a failing focused regression test first, confirm it fails for the named reason, then implement the smallest complete change.
4. Preserve tenant ownership, authentication, RLS, rate controls, existing persisted data and remote/live safety. Do not use SofizCake resources.
5. Check desktop and phone UI when behavior changes; keyboard/touch and reduced motion where relevant.
6. Run focused tests, full `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`; run tenant DB tests only with a known-safe local Docker DB. Report exact evidence and limitations.
7. Update the roadmap/plan checkboxes from actual evidence, not intention.
8. Do not deploy or push in this handoff. Complete local implementation and verification; report what remains for the user's separate deployment agent. Do not enable signup or real buyer orders, apply remote database changes, or incur new paid provider charges without explicit authorization and readiness evidence.

## 7. Implementation work still open

Use the implementation plan as full scope; known open work includes:

### A. Empty demo catalog and preview hydration

- Reproduce why homepage feed is empty despite `INDUSTRY_PRESETS.general` having active sample products.
- Trace `ensureMarketingDemoCatalog`, `readBrowserStorage`, `getProducts`, any route/store slug, local storage override keys, demo DB mode and inactive filters. Do not erase an intentionally empty seller catalog to fix the marketing demo.
- Add a regression fixture for the confirmed condition. Fix only the right boundary. Verify seeded demo products render and intentionally empty client catalog remains empty.

Relevant: `src/lib/services/cake-service.ts`, `src/lib/services/catalog-mode.ts`, `src/app/(storefront)/page.tsx`, `tests/catalog-mode.test.ts`, `src/lib/data/universal-presets.ts`.

### B. Section editor: reliable add/remove/re-add/reorder/publish

- Reproduce add-section disappearing/being unavailable, especially after remove and “Selesai Edit.”
- Trace draft/public order, `canvas_draft_order`, hidden IDs, registry/render list, settings save/hydration and public page. Current note: `Terapkan ke Beranda` publishes section order; users must understand draft vs public state.
- Add failing cases for add-after-remove, remove/re-add preserving config, repeated operations, invalid/empty legacy order recovery, failed settings sync/reload. Implement stable immutable operations with undo/retry as scoped.
- Test add, move, remove, re-add, reload, publish and failure recovery on desktop and 360px.

Relevant: `src/lib/canvas-sections.ts`, `tests/canvas-sections.test.ts`, `src/components/storefront/LiveCustomizerDock.tsx`, `src/app/(storefront)/page.tsx`, `src/lib/business-settings.ts`, `/api/settings`.

### C. Product editing parity and buyer paths

- Keep the optional product edit fix already in the worktree; review payload compatibility and real save/reload.
- Create form and edit form should share a field contract/validation eventually. Required editable fields include name, slug, category, tagline, description, badge, base/comparison price/price wording, specs/tags, active/featured, lead time, image, variants, fulfillment and order path.
- Add typed store-level multiple paths/destinations with legacy `workflow_mode` compatibility. Add product-level single primary process and separate destination using safe additive settings/data representation, validated persistence, and tests. Don't overload mutable slug/specs.
- Product-aware buyer action: product, variant/options, quantity, requested date, fulfillment, custom answers. The CTA must be singular and should open a WhatsApp draft only after user tap or a valid seller-owned HTTPS checkout.
- Existing showcase order intake must stay disabled; sample owner's phone must not become a client buyer destination.
- Verify old product's effective CTA remains unchanged when it has no new config.

Relevant: `src/types/catalove.ts`, `src/app/(admin)/admin/settings/page.tsx`, `src/app/api/settings/route.ts`, `src/components/storefront/OrderForm.tsx`, `src/components/storefront/DiscoveryFeed.tsx`, `src/lib/utils/store-whatsapp.ts`, product detail pages and existing product validators/services.

### D. Remove bundled songs; optional external audio if safe

- Trace all runtime/repo references first. Remove copyrighted/bundled assets and playlist references only when consumers are accounted for.
- If seller-supplied direct HTTPS URL remains in scope, use native audio, no autoplay, explicit tap, seller-rights confirmation, no upload/storage, no server fetch, block unsafe schemes and local endpoints. Failure must not break browsing.
- Add tests for accepted and rejected URL forms.

Likely references: `Navbar.tsx`, `BakeryMusicPlayer.tsx`, `skiper25.tsx`, `playlist-data.ts`, `public/audio/`.

### E. Sales and service clarity

- Existing `PricingSection` is detailed. Review actual display and mobile experience; do not add redundant walls of copy. Ensure a first-time potential buyer quickly sees: what Catalove does, who it fits, current preview status, what Rp299k/Rp799k pays for, what it does not include, why server fee is unset, who owns/pays shared infrastructure, how quote and written consent work, and that inquiry is not purchase.
- Preserve honest unit economics: Supabase Pro baseline is one shared Catalove cost (not per catalog); Cloud Run/storage/egress/operations add unknown usage costs; one-time setup cannot guarantee ongoing service. Don't invent a monthly user price or assume ads fund it.
- If the cost is not safely calculable, the current answer must remain preview-only. A quote must have all recurring costs, limits, dates and exit terms before acceptance.
- Align public copy, FAQ, pricing WhatsApp message, sales/runbook docs and offer template; no contradictions between Business/Enterprise items and actual implemented capabilities.

### F. Verify full catalog creator contract

- Close all acceptance criteria in PRD/JSON/plan that are in build scope: all editable elements have a working persistence path; section registry is canonical; IDs stable; add/remove/re-add/reorder/hide/show/undo are recoverable; save state visible; mobile editor does not lose controls; preview matches public state; buyer handoff uses configured primary path; no bundled audio.
- Use actual UI/browser journeys, not only pure unit tests. Test reload/persistence and a deliberately failed save when a safe local setup exists.
- If implementation has gaps that need live Supabase or deployment, do all local work first, document exactly which remote fact/action is missing, and keep production gate closed.

## 8. Security and deployment boundary

The user deferred broad security hardening until build is complete. Do not perform an expansive security audit now, and **never weaken or remove existing protections**. Preserve API-key secrecy, auth/authorization, tenant checks, rate limits, RLS, SQL parameterization and XSS protections. Once feature build is complete, report security hardening separately as the next required phase.

Deployment/pushing are out of scope for this handoff. The user will pass this MD to their own agent for build work. Do not treat the build request as authorization to apply remote Supabase migrations, upgrade billing, enable signup, accept real orders, create clients, or make legal/financial commitments; keep those gates closed unless separately authorized and ready. Hand off concrete code/doc state, not credentials. Never request or repeat tokens/passwords.

## 9. Acceptance evidence before handing back

At minimum, be able to show:

- A clean `git diff --check`; JSON/config parses.
- Focused tests for each reproduced bug, then full suite, typecheck, lint, build with exit codes.
- Browser evidence at phone and desktop for demo data, editor add/remove/re-add/reorder/undo/publish/reload, product edit/reload, configured buyer path and WhatsApp/external handoff.
- A written, easily understood “what you pay and when” explanation consistent across site and seller docs.
- An updated roadmap with evidence and explicit unresolved production gates.
- No changes in SofizCake, no unintended remote data changes, no deployment, and no unsupported claims that Catalove is production-ready. State exactly what was verified and what still needs deployment/live checks.

## 10. First actions for the incoming agent

1. `cd /home/aizatfir/Project/Catalove`.
2. Run `git status --short`, `git diff --stat`, `git diff`, `git log -5 --oneline`. Preserve every in-progress change above.
3. Read `PROJECT_GUIDE.md`, this handoff, `PRODUCT_VISION.md`, PRD, requirements JSON, roadmap and plan.
4. Check active dev server/browser without killing unknown sessions. Reproduce the empty feed and capture the storage/API condition.
5. Resume the earliest open item in the implementation plan. Do not start with broad redesign or more planning.
6. Keep going until every local feature that can be built is implemented and verified. Record external blockers precisely. Do not deploy/push; leave that work to the user's own agent. Keep remote database, billing, signup, and real-order gates closed unless separately authorized.
