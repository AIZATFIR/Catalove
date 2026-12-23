import { getCurrentStoreSlug } from "@/lib/store-routing";
import { LOCAL_PRODUCT_DRAFTS_STORE, openLocalCatalogDatabase } from "@/lib/admin/local-catalog-storage";

export function productDraftKey(productId = "new") {
  return JSON.stringify([getCurrentStoreSlug(), productId]);
}

function draftTransaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    void openLocalCatalogDatabase().then((db) => {
      try {
        const transaction = db.transaction(LOCAL_PRODUCT_DRAFTS_STORE, mode);
        const result = run(transaction.objectStore(LOCAL_PRODUCT_DRAFTS_STORE));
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
    }).catch(reject);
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
