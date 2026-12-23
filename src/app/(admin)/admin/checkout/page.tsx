import Link from "next/link";
import { getServerSupabase } from "@/lib/supabase/server";
import { getGoogleOAuthOrigin } from "@/lib/auth/google-oauth";

import { PRO_MONTHLY_PRICE_IDR, readProAccessForUser } from "@/lib/billing/pro-access";

import { isProCheckoutEnabled } from "@/lib/billing/midtrans";
import { StoreSetup } from "./StoreSetup";
import { verifyServerSession } from "@/lib/services/server-auth";
import { PaymentPanel } from "./PaymentPanel";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const [supabase, params] = await Promise.all([getServerSupabase(), searchParams]);
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  const access = user?.email_confirmed_at ? await readProAccessForUser(user.id) : null;

  const store = access?.status === "active" ? await verifyServerSession() : null;
  const canCreateStore = access?.status === "active" &&
    (await readProAccessForUser(user!.id, "midtrans")).status === "active";

  return (
    <main className="mx-auto max-w-lg space-y-5 px-6 py-12">
      <h1 className="text-3xl font-semibold">Aktifkan Catalove Pro</h1>
      <p className="text-xl">Rp{PRO_MONTHLY_PRICE_IDR.toLocaleString("id-ID")} per bulan</p>
      <p>Tambahkan produk sendiri dan terbitkan katalog. Draft desain tetap di browser ini.</p>
      {params.reason === "google-sign-in-failed" && (
        <p role="alert">Login Google belum berhasil. Silakan coba lagi.</p>
      )}
      {user?.email_confirmed_at ? (
        <div className="space-y-2">
          <p>Masuk sebagai {user.email}.</p>
          {access?.status === "active" ? (
            <>
              <p>Pro aktif sampai {new Date(access.endsAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.</p>
              {store ? <Link href="/admin">Buka dashboard toko</Link> : canCreateStore && <StoreSetup />}
            </>
          ) : (
            <>
              {access?.status === "unavailable" && <p>Status Pro belum bisa diperiksa.</p>}
              {isProCheckoutEnabled() && access?.status === "inactive" ? <PaymentPanel /> : <p>Pembayaran QRIS belum dibuka.</p>}
            </>
          )}
        </div>
      ) : (
        <>
          {!isProCheckoutEnabled() && <p>Pembayaran QRIS belum dibuka.</p>}
          {getGoogleOAuthOrigin() && (
            <a className="inline-block rounded-md border px-4 py-2" href="/api/auth/google?next=%2Fadmin%2Fcheckout">
              Lanjut dengan Google
            </a>
          )}
        </>
      )}
      <Link className="block underline" href="/canvas">Kembali ke draft</Link>
    </main>
  );
}
