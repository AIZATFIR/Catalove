import { getAdminSupabase } from "@/lib/supabase/server";
import { verifyCatalogWriteSession } from "@/lib/services/server-auth";
import { parsePrivateCatalogImageUrl, PRIVATE_CATALOG_IMAGE_BUCKET, PRIVATE_CATALOG_IMAGE_PREFIX } from "@/lib/store-media-path";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const notFound = () => new Response(null, { status: 404, headers });

export async function GET(_request: Request, context: { params: Promise<{ storeId: string; filename: string }> }) {
  const { storeId, filename } = await context.params;
  const endpoint = `${PRIVATE_CATALOG_IMAGE_PREFIX}${storeId}/${filename}`;
  const image = parsePrivateCatalogImageUrl(endpoint);
  if (!image) return notFound();

  const admin = await getAdminSupabase();
  if (!admin) return notFound();

  const { data: published } = await admin.rpc("is_store_published", { p_store_id: storeId });
  const { data: references } = published === true
    ? await admin.from("product_images").select("id,products!inner(is_active)")
      .eq("store_id", storeId).eq("storage_path", endpoint).eq("products.is_active", true).limit(1)
    : { data: null };
  if (!references?.length) {
    const { data: store } = await admin.from("stores").select("slug").eq("id", storeId).maybeSingle();
    const session = store?.slug ? await verifyCatalogWriteSession(store.slug) : null;
    if (session?.storeId !== storeId) return notFound();
  }

  const { data: file, error } = await admin.storage.from(PRIVATE_CATALOG_IMAGE_BUCKET).download(image.storagePath);
  if (error || !file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) return notFound();
  return new Response(file, { headers: { ...headers, "Content-Type": file.type } });
}
