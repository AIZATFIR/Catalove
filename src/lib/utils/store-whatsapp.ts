import type { FulfillmentMethod, ProductAvailabilityMode, WorkflowMode } from "@/types/catalove";

export function buildStoreContactWhatsAppUrl(
  phoneNumber: string | null | undefined,
  storeName: string
): string | null {
  const internationalNumber = normalizeWhatsAppNumber(phoneNumber);
  if (!internationalNumber) return null;

  const name = storeName.trim().slice(0, 80) || "toko ini";
  const message = `Halo ${name}, saya tertarik dengan produk di katalogmu. Bisa dibantu?`;
  return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(message)}`;
}

export function normalizeWhatsAppNumber(phoneNumber: string | null | undefined): string | null {
  const digits = (phoneNumber || "").replace(/\D/g, "");
  const internationalNumber = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return internationalNumber.length >= 10 && internationalNumber.length <= 15
    ? internationalNumber
    : null;
}

export interface ProductInquiryWhatsAppParams {
  phoneNumber: string | null | undefined;
  storeName: string;
  productName: string;
  availabilityMode?: ProductAvailabilityMode;
  orderPath?: WorkflowMode;
  variantName?: string;
  quantity?: number;
  requestedDate?: string;
  fulfillmentMethod?: FulfillmentMethod;
  priceLabel?: string;
  notes?: string;
  customAnswers?: { label: string; value: string }[];
}

const MAX_WHATSAPP_MESSAGE_CHARS = 1600;

function formatFulfillmentText(method: FulfillmentMethod): string {
  switch (method) {
    case "pickup":
      return "Ambil di Toko";
    case "shipping":
      return "Ekspedisi";
    case "delivery":
    default:
      return "Kurir Instan";
  }
}

export function buildProductInquiryWhatsAppUrl(
  params: ProductInquiryWhatsAppParams
): string | null {
  if (params.availabilityMode === "unavailable") return null;
  const internationalNumber = normalizeWhatsAppNumber(params.phoneNumber);
  const productName = params.productName.trim().slice(0, 120);
  if (!internationalNumber || !productName) return null;

  const storeName = params.storeName.trim().slice(0, 80) || "toko ini";
  const isInquiryOnly = params.orderPath === "inquiry_only";
  const intro = isInquiryOnly
    ? `Halo ${storeName}, saya ingin berkonsultasi / meminta penawaran untuk:`
    : params.orderPath === "preorder_calendar"
      ? `Halo ${storeName}, saya ingin menanyakan ketersediaan jadwal preorder untuk:`
      : `Halo ${storeName}, saya tertarik dengan produk dari katalogmu:`;

  const coreLines: string[] = [`Produk: ${productName}`];
  if (params.variantName?.trim()) {
    coreLines.push(`Varian: ${params.variantName.trim().slice(0, 100)}`);
  }
  if (!isInquiryOnly && typeof params.quantity === "number" && params.quantity >= 1) {
    coreLines.push(`Jumlah: ${Math.floor(params.quantity)}`);
  }
  if (params.priceLabel?.trim()) {
    coreLines.push(`Estimasi harga: ${params.priceLabel.trim().slice(0, 60)}`);
  }
  if (params.requestedDate?.trim()) {
    coreLines.push(`Tanggal diinginkan: ${params.requestedDate.trim().slice(0, 40)}`);
  }
  if (!isInquiryOnly && params.fulfillmentMethod) {
    coreLines.push(`Pengambilan/kirim: ${formatFulfillmentText(params.fulfillmentMethod)}`);
  }
  for (const answer of params.customAnswers || []) {
    const label = answer.label.trim().slice(0, 60);
    const value = answer.value.trim().slice(0, 120);
    if (label && value) {
      coreLines.push(`${label}: ${value}`);
    }
  }

  const closing =
    "Mohon konfirmasi ketersediaan, harga akhir, dan detail selanjutnya. Terima kasih.";
  const baseMessage = `${intro}\n\n${coreLines.join("\n")}`;

  const rawNotes = params.notes?.trim() || "";
  let fullMessage = rawNotes
    ? `${baseMessage}\nCatatan: ${rawNotes}\n\n${closing}`
    : `${baseMessage}\n\n${closing}`;

  if (fullMessage.length > MAX_WHATSAPP_MESSAGE_CHARS && rawNotes) {
    const overhead = `${baseMessage}\nCatatan: \n\n${closing}`.length + 1;
    const budget = Math.max(0, MAX_WHATSAPP_MESSAGE_CHARS - overhead);
    const clippedNote = budget > 10 ? `${rawNotes.slice(0, budget - 1).trimEnd()}…` : "";
    fullMessage = clippedNote
      ? `${baseMessage}\nCatatan: ${clippedNote}\n\n${closing}`
      : `${baseMessage}\n\n${closing}`;
  }

  if (fullMessage.length > MAX_WHATSAPP_MESSAGE_CHARS) {
    fullMessage = `${fullMessage.slice(0, MAX_WHATSAPP_MESSAGE_CHARS - 1).trimEnd()}…`;
  }

  return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(fullMessage)}`;
}
