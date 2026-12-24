import type { ProductPriceMode, ProductSpec, WorkflowMode } from "@/types/catalove";

export const MAX_PRODUCT_IMAGES = 10;

export function getProductImageCapacity(currentCount: number, incomingCount: number) {
  const remaining = Math.max(0, MAX_PRODUCT_IMAGES - Math.max(0, currentCount));
  const accepted = Math.min(Math.max(0, incomingCount), remaining);
  return { accepted, rejected: Math.max(0, incomingCount - accepted), remaining };
}

export function safeProductImageUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function parseProductLabels(value: string): string[] {
  return value.split(",").map((label) => label.trim()).filter(Boolean);
}

export const PRODUCT_ORDER_PATH_OPTIONS: ReadonlyArray<{
  value: WorkflowMode;
  label: string;
  hint: string;
}> = [
  {
    value: "whatsapp_direct",
    label: "Tanya / pesan lewat WhatsApp",
    hint: "Pembeli memilih varian dan jumlah, lalu membuka draft pesan WhatsApp.",
  },
  {
    value: "preorder_calendar",
    label: "Pilih tanggal / preorder",
    hint: "Pembeli memilih tanggal pengiriman/pengambilan sebelum menghubungi toko.",
  },
  {
    value: "cart_checkout",
    label: "Gabungkan ke keranjang",
    hint: "Pembeli bisa mengumpulkan beberapa produk lalu meneruskan daftar ke WhatsApp.",
  },
  {
    value: "inquiry_only",
    label: "Tanya atau minta penawaran",
    hint: "Cocok untuk item custom atau jasa yang butuh konsultasi sebelum harga pasti.",
  },
];

export function getProductOrderPathOptions(
  enabledPaths: readonly WorkflowMode[],
  priceMode: ProductPriceMode = "fixed"
) {
  const eligible = new Set(enabledPaths);
  // Quote products always need an inquiry handoff. The product form enables this
  // reusable path when the seller chooses quote pricing, then persists it with the product.
  if (priceMode === "quote") eligible.add("inquiry_only");
  return PRODUCT_ORDER_PATH_OPTIONS.filter((option) => eligible.has(option.value));
}

export type ProductFormField = "name" | "price" | "images";
export type ProductFormFieldErrors = Partial<Record<ProductFormField, string>>;

export function getProductFormFieldErrors(input: {
  name: string;
  basePrice: number;
  imageCount: number;
  priceMode?: ProductPriceMode;
}): ProductFormFieldErrors {
  const errors: ProductFormFieldErrors = {};
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    errors.name = "Nama produk wajib diisi.";
  } else if (trimmedName.length < 3) {
    errors.name = "Nama produk minimal 3 karakter.";
  }
  if ((input.priceMode || "fixed") !== "quote" && (!Number.isFinite(input.basePrice) || input.basePrice < 1000)) {
    errors.price = "Harga minimal Rp1.000.";
  }
  if (input.imageCount < 1) {
    errors.images = "Pilih minimal satu foto produk.";
  } else if (input.imageCount > MAX_PRODUCT_IMAGES) {
    errors.images = `Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.`;
  }
  return errors;
}

export function validateProductFormInput(input: {
  name: string;
  basePrice: number;
  imageCount: number;
}): { valid: true } | { valid: false; error: string } {
  const errors = getProductFormFieldErrors(input);
  const firstError = errors.name || errors.price || errors.images;
  return firstError ? { valid: false, error: firstError } : { valid: true };
}

export interface ProductEditOptionalFields {
  name: string;
  tagline: string;
  badge: string;
  description: string;
  basePrice: number;
  compareAtPrice: number | string;
  specs: ProductSpec[];
}

export function buildProductEditPayload(fields: ProductEditOptionalFields) {
  return {
    name: fields.name.trim(),
    tagline: fields.tagline.trim() || null,
    badge: fields.badge.trim() || null,
    description: fields.description.trim(),
    base_price: Number(fields.basePrice),
    compare_at_price:
      fields.compareAtPrice === "" ? null : Number(fields.compareAtPrice),
    specs: fields.specs
      .map(({ label, value }) => ({ label: label.trim(), value: value.trim() }))
      .filter(({ label, value }) => label && value),
  };
}
