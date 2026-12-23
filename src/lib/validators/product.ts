import { z } from "zod";
import { parsePrivateCatalogImageUrl } from "@/lib/store-media-path";

export const ProductPriceModeSchema = z.enum(["fixed", "starting_at", "quote"]);
export const ProductAvailabilityModeSchema = z.enum(["ready", "made_to_order", "preorder", "unavailable"]);

export const ProductVariantInputSchema = z.object({
  id: z.string().max(100).optional(),
  name: z.string().min(1, "Nama varian wajib diisi").max(100),
  price: z.number().finite().min(0, "Harga varian tidak boleh negatif").max(999999999999),
  is_default: z.boolean().default(false),
  display_order: z.number().int().default(0),
});

export const ProductSpecInputSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(500),
});

const ProductImageUrlSchema = z.string().max(2048).refine((value) => {
  if (parsePrivateCatalogImageUrl(value)) return true;
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, "URL foto harus menggunakan HTTP atau HTTPS.");

const ProductInputFieldsSchema = z.object({
  name: z.string().trim().min(3, "Nama produk minimal 3 karakter").max(100),
  external_checkout_url: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string()
      .trim()
      .max(2048)
      .url("Masukkan tautan checkout yang valid.")
      .refine((value) => {
        try {
          const url = new URL(value);
          return url.protocol === "https:" && !url.username && !url.password;
        } catch {
          return false;
        }
      }, "Tautan checkout harus menggunakan HTTPS.")
      .transform((value) => new URL(value).toString())
      .optional()
      .nullable(),
  ),
  category_id: z.string().max(100).optional().nullable().or(z.literal("")),
  tagline: z.string().trim().max(160).optional().nullable().or(z.literal("")),
  badge: z.string().trim().max(40).optional().nullable().or(z.literal("")),
  description: z.string().trim().max(4000).default(""),
  flavor_notes: z.array(z.string().max(80)).max(30).default([]),
  specs: z.array(ProductSpecInputSchema).max(50).optional().default([]),
  base_price: z.number().finite().min(0).max(999999999999),
  price_mode: ProductPriceModeSchema.default("fixed"),
  availability_mode: ProductAvailabilityModeSchema.default("ready"),
  compare_at_price: z.number().finite().min(0).max(999999999999).optional().nullable(),
  minimum_lead_time_days: z.number().int().min(0).max(30),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  variants: z.array(ProductVariantInputSchema).max(30).default([]),
  images: z
    .array(
      z.object({
        storage_path: ProductImageUrlSchema,
        alt_text: z.string().max(200).default("Foto produk"),
        is_primary: z.boolean().default(false),
        display_order: z.number().int().default(0),
      })
    )
    .max(10)
    .default([]),
});

function validatePriceMode(
  value: { price_mode?: "fixed" | "starting_at" | "quote"; base_price?: number; compare_at_price?: number | null; external_checkout_url?: string | null },
  context: z.RefinementCtx,
  partial: boolean
) {
  if (value.price_mode === "quote") {
    if (value.base_price !== undefined && value.base_price !== 0) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["base_price"], message: "Harga penawaran tidak memakai harga dasar angka." });
    }
    if (value.compare_at_price != null) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["compare_at_price"], message: "Harga pembanding tidak tersedia untuk produk harga penawaran." });
    }
    if (value.external_checkout_url != null) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["external_checkout_url"], message: "Produk harga penawaran memakai alur tanya penjual." });
    }
    return;
  }
  if ((value.price_mode !== undefined || !partial || value.base_price !== undefined) && (value.base_price ?? 0) < 1000) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["base_price"], message: "Harga minimal Rp 1.000." });
  }
}

export const ProductInputSchema = ProductInputFieldsSchema.superRefine((value, context) => {
  validatePriceMode(value, context, false);
});

export const ProductUpdateInputSchema = ProductInputFieldsSchema.partial().superRefine((value, context) => {
  validatePriceMode(value, context, true);
});

export type ProductInput = Omit<z.infer<typeof ProductInputSchema>, "price_mode" | "availability_mode"> & {
  price_mode?: z.infer<typeof ProductPriceModeSchema>;
  availability_mode?: z.infer<typeof ProductAvailabilityModeSchema>;
};
