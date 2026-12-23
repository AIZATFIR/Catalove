import { NextResponse } from "next/server";
import { isSchedulerRequest } from "@/lib/billing/scheduler-auth";
import { getAdminSupabase } from "@/lib/supabase/server";
import { PRIVATE_CATALOG_IMAGE_BUCKET } from "@/lib/store-media-path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isSchedulerRequest(request)) return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  if (process.env.CATALOVE_EXPIRED_CLEANUP_ENABLED !== "true") {
    return NextResponse.json({ error: "Pembersihan belum dijadwalkan." }, { status: 503 });
  }
  const admin = await getAdminSupabase();
  if (!admin) return NextResponse.json({ error: "Penyimpanan belum tersedia." }, { status: 503 });

  const { data: purged, error } = await admin.rpc("purge_expired_pro_catalogs");
  if (error) return NextResponse.json({ error: "Katalog belum dibersihkan." }, { status: 503 });
  const { data, error: claimError } = await admin.rpc("claim_pro_media_deletions");
  if (claimError) return NextResponse.json({ error: "Antrean media belum tersedia." }, { status: 503 });
  const paths = ((data ?? []) as { storage_path: string }[]).map(({ storage_path }) => storage_path);
  if (paths.length > 0) {
    const { error: storageError } = await admin.storage.from(PRIVATE_CATALOG_IMAGE_BUCKET).remove(paths);
    if (storageError) return NextResponse.json({ error: "Media belum dihapus. Akan dicoba lagi." }, { status: 503 });
    const { error: acknowledgementError } = await admin.from("pro_media_deletions").delete().in("storage_path", paths);
    if (acknowledgementError) return NextResponse.json({ error: "Penghapusan belum dapat dikonfirmasi." }, { status: 503 });
  }
  return NextResponse.json({ purged, removedFiles: paths.length }, { headers: { "Cache-Control": "no-store" } });
}
