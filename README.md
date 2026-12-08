# Catalove

Catalove is a multi-tenant product catalog and storefront for small businesses. A merchant can publish a catalog, manage products, variants, ready-stock/pre-order status and lead time, and capture an order before opening a pre-filled WhatsApp message. Catalove does not track or deduct unit inventory automatically and does not process payment.

The repo contains the tenant-aware application, database migrations, image quotas, store export, and Cloud Run build/deploy pipeline. The dedicated Catalove Supabase project (`vrugrxcajlkhsvmnayfc`) has ten migrations applied and matching remote history as of 28 November 2026. Migration eight blocks every tenant order by default until production is ready; migration nine caps Catalove-hosted images at 750 MiB across the shared preview project; migration ten restricts order-writing RPCs to the trusted server. Remote checks confirm the order gate is off, browser RPC access is revoked, the cap is private to operators, and the bucket currently has no uploaded objects. The project has one published Free showcase store, six active sample products, and no memberships or order requests. It is still a preview setup: the project is on Free, no Catalove owner membership exists yet, no Cloud Run deployment or backup/restore drill is verified, and the current Vercel production URL is not serving this branch. Do not use it for real client orders.

## Project documentation

- [Orchestrator handoff](docs/HANDOFF-CATALOVE-ORCHESTRATOR.md): current worktree state, remaining build scope, server-cost model, and verified acceptance criteria.
- [Product vision](docs/product/PRODUCT_VISION.md): the owner’s goal, product promise, decision order, and release truth.
- [Project guide](PROJECT_GUIDE.md): architecture, current limitations, local workflow, and continuation rules.
- [Catalog Creator PRD](docs/superpowers/specs/2026-12-08-catalove-catalog-creator-prd.md): product scope and reliability contract.
- [Structured requirements](docs/product/catalog-creator-requirements.json): machine-readable acceptance criteria.
- [MVP roadmap](docs/product/catalog-creator-mvp-roadmap.md) and [implementation plan](docs/superpowers/plans/2026-12-08-catalove-editor-and-buyer-flow.md): build sequence and release gates.

## Local development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

With no valid Supabase configuration, the app uses demo data and browser-local settings. That mode is for UI development only: changes do not sync between devices, uploads are unavailable, and orders are not durable.

Run the automated suite and production build with:

```bash
npm test
npm run lint
npm run build
node scripts/smoke-standalone.mjs
```

Before changing the tenant migration, run its PostgreSQL integration checks with Docker available:

```bash
npm run test:tenant-db
```

## Production architecture

- Next.js standalone container on Google Cloud Run in Jakarta (`asia-southeast2`).
- One Catalove-owned Supabase Pro project for Postgres, Auth, and public product images; every merchant row is scoped by `store_id` and RLS.
- Free catalog limits are enforced in the database: 25 products, 50 images, 2 MiB per image, and 100 MiB total image storage.
- Orders include customer contact and fulfillment details. Keep them private; the merchant can manage its own orders. Public order lookup uses a high-entropy reference.
- Products can link to a seller's HTTPS checkout page. Payment, digital-file delivery, refunds, and the external platform's privacy terms stay with the seller; Catalove does not process them.
- Product photos are public by design. Never upload invoices, identity documents, or private customer photos.
- No third-party ads are injected into client storefronts. Free catalogs show Catalove attribution. Business and Enterprise setup fees start at Rp299rb/Rp799rb and are one-time starting prices; a separate monthly server/operations fee and optional domain must be quoted and accepted in writing before production work. Catalove pays the shared provider bill; clients pay Catalove only as agreed. The current site is preview-only and accepts no payment or production orders.

Do not use SofizCake's Supabase project, secrets, storage, or database for Catalove.

## Configure the production Supabase project

Use the dedicated Catalove Supabase project only for preview/testing until its owner account, plan, backups, and recovery are verified. It is currently on Free and may pause after inactivity; it has no automatic backups. Keep project access and recovery under Catalove control.

1. The dedicated project is `vrugrxcajlkhsvmnayfc` in Singapore. Confirm the ref in the dashboard and keep the project under Catalove's owner account. Set the production site URL and redirect URLs for the final Catalove domain.
2. Ten migrations are applied remotely as of 28 November 2026. Migration eight adds a database-level order-intake kill switch, currently off; migration nine sets a global 750 MiB image cap for the shared preview project; migration ten restricts order-writing RPCs to the trusted server. For future migrations, confirm the linked project ref, inspect the exact dry-run set, then apply under the existing project authorization. Use `--skip-vault` if Supabase CLI hangs while syncing Vault; this skips secret synchronization, not the SQL migration. Keep `--remote` on both commands so the CLI does not target the local database:

   ```sh
   npx supabase login
   npx supabase link --project-ref vrugrxcajlkhsvmnayfc
   npx supabase db push --remote --dry-run --skip-vault
   ```

Review the linked project ref and pending migrations. If either does not match, stop and correct the link. Supabase CLI targets the local database by default, so keep `--remote` on both commands. To apply after the dry-run is correct, use `npx supabase db push --remote --skip-vault --yes`. `--skip-vault` avoids a hanging Vault sync and does not skip SQL migrations. Do not apply migration files in SQL Editor: direct SQL bypasses Supabase migration history and can leave future deploys out of sync.
3. Create the Catalove operator in Supabase Dashboard → Authentication → Users. Use an email you control, set its password in the dashboard, and confirm the account. Do not put its password or email in Git or chat. The current project has zero `store_memberships`; no account can manage the seeded Catalove showcase store yet.
4. From this repository, run `node scripts/bootstrap-catalove-owner.mjs` in a trusted interactive terminal. The script explicitly targets `vrugrxcajlkhsvmnayfc`, asks for the already-verified email locally, confirms there is exactly one `catalove` store and one verified matching account, requires you to type `GRANT OWNER`, then checks the resulting membership. It does not read a service-role key. It uses your logged-in Supabase CLI access; cancel if the target or account is not the one you expect. Sign in at `/admin/login` and verify that the owner can manage only the Catalove showcase. The migration chain created the `catalove` tenant and seeded clearly labeled showcase products; new client stores are not seeded. Do not edit the seeded UUID or run this migration chain on a database containing another business.
5. The local preview currently returns `200` from `/api/health`, and public reads return the showcase catalog. This does not prove the Vercel production deployment or owner operations. Before routing real visitors, verify production `/api/health`, owner login, image upload/deletion, a test order round-trip, export, and cross-store isolation on the actual deployed URL.

Keep `SUPABASE_SERVICE_ROLE_KEY` out of browser code and source control. Public `NEXT_PUBLIC_*` configuration is passed to the image build; the service-role key is stored in Secret Manager for runtime use.

## Deploy to Cloud Run

Read [Cloud Run deployment and recovery](docs/CLOUD-RUN-DEPLOYMENT.md) and set up the Catalove-owned Cloud project, Jakarta Artifact Registry, runtime service account, and Secret Manager permission. GitHub Actions checks lint, app tests, PostgreSQL migrations/isolation, production build, and standalone route/CSS smoke tests. `cloudbuild.yaml` runs app tests and the production build inside the container build, pushes the commit-tagged image, then deploys that exact image to Cloud Run.

For the first deploy, authenticate the Google Cloud CLI and set Cloud Build substitutions for the Supabase URL, anon key, project ref, Turnstile site key, and `_CATALOVE_SIGNUP_ENABLED` (`false` until CAPTCHA is configured in Supabase Auth). Store the matching Turnstile secret only in Supabase Auth settings, never in Cloud Build or the repository. Verify signup in production before enabling it. Then run:

```bash
gcloud builds submit --config cloudbuild.yaml \
  --substitutions=_SUPABASE_URL='https://PROJECT.supabase.co',_SUPABASE_ANON_KEY='PUBLIC_ANON_KEY',_SUPABASE_PROJECT_REF='PROJECT_REF',_TURNSTILE_SITE_KEY='PUBLIC_SITE_KEY',_CATALOVE_SIGNUP_ENABLED='false' .
```

After validating that deployment, configure a Cloud Build GitHub trigger on the protected production branch with the same public substitutions. Do not connect this repo to a Vercel production deployment for the hosted-client service model; the commercial review found its current terms unclear for third-party storefront hosting. Recheck provider terms before the first paid client.

## Client operations and launch gates

Review the [buyer and hosting model](docs/SELLING-CATALOVE.md), [quote template](docs/CATALOVE-QUOTE-TEMPLATE.md), [pilot cost worksheet](docs/CATALOVE-PILOT-COSTING.md), [Indonesia legal-readiness checklist](docs/INDONESIA-LEGAL-READINESS.md), [Cloud Run pilot cost guardrails](docs/CLOUD-RUN-DEPLOYMENT.md#pilot-cost-guardrails), [commercial research](docs/COMMERCIAL-RESEARCH.md), and [operations runbook](docs/COMMERCIAL-OPERATIONS.md) before onboarding clients. These cover the WhatsApp quote flow, plan caps, pricing honesty, measured hosting costs, PSE/PDP readiness, media and order privacy, export/cancellation, backups, incidents, and ad placement.

Do not call the service production-ready until a dedicated Supabase project has the migrations applied, Cloud Run is deployed under Catalove billing, a restore has been practiced, the real order path works, and the owner has published support, retention, and client terms. The public privacy notice and provider list must match the infrastructure actually active in production.
