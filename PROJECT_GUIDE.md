# Catalove Project Guide

## What this project is

Catalove is a self-service digital catalog link for local and social sellers who have multiple products, variants, preorder/custom details, or an existing audience on social media. A seller shares one stable Catalove link from Instagram, WhatsApp, Linktree, or other channels, adds products from a phone and routes buyers to WhatsApp or their existing checkout. The seller and buyer arrange local pickup/delivery/courier directly; Catalove does not provide courier dispatch, take a marketplace transaction commission, or promise to generate traffic.

The product has two related experiences:

1. **Catalove platform** — marketing, demo catalog, signup/admin, and future client onboarding.
2. **Seller catalog** — a tenant-scoped public catalog and its private editor under a store route.

SofizCake is a separate project and must not be changed while working in this repository.

## Product direction

- Build three connected business assets on a shared, practical foundation: commercial portfolio work, reusable commerce modules and a future self-service SaaS. Custom clients can use their own storefront/data provider and are not forced to migrate to Catalove's hosted service. The near-term flagship commercial demo is a clearly fictional, original custom-apparel experience; see [commercial research](docs/product/COMMERCIAL-RESEARCH.md).
- Keep first use simple: choose a starting catalog, add products, pick how buyers should continue, share one link.
- Foreground photo, product name, price and one primary buyer path. Keep variants, prep time, category, custom fields and presentation controls available as optional details. Use large touch targets, short labels and labeled icons.
- Free remains private sample preview with local draft only. Real products and public sharing require active Pro at Rp47.000/month; do not replace this with a free public plan.
- Area-based marketplace discovery is a future opt-in possibility after standalone catalog and seller flows are reliable. It is not current scope.
- A seller can enable more than one buyer path. A path is the product's process and destination, not only “WhatsApp on/off.” Examples: ask for a quote in WhatsApp, preorder with a requested date then confirm in WhatsApp, direct product inquiry, or an external checkout.
- Each product has one clear primary action selected from the store's enabled paths. Additional contact links may be secondary. Never present a WhatsApp handoff as a paid, booked, accepted, or confirmed order.
- Give sellers real control over product fields, imagery, brand colors, typography, supported layouts, sections, text blocks, and section order. The page editor is structured and responsive; do not create a brittle arbitrary x/y canvas.
- Preserve legacy settings and products. Invalid or old editor data must recover visibly and must never silently empty a catalog.
- Manual ready/preorder/unavailable states are descriptive. Stock is not reserved or decremented automatically.
- Do not promise traffic, free production hosting, unlimited uploads, an unmeasured monthly bill, or automatic sales lift.
- Use external audio URLs only if the feature is retained; require explicit playback and seller rights attestation. Never bundle tracks or autoplay.
- Supabase activation is deferred while local feature, commerce-engine and portfolio work continues. Preserve its integration and production-readiness gates; never simulate hosted auth, publishing, payment or persistence.

## Current architecture

- Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 3.
- Supabase Auth/Postgres/Storage through server routes and tenant-scoped services.
- Public storefront routes, catalog/product routes, admin routes, and JSON API routes live under `src/app`.
- Product fields/types are in `src/types/catalove.ts`; legacy bakery types re-export those types.
- Catalog persistence and local preview behavior are in `src/lib/services/cake-service.ts` and `src/lib/services/catalog-mode.ts`.
- Storefront settings and debounced save/sync behavior are in `src/lib/business-settings.ts` and `src/app/api/settings/route.ts`.
- Section ordering helpers live in `src/lib/canvas-sections.ts`; render/registry lists currently span `src/components/storefront/PricingSection.tsx`, `src/app/(storefront)/page.tsx`, and `src/components/storefront/LiveCustomizerDock.tsx`.
- Product-specific question fields and bounded custom quote rules are sanitized in `src/lib/product-request-fields.ts`; estimate arithmetic is isolated in `src/lib/quote-estimator.ts`. Keep estimates provisional and carry the saved quote-rule version into buyer WhatsApp drafts.
- Admin product pages are in `src/app/(admin)/admin/products`; seller settings are in `src/app/(admin)/admin/settings/page.tsx`.
- SQL migrations and database policy tests live in `supabase/migrations` and `supabase/tests`.
- Product intent and source wording: [Product Vision](docs/product/PRODUCT_VISION.md). Requirements and design history: [Catalog Creator PRD](docs/superpowers/specs/2026-12-08-catalove-catalog-creator-prd.md), [requirements JSON](docs/product/catalog-creator-requirements.json), [MVP roadmap](docs/product/catalog-creator-mvp-roadmap.md), and [implementation plan](docs/superpowers/plans/2026-12-08-catalove-editor-and-buyer-flow.md).

## Run locally

```bash
npm install
npm run dev
```

The local server normally serves `http://localhost:3000`. If the browser shows a stale Next.js chunk error, stop the dev server and move the generated `.next` directory aside, then restart; do not alter source files to fix a stale cache.

Relevant project commands:

```bash
npm run lint
npm test
npm run build
```

Tests use the repository's `tsx` scripts and `assert`; add a script to the `test` chain when adding a new standalone test. Some readiness scripts require a configured database and should not be run against production data without an explicit safe test setup.

## Working agreements for future agents

1. Start with `git status`, `git log`, and this guide. Preserve uncommitted work from the user or another agent; inspect diffs before editing.
2. Confirm the repository is `Catalove`. Do not switch into or modify SofizCake.
3. Trace a bug from UI state through service/API/persistence before changing behavior. Do not infer a root cause from a screenshot or prior agent hypothesis.
4. Use focused tests for domain changes and inspect the rendered desktop/mobile UI for interface changes. Never say a live deployment or database is verified based only on local tests.
5. Keep edits tenant-scoped and compatible with the current `content_config`/product schema. New SQL must be additive and tested locally; do not apply remote migrations or deploy unless asked.
6. Keep credentials out of source, screenshots, logs, output, and commits. Use local environment variables only; do not print their values.
7. Use the product docs as the current scope. Update PRD, JSON requirements, roadmap, and this guide when a core capability or release gate changes.
8. Security hardening is a separate follow-up after the catalog build scope; until then preserve current security controls and do not weaken authentication, authorization, RLS, or rate limits.

## Current release truth

The public site is a preview. Do not imply that Catalove accepts real client orders or payments unless current deployment, database migrations, tenant isolation, backups/recovery, media limits, privacy terms, monitoring, and an end-to-end order path have been verified. The demo catalog must remain clearly separate from real seller data.

## How to continue

For a full takeover across the remaining catalog build, start with the [Catalove orchestrator handoff](docs/HANDOFF-CATALOVE-ORCHESTRATOR.md). It records the current worktree evidence, buyer/server cost model, implementation sequence, and acceptance checks.

1. Read the current statuses and exit criteria in the roadmap.
2. Select the earliest incomplete milestone; do not skip reliability work for cosmetic work.
3. Write a failing regression test for a confirmed behavior gap, implement the smallest fix, then run the relevant test, lint, and build checks.
4. Inspect on a phone-sized and desktop viewport. Verify settings survive reload where persistence is intended and that errors remain visible when saves fail.
5. Update the roadmap checkboxes/status and note any release blocker in `docs/product/`.
6. Deployment is authorized after verification by the project owner. Confirm Git branch/remote and Vercel project before pushing; report live database, payment and production readiness separately from a successful preview deployment.
