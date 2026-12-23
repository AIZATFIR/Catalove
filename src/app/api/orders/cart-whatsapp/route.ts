import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSupabase } from "@/lib/supabase/server";
import { getStoreSlugFromRequest, resolveStoreBySlug } from "@/lib/services/store-service";
import { isCataloveShowcaseStoreSlug } from "@/lib/store-routing";
import { getProductOrderPath } from "@/lib/order-paths";
import { addDays, getTodayJakarta } from "@/lib/utils/formatters";
import { generateCartWhatsAppUrl } from "@/lib/utils/whatsapp";
import type { BusinessSettings } from "@/types/catalove";

const cart = z.array(z.object({
  productId: z.string().min(1).max(100),
  variantId: z.string().max(100).optional(),
  quantity: z.number().int().min(1).max(50),
  notes: z.string().trim().max(300).optional(),
})).min(1).max(30);

export async function POST(request: Request) {
  const slug = getStoreSlugFromRequest(request);
  if (isCataloveShowcaseStoreSlug(slug)) {
    return NextResponse.json({ error: "Katalog contoh tidak menerima pesanan." }, { status: 403 });
  }
  const parsed = cart.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Isi keranjang tidak valid." }, { status: 400 });

  const [store, admin] = await Promise.all([resolveStoreBySlug(slug), getAdminSupabase()]);
  if (!store || !admin) return NextResponse.json({ error: "Katalog tidak tersedia." }, { status: 404 });

  const ids = [...new Set(parsed.data.map((item) => item.productId))];
  const [{ data: settings, error: settingsError }, { data: products, error: productsError }] = await Promise.all([
    admin.from("business_settings").select("store_name,seller_whatsapp,content_config").eq("store_id", store.id).maybeSingle(),
    admin.from("products").select("id,name,base_price,minimum_lead_time_days,availability_mode,product_variants(id,name,price)")
      .eq("store_id", store.id).eq("is_active", true).in("id", ids),
  ]);
  if (settingsError || productsError || !settings || !products) {
    return NextResponse.json({ error: "Keranjang belum bisa diperiksa." }, { status: 503 });
  }

  const maxLead = Math.max(0, ...products.map((product) => product.minimum_lead_time_days));
  const targetDate = addDays(getTodayJakarta(), maxLead);
  const { data: availability, error: availabilityError } = await admin.from("product_availability")
    .select("product_id,status,quota").eq("store_id", store.id).eq("availability_date", targetDate).in("product_id", ids);
  if (availabilityError) return NextResponse.json({ error: "Ketersediaan belum bisa diperiksa." }, { status: 503 });

  const config = (settings.content_config ?? {}) as Partial<BusinessSettings>;
  const lines = [];
  for (const item of parsed.data) {
    const product = products.find((entry) => entry.id === item.productId);
    const entry = availability?.find((entry) => entry.product_id === item.productId);
    const quantity = parsed.data.filter((line) => line.productId === item.productId)
      .reduce((sum, line) => sum + line.quantity, 0);
    if (!product || product.availability_mode === "unavailable" || entry?.status === "closed" || entry?.status === "sold_out"
        || (entry?.quota != null && quantity > entry.quota)
        || getProductOrderPath({ ...config, workflow_mode: config.workflow_mode ?? "whatsapp_direct" }, item.productId) !== "cart_checkout") {
      return NextResponse.json({ error: "Ada produk yang sudah tidak tersedia untuk keranjang. Periksa kembali katalog." }, { status: 409 });
    }
    const variant = product.product_variants.find((option) => option.id === item.variantId);
    if ((item.variantId && !variant) || (!item.variantId && product.product_variants.length > 0)) {
      return NextResponse.json({ error: "Varian berubah. Pilih kembali produk dari katalog." }, { status: 409 });
    }
    lines.push({
      name: product.name,
      variantName: variant?.name,
      quantity: item.quantity,
      notes: item.notes,
      subtotal: Number(variant?.price ?? product.base_price) * item.quantity,
    });
  }

  const url = generateCartWhatsAppUrl({
    storeName: settings.store_name,
    whatsappNumber: settings.seller_whatsapp,
    currencySymbol: config.currency_symbol,
    items: lines,
    totalAmount: lines.reduce((total, line) => total + line.subtotal, 0),
  });
  return url ? NextResponse.json({ url }, { headers: { "Cache-Control": "no-store" } })
    : NextResponse.json({ error: "Nomor WhatsApp toko belum tersedia." }, { status: 422 });
}
