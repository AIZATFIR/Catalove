import { NextResponse } from "next/server";
import { getAdminSupabase, getServerSupabase } from "@/lib/supabase/server";
import { getMidtransConfig, invoiceIdSchema, isProCheckoutEnabled, prepareMidtransQr } from "@/lib/billing/midtrans";
import { reconcileProInvoice } from "@/lib/billing/reconcile-pro-invoice";
import { readProAccessForUser } from "@/lib/billing/pro-access";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Asal permintaan tidak valid." }, { status: 403 });
  }
  const supabase = await getServerSupabase();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user?.email_confirmed_at) {
    return NextResponse.json({ error: "Masuk dengan akun terverifikasi." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || !["open", "status"].includes(body.action)) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  try {
    if (body.action === "status") {
      const id = invoiceIdSchema.safeParse(body.invoiceId);
      if (!id.success) return NextResponse.json({ error: "Tagihan tidak valid." }, { status: 400 });
      const status = await reconcileProInvoice(id.data, user.id);
      return NextResponse.json({ status }, { status: status === "not_found" ? 404 : 200 });
    }

    const config = getMidtransConfig();
    const admin = await getAdminSupabase();
    if (!isProCheckoutEnabled() || !config || !admin) {
      return NextResponse.json({ error: "Pembayaran QRIS belum dibuka." }, { status: 503 });
    }
    const access = await readProAccessForUser(user.id);
    if (access.status === "active") return NextResponse.json({ status: "paid" });
    if (access.status === "unavailable") throw new Error("Status akses belum tersedia.");

    const { data: invoice, error } = await admin.rpc("open_pro_invoice", {
      p_user_id: user.id,
      p_provider: config.provider,
    });
    if (error || !invoice?.id) throw new Error("Tagihan belum tersedia.");
    const qrUrl = await prepareMidtransQr(invoice, config);
    if (!qrUrl) {
      const status = await reconcileProInvoice(invoice.id, user.id);
      return NextResponse.json({ status });
    }
    return NextResponse.json({
      status: "waiting",
      invoiceId: invoice.id,
      amountIdr: invoice.amount_idr,
      expiresAt: invoice.expires_at,
      qrUrl,
    });
  } catch {
    return NextResponse.json({ error: "Pembayaran belum bisa diperiksa. Coba lagi tanpa membayar ulang." }, { status: 503 });
  }
}
