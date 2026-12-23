import "server-only";
import { getAdminSupabase } from "@/lib/supabase/server";
import { getMidtransConfig, getMidtransPayment } from "./midtrans";

export async function reconcileProInvoice(invoiceId: string, expectedUserId?: string) {
  const admin = await getAdminSupabase();
  const config = getMidtransConfig();
  if (!admin || !config) throw new Error("Penagihan belum dikonfigurasi.");

  let query = admin
    .from("pro_invoices")
    .select("id,amount_idr,paid_at")
    .eq("id", invoiceId)
    .eq("provider", config.provider);
  if (expectedUserId) query = query.eq("user_id", expectedUserId);
  const { data: invoice, error } = await query.maybeSingle();
  if (error) throw new Error("Tagihan tidak dapat dibaca.");
  if (!invoice) return "not_found";
  if (invoice.paid_at) return "paid";

  const payment = await getMidtransPayment(invoice.id, config);
  if (!payment) return "waiting";
  if (Number(payment.gross_amount) !== invoice.amount_idr) {
    throw new Error("Nominal pembayaran berbeda dari tagihan.");
  }
  if (["expire", "deny", "cancel"].includes(payment.transaction_status)) return "closed";
  if (payment.transaction_status !== "settlement" || payment.fraud_status !== "accept") return "waiting";

  const { error: settlementError } = await admin.rpc("settle_pro_invoice", {
    p_invoice_id: invoice.id,
    p_provider: config.provider,
    p_transaction_id: payment.transaction_id,
    p_amount_idr: invoice.amount_idr,
  });
  if (settlementError) throw new Error("Pembayaran belum berhasil direkam.");
  return "paid";
}
