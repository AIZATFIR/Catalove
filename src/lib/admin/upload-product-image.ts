import { prepareCatalogImage } from "@/lib/prepare-catalog-image";
import { withStoreSlug } from "@/lib/store-routing";

export async function uploadProductImage(file: File): Promise<{ url: string; storagePath: string }> {
  const body = new FormData();
  body.append("file", await prepareCatalogImage(file));
  const response = await fetch(withStoreSlug("/api/upload"), { method: "POST", body });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.success !== true || typeof result.url !== "string") {
    throw new Error(result?.error || "Gagal mengunggah foto.");
  }
  return { url: result.url, storagePath: result.storage_path };
}
