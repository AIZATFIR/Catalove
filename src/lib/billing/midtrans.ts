import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const invoiceIdSchema = z.string().uuid();

const paymentSchema = z.object({
  order_id: invoiceIdSchema,
  transaction_id: z.string().min(1).max(160),
  merchant_id: z.string().min(1),
  gross_amount: z.string().regex(/^\d{1,9}(?:\.00)?$/),
  currency: z.literal("IDR"),
  payment_type: z.literal("qris"),
  transaction_status: z.string(),
  fraud_status: z.string().optional(),
});

export function getMidtransConfig() {
  const key = process.env.MIDTRANS_SERVER_KEY?.trim();
  const merchantId = process.env.MIDTRANS_MERCHANT_ID?.trim();
  const mode = process.env.MIDTRANS_MODE;
  if (!key || !merchantId || (mode !== "production" && mode !== "sandbox")) return null;
  return {
    key,
    merchantId,
    provider: mode === "production" ? "midtrans" : "midtrans_sandbox",
    origin: mode === "production" ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com",
  };
}

type MidtransConfig = NonNullable<ReturnType<typeof getMidtransConfig>>;

export function verifyNotification(input: unknown, config: MidtransConfig): string | null {
  const result = z.object({
    order_id: invoiceIdSchema,
    status_code: z.string().regex(/^\d{3}$/),
    gross_amount: z.string().regex(/^\d{1,9}(?:\.00)?$/),
    signature_key: z.string().regex(/^[0-9a-f]{128}$/i),
  }).safeParse(input);
  if (!result.success) return null;

  const { order_id, status_code, gross_amount, signature_key } = result.data;
  const expected = createHash("sha512")
    .update(order_id + status_code + gross_amount + config.key)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature_key, "hex")) ? order_id : null;
}

export async function getMidtransPayment(invoiceId: string, config: MidtransConfig) {
  const response = await fetch(new URL(`/v2/${encodeURIComponent(invoiceId)}/status`, config.origin), {
    headers: { Authorization: `Basic ${Buffer.from(config.key + ":").toString("base64")}` },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const raw = await response.json();
  if (response.status === 404 || raw?.status_code === "404") return null;

  const result = paymentSchema.safeParse(raw);
  if (!response.ok || !result.success ||
      result.data.order_id !== invoiceId || result.data.merchant_id !== config.merchantId) {
    throw new Error("Status transaksi Midtrans tidak cocok.");
  }
  return result.data;
}

export async function prepareMidtransQr(
  invoice: { id: string; amount_idr: number; expires_at: string },
  config: MidtransConfig
) {
  let payment = await getMidtransPayment(invoice.id, config);
  if (!payment) {
    const remainingMinutes = Math.floor((Date.parse(invoice.expires_at) - Date.now()) / 60_000);
    if (remainingMinutes < 1) throw new Error("Tagihan telah kedaluwarsa.");

    const response = await fetch(new URL("/v2/charge", config.origin), {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(config.key + ":").toString("base64")}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        payment_type: "qris",
        transaction_details: { order_id: invoice.id, gross_amount: invoice.amount_idr },
        custom_expiry: { expiry_duration: remainingMinutes, unit: "minute" },
      }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const result = paymentSchema.safeParse(await response.json());
    payment = response.ok && result.success ? result.data : await getMidtransPayment(invoice.id, config);
  }

  if (!payment || payment.order_id !== invoice.id || payment.merchant_id !== config.merchantId ||
      Number(payment.gross_amount) !== invoice.amount_idr) {
    throw new Error("Pembayaran tidak cocok dengan tagihan.");
  }
  if (payment.transaction_status !== "pending") return null;
  return new URL(`/v2/qris/${encodeURIComponent(payment.transaction_id)}/qr-code`, config.origin).toString();
}

export function isProCheckoutEnabled() {
  return process.env.CATALOVE_QRIS_CHECKOUT_ENABLED === "true" && Boolean(getMidtransConfig());
}
