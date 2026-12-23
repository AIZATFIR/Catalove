"use client";

import { useState } from "react";
import { clearPublishedCanvasDraft, fetchBusinessSettings, readCanvasDraft } from "@/lib/business-settings";
import { getCurrentStoreSlug } from "@/lib/store-routing";

export function CanvasConflictNotice({ onResolved }: { onResolved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function reloadPublishedDesign() {
    if (busy) return;
    const storeSlug = getCurrentStoreSlug();
    const draft = readCanvasDraft(storeSlug);
    setBusy(true);
    setMessage("");

    try {
      const latest = await fetchBusinessSettings({ requireFresh: true });
      if (getCurrentStoreSlug() !== storeSlug) return;
      if (!latest.catalog_revision) throw new Error("Versi terbit belum bisa dibaca.");
      if (draft) {
        if (JSON.stringify(draft) !== JSON.stringify(readCanvasDraft(storeSlug))) {
          setMessage("Draft berubah saat katalog dimuat. Coba lagi setelah selesai mengedit.");
          return;
        }
        const previous = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(previous);
        const download = document.createElement("a");
        download.href = url;
        download.download = `catalove-${storeSlug}-draft.json`;
        download.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        clearPublishedCanvasDraft(draft, storeSlug);
      }
      onResolved();
    } catch {
      setMessage("Versi terbit belum bisa dibaca. Draft masih tersimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 text-sm text-amber-700 dark:text-amber-200">
      <p role="alert">Katalog sudah berubah atau versinya belum dimuat. Draft ini masih ada di browser.</p>
      <button type="button" className="underline underline-offset-4" disabled={busy} onClick={() => void reloadPublishedDesign()}>
        {busy ? "Memuat…" : "Unduh Draft dan Muat Versi Terbit"}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
