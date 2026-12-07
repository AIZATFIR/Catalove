# How to sell Catalove honestly

Last reviewed: 6 December 2026

## Initial customer hypothesis

Start with small product businesses that already sell through social media and WhatsApp, have enough products or variants that chat-based browsing gets messy, and need to update photos, prices, ready/pre-order status, or preparation time themselves. Catalove's current fit is a shareable visual catalog that helps buyers browse before contacting the seller; it is not yet a payment, fulfillment, or automatic inventory system. Treat this segment as a hypothesis until merchants use the pilot and confirm the value. Digital-only sellers who need payment collection, protected downloads, or automatic file delivery are not the first target because those workflows are not implemented.

## What the website offers today

- **Free preview:** the public demo can be explored without an account. New account signup is closed in the current build until Turnstile is enabled in Supabase Auth and the public signup switch is deliberately enabled at build time. When open, the capped catalog editor has no automatic charge. Hosted uploads are capped per catalog and globally across the shared preview bucket; if shared capacity fills, new uploads pause and existing files are not silently deleted. Until production hosting, backups, owner recovery, and a complete live order journey are verified, tell users to use sample data and not rely on it for important customer orders.
- **Business — setup satu kali mulai Rp299rb:** guided catalog setup/customization. Indicative starting price only; final scope and payment schedule go in the quote. This is not the production server bill.
- **Enterprise — setup satu kali mulai Rp799rb:** deeper branding and catalog curation. Also indicative; final scope and payment schedule go in the quote. This is not the production server bill.
- **No in-app purchase:** the WhatsApp button opens a draft inquiry. It does not send automatically, accept a contract, charge a card, or confirm an order.
- **No hidden hosting promise:** neither starting price includes hosting or a domain. Before paid work, the written quote must specify setup price, whether it is one-time or recurring, server/storage/domain charges and renewals, who pays each provider, scope, delivery date, revisions, support, cancellation, and export.

## Buyer journey

1. Visitor explores the public demo. It is a preview only; new Free account creation and real customer orders are not open now.
2. The buyer selects Business/Enterprise and opens WhatsApp. The prefilled message asks whether production service is available; it is only an inquiry and can be edited before sending.
3. **While production is not ready, Catalove records interest only. Do not accept payment, production order data, or a commitment to a launch date.**
4. Once production is ready, collect requirements and send a written quote. Break out the one-time package/setup work, monthly server-and-operations service fee, optional domain registration/renewal, payment dates, usage limits, support, backup/retention, export, cancellation, and scope.
5. The buyer reviews and accepts the complete quote in writing. Only then collect approved catalog content and agreed payment, and start paid setup.
6. Create a private draft and share a preview. The buyer verifies prices, ready/pre-order status, lead times, WhatsApp, image rights, mobile display, and order flow. The merchant confirms actual unit inventory; Catalove does not deduct it automatically.
7. Publish only after buyer approval and after hosting, backups, access recovery, and the real order journey are production-ready. Handover includes owner login, editing products and availability, reviewing requests, export, support contact, and cancellation route.

Never treat a WhatsApp draft or a verbal “looks good” as payment, approval to publish, or acceptance of recurring charges. The current WhatsApp CTA is an interest/information request, not a purchase flow.
Use the [quote template](CATALOVE-QUOTE-TEMPLATE.md) for every paid offer; remove placeholders and verify each cost and promise before sending it.

## Server decision for first pilots

Use **one Catalove-managed shared production stack** for the first small cohort, with tenant isolation and one agreed recurring hosting/operations line in each paid quote. The plan price is the one-time setup fee; it does not pay for indefinite hosting. Catalove owns the cloud accounts and pays providers; clients do not need cloud accounts and never receive an unexpected provider bill. Catalove charges the client only the agreed fee in the quote. The recurring fee should allocate shared fixed costs, measured usage, an operations/support reserve, and the Free-tier subsidy across expected paid catalogs. Quote a custom domain and renewal separately if requested. Do not create one database project per free client: that multiplies fixed compute. Keep each customer’s catalog and order data tenant-scoped and exportable.

**Protect the founder from an unfunded monthly bill:** do not upgrade or launch production until Catalove has a ring-fenced operating budget or written pilot commitments that cover the measured monthly cost. The first paid setup fee alone does not pay recurring infrastructure. If too few clients are willing to cover the server/operations fee, keep the product in preview instead of silently subsidizing a live service. Review the fee at a stated renewal boundary; never raise it mid-period without agreement.

The current public Vercel project is appropriate as a marketing/demo surface only. Vercel’s current Terms prohibit using its Services for a third-party service bureau or making the Services available to third parties. Do not use it to host client catalogs unless Vercel confirms in writing that the Catalove arrangement is allowed. The planned client-catalog host is Cloud Run in Jakarta (`asia-southeast2`) with the dedicated Catalove Supabase project; Cloud Run and production recovery are not yet operationally verified. This hosting choice is an operating recommendation, not a legal opinion. Recheck provider terms before launch.

## Costs and who carries them

Use the [pilot cost worksheet](CATALOVE-PILOT-COSTING.md) for current provider baselines and illustrative traffic scenarios. Those calculations guide the internal budget; they are not a published hosting tariff or a promise of free service.

- The dedicated Catalove Supabase project is currently on **Free** and is preview-only. Free projects may pause after a week of inactivity and have no automatic backups. A database-enforced 750 MiB shared cap limits uploaded images on the preview project; this caps stored media, not image delivery/egress costs.
- Supabase currently lists **Pro from US$25/month** for the first project, before taxes/overages; it includes daily backups retained for seven days. Extra usage, additional projects, and add-ons can increase this.
- Cloud Run is usage-based. Jakarta pricing, internet egress, image delivery, build storage, domain registration/renewal, and support time can add costs. The Google Cloud calculator and actual usage data are needed before giving an IDR monthly estimate.
- **Catalove owns the shared production bill** and must pay providers on time. At the current Supabase Pro list price, one production project starts at US$25/month (about Rp460,100 at BI's 7 Dec 2026 JISDOR reference rate) before Cloud Run, networking, email/domain, overages, taxes, and human operations. This is Catalove’s baseline, not the amount automatically charged to each client. Clients will not receive a Supabase or Google Cloud bill; if production opens, they pay only the Catalove service fee and other optional items written in their accepted quote. Set that recurring fee only after measuring the complete stack and writing the exact amount, included limits, billing period, and start date in each quote. If the costs cannot be covered, do not start production. Free preview is a deliberate, capped acquisition cost; do not assume ad revenue will fund uptime or backups.
- No client owes an infrastructure cost unless it is stated in the quote and accepted first. Do not promise “free forever,” unlimited photos/traffic, guaranteed uptime, or backup service beyond what the active plan provides.

## Gates before accepting real client orders

1. Move client-catalog serving off Vercel unless there is written permission; launch the Cloud Run service on Catalove-owned billing.
2. Upgrade Catalove Supabase to an appropriate production plan, configure usage/budget alerts, and test a restore to a separate project.
3. Create and verify the Catalove owner membership; test signup, email verification, password recovery, tenant access, catalog edits, upload/delete, ready/pre-order and lead-time updates, order persistence, WhatsApp handoff, and export at the public domain.
4. Verify cross-tenant isolation with two separate owner accounts.
5. Publish current provider, privacy, retention, support, incident, and cancellation terms. Complete the [Indonesia legal-readiness checklist](INDONESIA-LEGAL-READINESS.md) for operator identity, NIB/KBLI, PSE applicability, data roles, and cross-border processing safeguards.
6. Only then change the public Free copy from “preview” to a live service offer.

## Research basis

- [Supabase pricing](https://supabase.com/pricing) and [Supabase database-only project cost](https://supabase.com/kb/faqs/platform/database-only-cost), checked 6 December 2026.
- [Cloud Run pricing](https://cloud.google.com/run/pricing) and [Cloud Run locations](https://docs.cloud.google.com/run/docs/locations), checked 6 December 2026.
- [Vercel Terms of Service](https://vercel.com/legal/terms), updated 19 October 2026, checked 6 December 2026.
- Related internal runbooks: [commercial research](COMMERCIAL-RESEARCH.md), [client lifecycle and trust](CLIENT-LIFECYCLE-AND-TRUST.md), and [Cloud Run deployment](CLOUD-RUN-DEPLOYMENT.md).
