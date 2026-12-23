const DATABASE_NAME = "catalove-local-catalog";
const DATABASE_VERSION = 2;

export const LOCAL_PRODUCT_DRAFTS_STORE = "product-drafts";
export const LOCAL_CATALOG_MEDIA_STORE = "catalog-media";

export function openLocalCatalogDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Penyimpanan lokal browser tidak tersedia."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(LOCAL_PRODUCT_DRAFTS_STORE)) {
        database.createObjectStore(LOCAL_PRODUCT_DRAFTS_STORE);
      }
      if (!database.objectStoreNames.contains(LOCAL_CATALOG_MEDIA_STORE)) {
        database.createObjectStore(LOCAL_CATALOG_MEDIA_STORE);
      }
    };
    request.onerror = () => reject(request.error ?? new Error("Gagal membuka penyimpanan lokal."));
    request.onsuccess = () => resolve(request.result);
  });
}
