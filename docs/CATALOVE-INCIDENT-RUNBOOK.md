# Catalove incident runbook

**Internal draft — not a customer SLA or a legal opinion.** Keep this with the Catalove operator. Before a paid pilot, name the operator and a backup contact, verify contact channels, and rehearse these steps.

## Current readiness

- Catalove has no named incident operator or backup contact yet.
- The order-intake kill switch exists in Supabase and is currently **off**. It is global: turning it on/off affects every tenant.
- Supabase is on Free. Automatic backups and a restore drill are not available/verified. Do not promise recovery from a backup.
- Cloud Run, production Secret Manager, monitoring, and an incident contact are not configured/verified.
- For this reason, keep real customer orders and buyer personal data disabled.

## First response

1. **Record the start time.** Use the earliest time Catalove learned of the suspected incident. Start an incident log and name one incident lead.
2. **Protect people first.** If personal data may be exposed, do not paste customer names, phone numbers, addresses, screenshots, access tokens, or service keys into chat or public tickets.
3. **Contain access.** If there is risk to customer/order data, use a trusted Supabase owner session to turn off public order intake:

       update public.catalove_platform_controls
       set enabled = false, updated_at = now()
       where control_key = 'public_order_intake';

   Verify that public.public_order_intake_enabled() returns false. The control stops public order writes; it does not remove access to public catalogs, revoke existing sessions, or erase data.
4. **Limit further exposure.** Revoke affected user sessions or credentials. Rotate an exposed Supabase service-role key, Google Cloud service credentials, email credentials, or AI key through the provider's trusted console. Do not put replacement secrets in Git, tickets, or chat.
5. **Preserve evidence.** Save timestamps, affected service/revision, relevant audit-log references, actions taken, and provider case numbers. Restrict access to the incident log; avoid copying raw buyer records into it.
6. **Contact providers.** Use the authenticated Supabase/Google Cloud support or security channels. Record the case ID and follow their containment guidance.

## Decide which path applies

### Suspected personal-data incident

Treat unauthorized access, disclosure, alteration, loss, or destruction of personal data as a potential privacy incident. This includes order names, WhatsApp numbers, addresses, notes, account email addresses, and access credentials.

- Identify affected stores and data categories, approximate number of people, time window, and whether data was accessed, copied, changed, or lost.
- Contact every affected merchant promptly through the contact agreed with them. Do not wait for a complete root-cause report before escalating a possible breach.
- UU No. 27 Tahun 2022 Pasal 46 requires the **Data Controller** to notify the data subject and the relevant institution in writing no later than 3 × 24 hours after a personal-data protection failure. The notice must describe the exposed data, when/how it was exposed, and mitigation/recovery steps. Involve qualified Indonesian counsel immediately to confirm whether the event meets the legal threshold, who is controller/processor for each data flow, which institution/channel applies, and what further notices are required.
- Catalove's role can differ by data flow: a merchant decides why order data is collected, while Catalove operates the catalog and order system. Do not assume one role for every incident.
- Send only verified facts. State what is known, what remains under investigation, what the recipient should do, and when Catalove will provide the next update. Do not speculate or minimize.
- Keep copies of notices, delivery evidence, provider responses, and counsel decisions in the restricted incident log.

### Service outage without known personal-data exposure

- Keep the order-intake switch off if order storage, tenant isolation, or credentials may be affected.
- Check Cloud Run and Supabase status/logs, recent releases, authentication, storage, and database connectivity. Do not change production data to “test” recovery.
- Notify affected merchants through the agreed support channel with impact and a realistic next-update time. Do not promise a resolution time or uptime target that is not in their written agreement.
- Before reopening order intake, confirm the cause is contained, tenant isolation still holds, the owner can access the right store, and a synthetic test order completes and can be removed.
- If recovery needs a database restore, restore to a separate project first. Do not overwrite production until the Catalove owner approves the recovery plan and the restored data has been checked.

## Incident log

Record:

- Incident ID, incident lead, discovery time, and first response time.
- Affected providers, project/revision, tenant IDs, and systems.
- Data types and estimated number of affected people; record counts, not raw records.
- Known/unknown access, disclosure, alteration, loss, and time window.
- Containment, key/session rotation, and provider actions with timestamps.
- Merchant, data-subject, institution, and provider notifications with delivery evidence.
- Recovery decision, test evidence, owner approval, and time intake was reopened.
- Root cause, corrective actions, and the person responsible for each action.

Do not close the incident until access is contained, required communications are documented, recovery is verified, and corrective actions have owners and due dates.

## Readiness gates before a client pilot

- [ ] Name an incident lead and backup; publish a monitored support/privacy contact.
- [ ] Confirm controller/processor roles and the applicable notification process with qualified Indonesian counsel.
- [ ] Configure provider audit logs, alert routes, billing owner, and secret rotation access.
- [ ] Upgrade the database plan and complete a restore drill to a separate project.
- [ ] Rehearse order-intake shutdown, merchant communication, and recovery with synthetic data.
- [ ] Add the agreed incident channel and response expectations to every client quote/agreement.

## Official references checked 28 November 2026

- [UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi — Pasal 46](https://peraturan.bpk.go.id/Download/224884/UU%20Nomor%2027%20Tahun%2022.pdf).
- [Komdigi: criteria for private-scope electronic system registration](https://pse.komdigi.go.id/panduan/kriteria-pendaftaran-pse-lingkup-privat).
- [Komdigi: private PSE registration FAQ](https://pse.komdigi.go.id/pertanyaan-umum).

Komdigi's published criteria include online offers/trade and personal-data processing connected to electronic transactions. The Catalove operator should confirm the applicable business category, NIB/KBLI and filing path for the actual operating entity before opening the service. The Komdigi FAQ says PSE private registration itself is free and describes the domestic OSS flow; confirm current instructions with OSS/Komdigi.
