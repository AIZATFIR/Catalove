# Catalove: legal readiness for Indonesia

**Internal due-diligence note, not legal advice.** Official sources checked 28 November 2026. Confirm the business classification and final documents with OSS/Komdigi or a qualified Indonesian adviser before accepting paid clients or real customer data.

## Current status

Catalove is still a preview: public signup and real order intake are closed, and the Supabase project has no merchant memberships or stored order requests. Do not use the preview terms as a paid-service contract. The public preview privacy page now discloses that the Catalove Supabase project is in Singapore; production processing and the legal basis for international transfers still need to be reviewed.

## PSE registration: likely relevant, exact classification unconfirmed

Komdigi's current private-PSE criteria include internet services used to offer or trade goods/services, and services processing personal data for electronic-transaction operations. Catalove creates hosted product catalogs for merchants and is designed to process merchant account and order data when those features are opened. Treat PSE registration as a **pre-launch gate** and obtain confirmation that the Catalove operator and service fit the domestic route; this memo does not make that legal determination.

For the domestic registration path, Komdigi's PSE FAQ lists an NIB, the relevant business licensing, and a suitable KBLI as prerequisites, followed by registration through OSS (PB-UMKU). The FAQ says PSE registration itself has no fee. That does not establish the cost or exact requirements for the NIB, business activity, or any other license. The operator must choose the real business identity and confirm its KBLI with OSS or a qualified adviser.

**Practical action:** before production, identify whether the operator is an individual business or a legal entity, obtain the correct business registration/KBLI advice, and ask OSS/Komdigi whether Catalove's hosted catalog and inquiry/order functions require PSE registration under the cited criteria. Save the answer and any registration receipt with the operating records.

## Personal data and cross-border processing

The PDP Law distinguishes a controller (decides the purpose and controls processing) from a processor (processes on a controller's behalf). A merchant is expected to control how it fulfills customer orders; Catalove may process those order details as the hosting provider under the merchant's instructions. Catalove separately handles administrator accounts, security, and any billing/contact records for its own purposes. These are product-flow inferences, not final legal classifications; document the actual purposes and obtain advice before the first client agreement.

Before processing real data, record for every data category its purpose and lawful basis, minimum fields, who can access it, retention period, export/deletion path, and vendors involved. If Catalove acts as a processor, the client agreement should specify the merchant's instructions, security responsibilities, incident escalation, approved subprocessors, and deletion/return at termination. The PDP Law requires a processor to follow the controller's instructions and requires written approval before engaging another processor.

Supabase currently hosts the preview project in Singapore (`ap-southeast-1`); the planned Cloud Run region is Jakarta. The PDP Law's cross-border transfer provisions require the controller to assess whether an overseas recipient has equivalent or higher protection, use adequate and binding protection, or obtain data-subject consent when the earlier conditions are not met. Have counsel determine the correct transfer mechanism and disclosures for Catalove before real personal data is stored. Do not claim that selecting a Jakarta application server means all data stays in Indonesia.

The law also requires appropriate security, purpose limitation, transparency, and handling of data-subject requests. A personal-data protection failure can require written notice to affected people and the institution within 3 × 24 hours. Assign a reachable incident owner and rehearse the response before production. Assess whether Catalove's scale or systematic monitoring triggers the law's DPO-function appointment criteria as the service grows; do not assume the criteria apply or do not apply without assessment.

## Release checklist

- [ ] Name the person or business that operates Catalove and publish a real contact for privacy, support, and complaints.
- [ ] Confirm NIB, business licensing, and KBLI with OSS or a qualified Indonesian adviser.
- [ ] Confirm PSE registration applicability and complete the applicable OSS registration before production.
- [ ] Map account, catalog, photo, order, support, and billing data flows, including the Singapore Supabase project and each active subprocessor.
- [ ] Confirm controller/processor roles, lawful bases, cross-border transfer safeguards, retention periods, and user-request procedures.
- [ ] Put data-processing instructions, subprocessors, incident timelines, export, deletion, and cancellation into the client agreement.
- [ ] Align the public privacy page and paid-service terms with the actual legal operator, provider regions, contact, retention, support, and fees.
- [ ] Name an incident owner and backup, rehearse the 3 × 24-hour escalation workflow, and assess DPO-function criteria before growing the service.

Until these checks are complete, keep signup and order intake closed and accept only non-binding WhatsApp inquiries; do not collect payment or real customer data.

## Official sources

- [Komdigi PSE registration FAQ](https://pse.komdigi.go.id/pertanyaan-umum): domestic OSS path, NIB/licensing/KBLI prerequisites, and no fee for PSE registration.
- [Komdigi PSE registration criteria](https://pse.komdigi.go.id/panduan/kriteria-pendaftaran-pse-lingkup-privat): private-PSE service categories and geographic scope.
- [Permenkominfo No. 5/2020](https://peraturan.bpk.go.id/Details/203049/permenkominfo-no-5-tahun-2020): private PSE registration; BPK records it as in force and amended by Permenkominfo No. 10/2021.
- [UU No. 27/2022 on Personal Data Protection](https://peraturan.bpk.go.id/Home/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf): controller/processor definitions, processing duties, processor instructions and subprocessors (Article 51), breach notification (Article 46), DPO-function triggers (Article 53), and overseas transfers (Article 56).
