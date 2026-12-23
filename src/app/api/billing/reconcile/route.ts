import { isSchedulerRequest } from "@/lib/billing/scheduler-auth";
import { NextResponse } from "next/server";
import { getMidtransConfig } from "@/lib/billing/midtrans";
import { reconcileProInvoice } from "@/lib/billing/reconcile-pro-invoice";
import { getAdminSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isSchedulerRequest(request)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  const admin = await getAdminSupabase();
  const provider = getMidtransConfig()?.provider;
  if (!admin || !provider) {
    return NextResponse.json({ error: "Penagihan belum tersedia." }, { status: 503 });
  }

  const { data, error } = await admin.rpc("claim_pro_invoices_for_reconciliation", {
    p_provider: provider,
  });
  if (error) return NextResponse.json({ error: "Tagihan belum bisa diperiksa." }, { status: 503 });
  const invoices = (data ?? []) as { invoice_id: string }[];
  const results = await Promise.allSettled(invoices.map(({ invoice_id }) => reconcileProInvoice(invoice_id)));
  const errors = results.filter((result) => result.status === "rejected").length;
  return NextResponse.json(
    { checked: results.length, errors, paid: results.filter((r) => r.status === "fulfilled" && r.value === "paid").length },
    { status: errors ? 503 : 200, headers: { "Cache-Control": "no-store" } }
  );
}
