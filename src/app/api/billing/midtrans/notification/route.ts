import { NextResponse } from "next/server";
import { getMidtransConfig, verifyNotification } from "@/lib/billing/midtrans";
import { reconcileProInvoice } from "@/lib/billing/reconcile-pro-invoice";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const config = getMidtransConfig();
  if (!config) return NextResponse.json({ error: "Penagihan belum tersedia." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const invoiceId = verifyNotification(body, config);
  if (!invoiceId) return NextResponse.json({ error: "Notifikasi tidak valid." }, { status: 401 });

  try {
    await reconcileProInvoice(invoiceId);
    return NextResponse.json({ received: true });
  } catch {
    // Let Midtrans retry while the status API or database is temporarily unavailable.
    return NextResponse.json({ error: "Notifikasi belum diproses." }, { status: 503 });
  }
}
