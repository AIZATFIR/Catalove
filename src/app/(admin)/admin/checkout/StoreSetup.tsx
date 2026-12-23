"use client";

import Link from "next/link";
import { useState } from "react";

export function StoreSetup() {
  const [storeSlug, setStoreSlug] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (storeSlug) {
    return (
      <section className="space-y-3">
        <p>Katalog privat sudah dibuat.</p>
        <Link className="block underline" href={`/s/${encodeURIComponent(storeSlug)}?canvas=1`}>Lanjutkan Desain</Link>
        <Link className="block underline" href="/admin/products/new">Tambah Produk Pertama</Link>
      </section>
    );
  }

  return (
    <form className="space-y-3" onSubmit={async (event) => {
      event.preventDefault();
      if (busy) return;
      const form = new FormData(event.currentTarget);
      setBusy(true);
      setMessage("");
      try {
        const response = await fetch("/api/stores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.get("name"), slug: form.get("slug"), whatsapp: form.get("whatsapp") }),
        });
        const payload = await response.json();
        if (!response.ok || !payload.store?.slug) {
          setMessage(payload.error || "Katalog belum berhasil dibuat.");
          return;
        }
        try {
          window.localStorage.setItem("catalove-admin-store-slug", payload.store.slug);
        } catch {
          // The authenticated owner can still open the admin dashboard.
        }
        setStoreSlug(payload.store.slug);
      } catch {
        setMessage("Koneksi terputus. Coba lagi dengan alamat katalog yang sama.");
      } finally {
        setBusy(false);
      }
    }}>
      <label className="block">
        Nama toko
        <input className="mt-1 block min-h-12 w-full rounded-xl border bg-transparent px-3 py-2" name="name" autoComplete="organization" required minLength={2} maxLength={60} />
      </label>
      <label className="block">
        WhatsApp toko
        <input className="mt-1 block min-h-12 w-full rounded-xl border bg-transparent px-3 py-2" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="08… atau +62…" required minLength={10} maxLength={24} />
        <span className="mt-1 block text-sm opacity-75">Pembeli menghubungi nomor ini untuk tanya atau pesan.</span>
      </label>
      <label className="block">
        Alamat katalog
        <input className="mt-1 block min-h-12 w-full rounded-xl border bg-transparent px-3 py-2" name="slug"
          required maxLength={50} pattern="[a-z0-9](?:[a-z0-9\-]{0,48}[a-z0-9])?" />
      </label>
      {message && <p role="alert">{message}</p>}
      <button type="submit" className="min-h-12 rounded-xl border px-5 py-3 font-semibold" disabled={busy}>
        {busy ? "Menyiapkan katalog…" : "Buat katalog privat"}
      </button>
    </form>
  );
}
