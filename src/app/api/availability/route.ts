import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSupabase } from "@/lib/supabase/server";
import { verifyCatalogWriteSession, verifyServerSession } from "@/lib/services/server-auth";
import { getRequestedStoreSlug } from "@/lib/services/store-service";

const operation = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set"), date: z.iso.date(),
    productId: z.string().min(1).max(100), status: z.enum(["available", "sold_out", "closed"]),
  }),
  z.object({
    action: z.literal("copy"), date: z.iso.date(),
    targets: z.array(z.iso.date()).min(1).max(2),
  }),
]);

export async function GET(request: NextRequest) {
  const date = z.iso.date().safeParse(request.nextUrl.searchParams.get("date"));
  if (!date.success) return NextResponse.json({ error: "Tanggal tidak valid." }, { status: 400 });
  const session = await verifyServerSession(getRequestedStoreSlug(request));
  if (!session) return NextResponse.json({ error: "Masuk sebagai pengelola toko." }, { status: 401 });
  const admin = await getAdminSupabase();
  if (!admin) return NextResponse.json({ error: "Database belum tersedia." }, { status: 503 });
  const { data, error } = await admin.from("product_availability")
    .select("product_id,status").eq("store_id", session.storeId).eq("availability_date", date.data);
  if (error) return NextResponse.json({ error: "Jadwal belum bisa dimuat." }, { status: 503 });
  return NextResponse.json({ statuses: Object.fromEntries(data.map((row) => [row.product_id, row.status])) },
    { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const parsed = operation.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Perubahan jadwal tidak valid." }, { status: 400 });
  const session = await verifyCatalogWriteSession(getRequestedStoreSlug(request));
  if (!session) return NextResponse.json({ error: "Akses pengaturan jadwal tidak tersedia." }, { status: 403 });
  const admin = await getAdminSupabase();
  if (!admin) return NextResponse.json({ error: "Database belum tersedia." }, { status: 503 });

  const { data } = parsed;
  const table = admin.from("product_availability");
  const now = new Date().toISOString();
  if (data.action === "set") {
    const { data: product, error } = await admin.from("products")
      .select("id").eq("id", data.productId).eq("store_id", session.storeId).maybeSingle();
    if (error) return NextResponse.json({ error: "Produk belum dapat diperiksa." }, { status: 503 });
    if (!product) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });

    const result = await table.upsert({
      store_id: session.storeId, product_id: product.id, availability_date: data.date,
      status: data.status, updated_at: now,
    }, { onConflict: "product_id,availability_date" });
    if (result.error) return NextResponse.json({ error: "Status belum tersimpan." }, { status: 503 });
  } else {
    const { data: source, error } = await table.select("product_id,status,quota")
      .eq("store_id", session.storeId).eq("availability_date", data.date);
    if (error) return NextResponse.json({ error: "Jadwal sumber belum bisa dibaca." }, { status: 503 });
    const targets = [...new Set(data.targets)].filter((date) => date > data.date);
    if (!targets.length) return NextResponse.json({ error: "Tanggal tujuan harus sesudah tanggal sumber." }, { status: 400 });
    const rows = targets.flatMap((date) => source.map((entry) => ({
      ...entry, store_id: session.storeId, availability_date: date, updated_at: now,
    })));
    if (!rows.length) return NextResponse.json({ error: "Belum ada pengaturan untuk disalin." }, { status: 422 });
    const result = await table.upsert(rows, { onConflict: "product_id,availability_date" });
    if (result.error) return NextResponse.json({ error: "Pengaturan belum tersalin." }, { status: 503 });
  }
  return NextResponse.json({ success: true });
}
