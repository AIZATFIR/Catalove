# Catalove deployment on Google Cloud Run

This repository ships as a container for Catalove's hosted, multi-tenant catalog service. The app is designed to run in Jakarta (`asia-southeast2`) and use a dedicated Catalove Supabase project for Auth, Postgres and product-image storage. Keep the cloud account, Supabase project, billing alerts and recovery contacts owned by Catalove.

## Before the first deploy

1. Use a dedicated Catalove Supabase project in a region close to expected customers. The current project is Free; use it only for preview/testing because Free projects can pause after one week of inactivity and have no automatic backups. Upgrade and configure recovery before accepting real orders. Never use SofizCake's project or credentials.
2. Run `npm run test:tenant-db` locally with Docker available. A remote check confirmed the first ten migrations matched the dedicated project's history on 28 November 2026. Migration eight creates a database-level public order switch defaulting off; migration nine creates a global 750 MiB cap for uploaded catalog images while the project is on Free; migration ten restricts order-writing RPCs to the trusted server. Those remote checks confirmed order intake was disabled, anon/authenticated could not invoke order-writing RPCs, service_role could, and the image bucket was empty. Migrations added later and current remote state are not verified. Before any future schema change, run `npx supabase db push --remote --dry-run --skip-vault`, confirm the linked ref and exact pending files, then apply with `npx supabase db push --remote --skip-vault --yes` under the existing project-approval authorization. Keep `--remote` on both commands; Supabase CLI targets the local database by default. Do not apply migration files directly in SQL Editor; that bypasses migration history. `--skip-vault` avoids secret sync; it does not skip SQL migrations.
3. Create and verify the Catalove owner in Supabase Auth. The current project has zero `store_memberships`; grant the verified owner access to the showcase store using the controlled bootstrap procedure in the README, then verify a real admin login.
4. The migration chain created/configured the public `catalove-product-images` bucket with a 2 MiB per-object limit and JPEG, PNG and WebP MIME types. It seeded one published Free showcase store with sample products; current read-only checks found six active products, four active categories, ten image records, no memberships and no order requests. Merchant accounts remain separate. Product photos are public by design; private customer/order information must never go in this bucket.
5. Configure Supabase Auth site URL and redirect URL allowlist for the production Catalove domain, including `/auth/recovery?next=/admin/reset-password`. In the Password Recovery email template, use `{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=recovery` to link to the Catalove interstitial. Its button verifies the single-use token only after a person clicks, so email scanners do not consume it on page fetch. Test email delivery, recovery, and new-password flow on the actual domain. Until this is verified, user onboarding is a preview flow. See [Supabase recovery email templates](https://supabase.com/docs/guides/auth/auth-email-templates).
6. Public signup stays closed by default. Before opening it, create a Cloudflare Turnstile widget, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` as the public build substitution, enable CAPTCHA protection in Supabase Auth with the matching Turnstile secret, and only then set `_CATALOVE_SIGNUP_ENABLED=true`. Without both public values, the registration page and store-creation API reject signup. Keep the secret in Supabase Dashboard only; never add it to Next.js env vars, Cloud Build substitutions, or Git. Test signup and login on the production domain. See [Supabase CAPTCHA setup](https://supabase.com/docs/guides/auth/auth-captcha).
7. Create a Secret Manager version for `SUPABASE_SERVICE_ROLE_KEY` and grant access only to the Cloud Run runtime service account. Keep the AI route disabled by default. If Catalove later enables photo suggestions, store `GEMINI_API_KEY` in a separate Secret Manager secret and set `GEMINI_API_PAID_TIER_CONFIRMED=true` only after verifying a paid Gemini API tier, provider data terms, client disclosure, and request budgets. Never pass keys as Docker build arguments or commit them.
8. Review the selected Supabase plan costs and set billing/usage alerts. Pro pricing starts at US$25/month before tax/overages. This shared project is the baseline database/storage cost for all free catalogs; separate projects multiply compute cost.

## Pilot cost guardrails

- The checked-in Cloud Run deploy starts with request-based scaling from zero and a maximum of **3 instances** at 1 vCPU/1 GiB with concurrency 40. Google recommends starting at 3 as a cost-safety limit. Review latency, errors, and concurrency before raising it; a low ceiling can reject or delay traffic when all instances are busy. Cloud Run's maximum can be exceeded briefly during spikes or revision rollout, so it is not a guaranteed spending cap.
- After creating the Artifact Registry repository, apply [`infra/artifact-registry-cleanup-policies.json`](../infra/artifact-registry-cleanup-policies.json) in dry-run mode first. Review cleanup audit logs after the dry run, then activate the same policy. It keeps the five newest Catalove images for rollback and deletes matching images older than 30 days; cleanup runs periodically and may take about a day to take effect. Keep any separately tagged release image only if the cleanup rule is updated to preserve it.

  ```sh
  gcloud artifacts repositories set-cleanup-policies catalove \
    --project=CATALOVE_GCP_PROJECT_ID \
    --location=asia-southeast2 \
    --policy=infra/artifact-registry-cleanup-policies.json \
    --dry-run
  # After reviewing the dry-run audit logs, activate cleanup:
  gcloud artifacts repositories set-cleanup-policies catalove \
    --project=CATALOVE_GCP_PROJECT_ID \
    --location=asia-southeast2 \
    --policy=infra/artifact-registry-cleanup-policies.json \
    --no-dry-run
  ```
- Create billing alerts for the GCP project, but treat alerts-only budgets as notifications. Google Cloud spend-cap budgets can be configured for Cloud Run if the billing account is eligible; the cap applies monthly to Cloud Run only, uses estimated costs, and pauses Cloud Run after the threshold. Reporting latency can still create billed overage. The pause makes catalogs unavailable until an operator lifts the cap or the next budget period begins. It does not cap Supabase, Artifact Registry, or all network charges. Supabase has a separate Pro Spend Cap for selected quota overages, but it excludes compute; see the [pilot cost worksheet](CATALOVE-PILOT-COSTING.md).
- Pick a spend-cap amount only after you decide the maximum monthly loss you accept. No spend cap is activated by the repository, and no hard cap has been verified for Catalove.

### Cloud Run spend cap setup

For the first production project, configure this in Google Cloud Console so an operator can verify the selected project, service, amount, and enforcement mode before saving:

1. Open **Billing → Budgets & alerts → Create budget** on the Catalove billing account.
2. Select **Spend cap enforcement** (not **Alerts only**). Name it `Catalove Cloud Run cap`.
3. Scope it to exactly the Catalove GCP project and **Cloud Run** service. The budget must be monthly.
4. Enter a target below your maximum tolerable loss to leave room for reporting delay. Google enforces using gross estimated costs, and some overage may still be billed.
5. Review that notifications go to billing administrators and project owners, then save. Confirm the new budget appears as a spend-cap budget in the console.
6. Record who monitors it and how catalogs will be handled if Cloud Run pauses. A triggered cap stops new Cloud Run usage for the rest of the month; it can be manually lifted, and otherwise resets at the next period.

Only use the repository's `create-catalove-budget-alerts.sh` helper for a separate alerts-only budget. It cannot create a spend cap and an alerts-only budget cannot be converted into one. A Cloud Run spend cap is a guardrail for Cloud Run charges, not a hard cap on the whole Catalove bill: in-flight requests and persistent resources can still accrue costs, and Supabase, Artifact Registry, networking, domains, and support are billed separately. Review spend-cap eligibility and billing-account type in the console before relying on it.

Before deployment, create project-scoped email alerts with the guarded helper below. Choose the monthly alert amount yourself after deciding the Google Cloud budget; the script verifies that the project is already linked to the supplied billing account, refuses duplicate named budgets, and requires a typed confirmation. It changes only the Cloud Billing budget. The budget is **alerts-only** and does not stop charges. Do not use it as a hard spend cap.

```sh
bash scripts/create-catalove-budget-alerts.sh PROJECT_ID BILLING_ACCOUNT_ID MONTHLY_BUDGET_USD
```

The alert emails go to the billing account's default budget recipients. Verify those recipients and test delivery in Cloud Billing after creation. Supabase remains a separate bill and needs separate usage alerts.

Official references, checked 28 November 2026: [Cloud Run maximum instances](https://docs.cloud.google.com/run/docs/configuring/max-instances), [Artifact Registry cleanup policies](https://docs.cloud.google.com/artifact-registry/docs/repositories/cleanup-policy), [Cloud Billing budget alerts](https://docs.cloud.google.com/billing/docs/how-to/budgets), and [Cloud Billing spend caps](https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps).

## Build and deploy

Install and authenticate the Google Cloud CLI, select a Catalove-owned billing project, then enable Cloud Run, Cloud Build and Artifact Registry APIs. Create the Jakarta Artifact Registry Docker repository named `catalove`, a dedicated runtime service account named `catalove-runtime`, and a Secret Manager secret named `CATALOVE_SUPABASE_SERVICE_ROLE_KEY`. Grant the Cloud Run runtime service account `roles/secretmanager.secretAccessor` on that secret. Grant the Cloud Build identity permission to push images, deploy Cloud Run, and act as the runtime service account (`roles/artifactregistry.writer`, `roles/run.admin`, and `roles/iam.serviceAccountUser` as appropriate to the project policy).

The checked-in [`cloudbuild.yaml`](../cloudbuild.yaml) builds an immutable image tagged by Cloud Build ID, runs the project test suite and Next.js production build inside the image build, pushes that image to Artifact Registry, then deploys the exact image to Cloud Run. It passes public browser values for Supabase, Turnstile, and the explicit signup switch during the build; the Supabase service-role key enters the running service from Secret Manager, while the Turnstile secret stays in Supabase Auth settings. Leave signup disabled for the first release until CAPTCHA is configured and verified. Run once manually to validate the project:

```sh
gcloud builds submit --config cloudbuild.yaml \
  --substitutions=_SUPABASE_URL='https://PROJECT.supabase.co',_SUPABASE_ANON_KEY='PUBLIC_ANON_KEY',_SUPABASE_PROJECT_REF='PROJECT_REF',_TURNSTILE_SITE_KEY='PUBLIC_SITE_KEY',_CATALOVE_SIGNUP_ENABLED='false' .
```

Configure the same substitutions on the Cloud Build GitHub trigger after the manual deployment works. Trigger deployments only from the protected production branch after tests pass. Do not enable AI by adding only a key: the route also requires `GEMINI_API_PAID_TIER_CONFIRMED=true`, after data terms, disclosure, and request budgets have been reviewed. Public `NEXT_PUBLIC_*` values are compiled into browser code and are not secrets; the service-role and AI keys must only come from Secret Manager at runtime.

## Release and recovery

- Run migrations before shifting traffic. Keep the last known-good Cloud Run revision and image tag so a bad app release can be rolled back without changing the database.
- Cloud Run's startup probe checks `/api/health`; the endpoint returns `200` only when the service-role connection can find the published Catalove tenant. It returns a generic `503` without exposing credentials or database error details.
- Confirm the store resolves at `/s/catalove`, public products load, a real order is persisted, and the owner can see/update only that store's orders.
- Keep the public privacy notice's processor list aligned with the providers actually active in production. Before routing traffic here, publish Google Cloud Run and Supabase as the production infrastructure providers and confirm the privacy contact and retention terms are current.
- Check logs for application errors and Supabase usage; set Google Cloud budget alerts. An instance ceiling limits concurrency/capacity but does **not** cap the bill. Network egress, image delivery, builds, and stored container images can still cost money.
- Supabase Pro daily backups are retained for seven days according to current plan details. Practice restoring a backup to a separate project before onboarding client data; never test recovery over the production database.
- Export each client's catalog before cancellation. Define order-retention and deletion timing in client terms, and delete that tenant's media after the retention period.
- Cloud Run's Jakarta region is Tier 2. Its free compute allowance is calculated using `us-central1` pricing; do not model the whole production stack as free. Supabase Pro remains a baseline fixed cost.

## Client model, free tier, ads

The database enforces current starter caps: 25 products, 50 product images, 2 MiB per uploaded image, 100 MiB of uploaded images per free catalog, and 750 MiB of uploaded images across the whole shared preview project. If the shared cap is reached, new uploads stop with a clear message; existing files are not silently deleted. The operator must upgrade storage, review spend and then raise the global cap before promising more hosted media. These are abuse/cost controls, not a promise of uptime or unlimited support.

Keep free catalogs genuinely useful with visible “Powered by Catalove” attribution. Do not inject third-party ads into client catalogs or the WhatsApp order path. That weakens merchant conversion and makes each user-generated storefront subject to publisher-policy compliance. If traffic later supports ads, test clearly labeled sponsorship only on Catalove-owned discovery pages, with opt-in and moderation; never count it as committed revenue before measured.

Business and Enterprise prices remain “mulai” prices discussed via WhatsApp. Agree on billing cadence, scope, ongoing hosting, domains, content updates and support before purchase. Do not market custom domains, analytics, team seats or removed attribution as available unless the feature is actually shipped.


## Preview order switch

Migration 202611290002_disable_orders_until_production.sql creates catalove_platform_controls with public_order_intake=false. When applied, public order forms stay hidden and database RPC/trigger paths reject writes until the operator explicitly enables intake. The application reads the database state; UI or API changes alone cannot bypass the database gate.

After Cloud Run, Supabase billing/recovery, owner access, privacy terms, and deployed end-to-end order checks are verified, the Catalove operator may enable intake in a trusted database session:

```sql
update public.catalove_platform_controls
set enabled = true, updated_at = now()
where control_key = 'public_order_intake';
```

Recheck the public forms and a test order, then remove test data. To return to preview, set enabled = false. Do not enable this flag on the Free preview project.
