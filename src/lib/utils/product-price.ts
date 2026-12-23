import type { ProductPriceMode } from "@/types/catalove";
import { formatPrice } from "@/lib/utils/formatters";

export function formatProductPrice(
  mode: ProductPriceMode | undefined,
  amount: number,
  currency = "Rp",
  hasVariants = false
): string {
  if (mode === "quote") return "Minta penawaran";
  const value = formatPrice(amount, currency);
  return mode === "starting_at" || hasVariants ? `Mulai dari ${value}` : value;
}

export function formatProductVariantPrice(mode: ProductPriceMode | undefined, amount: number, currency = "Rp"): string {
  return mode === "quote" ? "Harga dibahas dengan penjual" : formatPrice(amount, currency);
}
