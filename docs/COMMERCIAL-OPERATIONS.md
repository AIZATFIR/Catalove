# Catalove: operating the first client catalogs

This runbook is for the first managed-service stage. Tenant routing, `store_id` on client records, Row Level Security (RLS), per-store and shared image quotas, onboarding and cross-store isolation checks are implemented in code. A remote check on 28 November 2026 confirmed the first ten migrations matched history then. Migrations added after that date have not been verified against the live project because the current CLI session cannot reach Supabase. At that historical check, migration seven blocked writes from the public sample showcase, migration eight added a global database-level order-intake switch, migration nine capped Catalove-hosted images at 750 MiB across the shared preview project, and migration ten restricted order-writing RPCs to the trusted server. Production remains **not ready for real customer data**: the project is Free, has no verified owner membership or order history, and backup/restore, Cloud Run, current remote migration history, legal terms, and a real deployed transaction path are not verified. A seller UI filter alone does not isolate client data.

## Recommended service shape

For the current early-access release, Free is a preview workspace only and new public signup is closed by default until Supabase CAPTCHA is configured and verified. Do not direct real customer orders to it until a production host, backup/restore, owner recovery, and the deployed order journey are verified. The public site must state both conditions clearly; see [buyer and hosting model](SELLING-CATALOVE.md).

| Tier | What the client receives | Honest limits / revenue |
|---|---|---|
| Free preview | One capped catalog workspace, up to 25 products and 50 uploaded photos / 100 MiB per catalog; shared hosted-image pool is capped at 750 MiB | No automatic charge; upload pauses at the shared pool cap and existing files are not silently deleted. Use sample data until production and recovery are verified. |
| Business — setup satu kali mulai Rp299rb | Guided setup and customization scoped via WhatsApp | Indicative setup fee; monthly hosting/operations and optional domain are separate written quote items. |
| Enterprise — setup satu kali mulai Rp799rb | Custom branding and setup scoped with the client | Indicative setup fee; quote scope, delivery date, revisions, and recurring infrastructure cost in writing. |

Do not sell “unlimited” storage, products, traffic, support, or custom work. Keep free useful but capped. A free catalog should export to a common format and have an understandable cancellation path. The owner needs a cost dashboard and a support-time record before deciding final limits. The setup price is collected once under the accepted quote; the recurring server/operations service fee starts only on the agreed activation date. The site currently accepts neither payment nor production onboarding.

## Client onboarding and release

1. **Intake:** confirm the business contact and preferred WhatsApp; collect store name, products, prices, variants, ready/pre-order status, lead times, fulfillment options, and social links. Record actual unit counts separately with the merchant; Catalove does not track or deduct them automatically.
2. **Content rights:** client confirms they own or may use the photos, logo, and copy. Record the confirmation. Do not copy other catalogs' imagery.
3. **Build:** create from an industry preset. Resize images, add useful alt text, and ask the client to review names, prices, availability, ordering, and mobile layout.
4. **Approval:** send preview URL. Obtain explicit approval of prices and order/contact details before making it public.
5. **Handover:** show how to change availability and lead time, hide a product, respond to WhatsApp orders, and request support. Explain that the merchant confirms current unit counts. State the support contact and expected response window in writing.
6. **Monthly operations:** review database and image usage, backups, failed uploads, error logs, and time spent supporting each client. Alert before a client reaches a cap; offer an upgrade or export instead of silently deleting data.
7. **Exit:** follow the [manual offboarding runbook](CLIENT-OFFBOARDING.md): verify the owner, export catalog and order data, agree retention, suspend public access, remove media, delete tenant rows, and verify completion. Keep a deletion record without retaining customer order details.

## Production and data rules

- Current intended production host is Cloud Run Jakarta; it is not deployed. A Vercel PR preview exists, but the preview is access-protected and the current public production URL does not serve this branch. Review the chosen host's current commercial terms and project billing before the first paid customer.
- Use a paid Supabase production project for real orders. The Free project can pause after a week of low activity and lacks automatic backups. Keep the project owner account under Catalove control and enable spend/usage alerts.
- At the last successful remote check on 28 November, the dedicated Catalove Supabase project was Free; its first ten migrations were applied, its photo bucket was empty, and it had one published showcase store with six active sample products, zero owner memberships, and zero order requests. This is historical evidence, not a current-state claim. Migration history after that check, present storage/account counts, Cloud Run, and billing have not been verified. Treat the app as a preview until remote state, owner access, production hosting, and the real order journey are checked.
- Never reuse SofizCake’s Supabase project, credentials, buckets, or database. Catalove secrets remain server-side and separate.
- Keep customer orders private. They include phone numbers and may include addresses/notes. Limit access, collect only what fulfillment needs, do not use order contacts for ads, and agree on retention and deletion with the client.
- Seller-managed checkout links open on the seller's platform. The seller must own the destination and handle its terms, price, payment, digital delivery, privacy, refunds, and customer support; Catalove does not verify payment or fulfillment.
- Product photos are intentionally public in the current bucket. Never place invoices, identity documents, or private customer photos in that bucket.
- Upload errors must remain visible. Never label browser-only or base64 content as a hosted image.
- Before onboarding store #2 into a shared project, prove with separate test accounts that one tenant cannot read, change, export, or delete another tenant’s catalog, settings, media, or orders.

## Free plan and ads

Do not place third-party ads in the client’s product pages, cart, or WhatsApp handoff. It competes with the merchant’s conversion, damages brand trust, and adds ad-policy responsibilities for user-generated pages. Keep “Powered by Catalove” as the free-tier attribution instead. After Catalove has meaningful discovery traffic, test clearly labeled sponsored cards only on a Catalove-owned discovery feed; make sponsorship opt-in for featured clients and moderate listings. Treat ad revenue as optional upside, never as the budget supporting uptime or backups. Exact implemented quotas and deploy steps live in [Cloud Run deployment](CLOUD-RUN-DEPLOYMENT.md).

## Cost model to check monthly

Current provider list prices are recorded in [research report](COMMERCIAL-RESEARCH.md); recheck them before setting or renewing customer prices. Record actual monthly usage and calculate the first paid pilot's service floor with the [pilot cost worksheet](CATALOVE-PILOT-COSTING.md). Do not guess a hosting fee before Cloud Run and production usage are measured.

Track these separately:

- Cloud Run compute/networking and Artifact Registry image retention.
- Database compute, storage, egress, backup tier, and project count (Supabase).
- Image storage, delivery, transforms, and requests (Supabase Storage first; compare Cloudflare R2 only with measured data).
- Custom domains and email/notification providers.
- Human setup/support time and client-specific customization.

Use one shared database only after multi-tenant controls are complete. One Supabase project per free client is not a sustainable default because projects carry separate database compute. If a client needs stronger isolation, price a dedicated project and backups as part of a premium plan.

## Launch gates

- [ ] Catalove has a named operational owner and dedicated cloud project; Cloud Run deployment and billing alerts are active.
- [x] Dedicated Catalove Supabase project and first ten migrations were verified remotely on 28 November 2026; checks then confirmed public order intake was disabled, browser order RPCs were revoked, and the shared image cap was 750 MiB. This is historical evidence only; later migrations and current state are unverified.
- [x] Seventh migration blocks public sample-showcase order writes and matches remote history (28 November 2026).
- [x] Eighth migration applied and verified remotely; public order intake remains disabled until production gates pass.
- [x] Ninth migration applied and verified remotely; shared uploaded-image usage is capped at 750 MiB while the project remains on Free. Raise the cap only after upgrading storage and deciding the accepted spend limit.
- [x] Tenth migration applied and verified remotely; public and authenticated users cannot call order-writing RPCs, while the trusted server can. Public order intake remains disabled.
- [ ] Before enabling order intake, add and test abuse controls for the public order API that work across instances; verify the API derives product prices from the database and the server-only RPC migration is applied.
- [ ] Owner login and membership are verified; choose an appropriate paid plan, configure cost alerts, and practice backup/restore before any real orders.
- [x] Public signup is closed by default in the app and the store-creation API; the switch requires both an explicit build setting and a Turnstile site key.
- [ ] Before opening public signup, configure Cloudflare Turnstile in Supabase Auth and provide the public site key at build time; test signup/login and verify the privacy notice. Do not store the Turnstile secret in the app or Cloud Build.
- [x] Tenant schema, route-to-store mapping, RLS on tenant-owned tables, and tenant-scoped media quotas are implemented in the migration.
- [x] Cross-tenant database checks and tenant-scoped API tests for catalog, settings, orders, uploads, export, and admin actions.
- [ ] Client terms and privacy notice: plan caps, recurring fees, support scope, data ownership/export, cancellation/deletion, photo/content rights, actual providers, retention, and incident contact. Complete the [Indonesia legal-readiness checklist](INDONESIA-LEGAL-READINESS.md): confirm operator identity, NIB/KBLI, PSE registration applicability, and the PDP Law roles and Singapore data-transfer safeguards with OSS/Komdigi or qualified local counsel before commercial launch.
- [ ] Client terms identify merchant/Catalove responsibilities, data retention/deletion periods, approved service providers, support contact, and incident escalation; public privacy text must match active production providers.
- [ ] Until self-service cancellation is shipped, assign one Catalove operator to use the manual [offboarding runbook](CLIENT-OFFBOARDING.md) for every client exit.
- [x] Internal first-response and data-incident runbook drafted in [incident runbook](CATALOVE-INCIDENT-RUNBOOK.md); it does not claim an operator or tested recovery.
- [ ] Name an incident owner and backup, publish the contact, and rehearse notification and recovery steps before onboarding.
