import { LOCAL_CATALOG_MEDIA_STORE, openLocalCatalogDatabase } from "@/lib/admin/local-catalog-storage";

const LOCAL_MEDIA_PREFIX = "catalove-local-media://";

export function isLocalCatalogMediaReference(value: string): boolean {
  return value.startsWith(LOCAL_MEDIA_PREFIX) && /^[0-9a-f-]{36}$/i.test(value.slice(LOCAL_MEDIA_PREFIX.length));
}

export async function saveLocalCatalogMedia(blob: Blob): Promise<string> {
  const id = crypto.randomUUID();
  const database = await openLocalCatalogDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(LOCAL_CATALOG_MEDIA_STORE, "readwrite");
      transaction.objectStore(LOCAL_CATALOG_MEDIA_STORE).put(blob, id);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error("Foto belum tersimpan di perangkat."));
      transaction.onerror = () => reject(transaction.error ?? new Error("Foto belum tersimpan di perangkat."));
    });
    return `${LOCAL_MEDIA_PREFIX}${id}`;
  } finally {
    database.close();
  }
}

export async function loadLocalCatalogMedia(reference: string): Promise<Blob | undefined> {
  if (!isLocalCatalogMediaReference(reference)) return undefined;
  const id = reference.slice(LOCAL_MEDIA_PREFIX.length);
  const database = await openLocalCatalogDatabase();
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const transaction = database.transaction(LOCAL_CATALOG_MEDIA_STORE, "readonly");
      const request = transaction.objectStore(LOCAL_CATALOG_MEDIA_STORE).get(id);
      request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : undefined);
      request.onerror = () => reject(request.error ?? new Error("Foto lokal tidak dapat dibaca."));
    });
  } finally {
    database.close();
  }
}

export async function deleteLocalCatalogMedia(reference: string): Promise<void> {
  if (!isLocalCatalogMediaReference(reference)) return;
  const id = reference.slice(LOCAL_MEDIA_PREFIX.length);
  const database = await openLocalCatalogDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(LOCAL_CATALOG_MEDIA_STORE, "readwrite");
      transaction.objectStore(LOCAL_CATALOG_MEDIA_STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error("Foto lokal belum dihapus."));
      transaction.onerror = () => reject(transaction.error ?? new Error("Foto lokal belum dihapus."));
    });
  } finally {
    database.close();
  }
}
