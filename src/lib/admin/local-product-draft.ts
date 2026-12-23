import { getCurrentStoreSlug } from "@/lib/store-routing";

const STORE_NAME = "product-drafts";

export function productDraftKey(productId = "new") {
  return JSON.stringify([getCurrentStoreSlug(), productId]);
}

function draftTransaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("catalove-local-catalog", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const transaction = db.transaction(STORE_NAME, mode);
        const result = run(transaction.objectStore(STORE_NAME));
        transaction.oncomplete = () => {
          db.close();
          resolve(result.result);
        };
        transaction.onabort = () => {
          db.close();
          reject(transaction.error ?? new Error("Penyimpanan draft terhenti."));
        };
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  });
}

export function readProductDraft<T>(key: string): Promise<T | undefined> {
  return draftTransaction("readonly", (store) => store.get(key));
}

export async function saveProductDraft<T>(key: string, snapshot: T): Promise<void> {
  await draftTransaction("readwrite", (store) => store.put(snapshot, key));
}

export async function removeProductDraft(key: string): Promise<void> {
  await draftTransaction("readwrite", (store) => store.delete(key));
}
