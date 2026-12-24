# Catalove Supabase activation runbook

This runbook is for the Catalove project only (`vrugrxcajlkhsvmnayfc`). The last verified state on 2026-12-24 was `INACTIVE`; Vercel Production had no environment variables. Do not point Catalove at SofizCake.

## 1. Resume the project

1. Open [Catalove in Supabase Dashboard](https://supabase.com/dashboard/project/vrugrxcajlkhsvmnayfc).
2. Click **Resume project** and confirm.
3. Wait until Supabase reports `ACTIVE_HEALTHY`. The CLI project list and health endpoint are the checks; a dashboard page opening alone is not enough.

Supabase Free projects can pause after a week of low database activity. Free is suitable for a technical pilot, not a dependable client storefront with an uptime promise. Decide on a paid Supabase plan before accepting paying sellers who expect the catalog to stay online.

## 2. Inspect and apply database migrations

Run these from the Catalove repository. They explicitly target the Catalove project, not whichever project happens to be linked locally:

```bash
npx supabase@3.8.0 migration list --remote=vrugrxcajlkhsvmnayfc
npx supabase@3.8.0 db push --remote=vrugrxcajlkhsvmnayfc --dry-run
```

Review the dry-run and confirm it only lists expected repository migrations. Then apply them:

```bash
npx supabase@3.8.0 db push --remote=vrugrxcajlkhsvmnayfc --yes
npx supabase@3.8.0 migration list --remote=vrugrxcajlkhsvmnayfc
npm run test:tenant-db
```

The first migration list and dry-run are read-only. The push applies repository migrations; it must not be replaced with `db reset` or a destructive dashboard SQL snippet. The local tenant database test does not prove remote migration success, so keep the final migration-list output as release evidence.

## 3. Configure Vercel Production

Add these variables to **Production** in Vercel Project Settings. Keep secret values in Vercel's secret input only; never commit them or paste them into chat.

| Name | Value/source |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://vrugrxcajlkhsvmnayfc.supabase.co` |
| `NEXT_PUBLIC_CATALOVE_SUPABASE_PROJECT_REF` | `vrugrxcajlkhsvmnayfc` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project's public anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project's secret server key; never `NEXT_PUBLIC_*` |
| `CATALOVE_AUTH_ORIGIN` | `https://catalove.vercel.app` |
| `CATALOVE_GOOGLE_OAUTH_ENABLED` | `true`, after OAuth redirect settings are complete |
| `NEXT_PUBLIC_CATALOVE_SIGNUP_ENABLED` | `true`, after the owner route and CAPTCHA/rate-limit checks are ready |

Vercel also has a separate Preview environment. Copy the same Catalove database values there only when Preview is intended to access this project. Do not copy Production-only payment credentials into Preview.

After changing environment variables, make a new deployment once Vercel allows it. Then verify `https://catalove.vercel.app/api/health` returns HTTP 200 and reports only safe health information.

## 4. Configure Google sign-in and owner access

1. In Supabase Auth, enable Google and enter the OAuth client ID and secret from the owner's Google Cloud OAuth client.
2. Set the Supabase Auth Site URL to `https://catalove.vercel.app` and allow the app callback `https://catalove.vercel.app/api/auth/google/callback`.
3. In Google Cloud OAuth settings, add Supabase's callback URI: `https://vrugrxcajlkhsvmnayfc.supabase.co/auth/v1/callback`.
4. Create/sign in with the owner's Google account and verify that Supabase Auth contains a confirmed user.
5. Run `node scripts/bootstrap-catalove-owner.mjs` from an interactive terminal. It checks the Catalove showcase and verified email, then requires the typed confirmation `GRANT OWNER` before assigning owner membership. It is safe to rerun; it does not set or read a password.
6. Sign in at `https://catalove.vercel.app/admin/login` and verify the owner can open the dashboard.

## 5. Enable QRIS only after sandbox verification

Automatic Pro activation is not ready just because the checkout screen loads. Obtain a Midtrans merchant account and configure the following in Vercel Production:

- `MIDTRANS_MERCHANT_ID`
- `MIDTRANS_SERVER_KEY` (secret)
- `MIDTRANS_MODE=sandbox` for initial end-to-end testing
- `CATALOVE_QRIS_CHECKOUT_ENABLED=true` only once the sandbox callback is configured

Register `https://catalove.vercel.app/api/billing/midtrans/notification` as the Midtrans notification URL. Test a new server-created invoice, QRIS payment, signed callback, replay/idempotency behavior, and Pro entitlement read-back in sandbox. Switch to `MIDTRANS_MODE=production` only after the merchant account is approved and the sandbox path passes. Never activate Pro from a browser redirect or client-supplied payment status.

## 6. Release checks

Do not accept a client catalog until all of these pass against the deployed Production URL:

- `/api/health` returns HTTP 200 and migrations are current.
- Google sign-in, owner membership and session recovery work.
- Owner creates a product with photo, price, availability and WhatsApp route; edits it; publishes it; and confirms the public slug shows the new version.
- A buyer can select variants and multiple products, review the total, then open a WhatsApp draft addressed to the correct seller. Catalove must not claim the seller accepted or confirmed it.
- A failed publish keeps the previous public catalog and gives a retry path.
- RLS and tenant-isolation migration checks pass; service role secrets are not present in client bundles or public environment variables.
- Production deployment identifies the exact Git commit being released.

## Current blockers

- Supabase Catalove last reported `INACTIVE`; the owner must click **Resume project** in its Dashboard.
- Vercel last rejected deployment creation because the free daily deployment limit exceeded 100. The latest pushed commit must not be described as live until a Ready deployment contains it.
- Midtrans credentials and verified live callbacks have not been configured. Do not take live payments before that gate passes.
