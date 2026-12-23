"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Invoice = {
  invoiceId: string;
  amountIdr: number;
  expiresAt: string;
  qrUrl: string;
};

export function PaymentPanel() {
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function openInvoice() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/billing/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "open" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.status === "paid") {
        setInvoice(null);
        router.refresh();
      } else if (data.invoiceId && data.qrUrl) {
        setInvoice(data);
      } else {
        setMessage("Tagihan ini sudah ditutup. Tunggu sampai masa tagihan berakhir sebelum mencoba lagi.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tagihan belum tersedia.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!invoice) return;
    let stopped = false;
    let running = false;
    const check = async () => {
      if (running) return;
      running = true;
      try {
        const response = await fetch("/api/billing/invoices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "status", invoiceId: invoice.invoiceId }),
        });
        const data = await response.json();
        if (stopped) return;
        if (data.status === "paid") {
          setInvoice(null);
          setMessage("");
          router.refresh();
        } else if (data.status === "closed") {
          setInvoice(null);
          setMessage("Tagihan ditutup. Bila saldo sudah terpotong, hubungi dukungan sebelum mencoba lagi.");
        } else if (!response.ok) {
          setMessage("Konfirmasi tertunda. Bila saldo sudah terpotong, jangan bayar lagi.");
        }
      } catch {
        if (!stopped) setMessage("Koneksi terputus. Status akan diperiksa kembali otomatis.");
      } finally {
        running = false;
      }
    };
    const timer = window.setInterval(() => void check(), 15_000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [invoice, router]);

  return (
    <section className="space-y-3" aria-label="Pembayaran QRIS">
      {invoice ? (
        <>
          <p>Bayar Rp{invoice.amountIdr.toLocaleString("id-ID")} dengan QRIS.</p>
          {/* Midtrans serves the payment QR from its own origin. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={invoice.qrUrl} alt="Kode QRIS tagihan Catalove Pro" width={240} height={240} />
          <p>Tagihan {invoice.invoiceId}</p>
          <p>Berakhir {new Date(invoice.expiresAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.</p>
          <p>Status pembayaran diperiksa otomatis. Kamu bisa kembali ke halaman ini untuk membuka tagihan.</p>
        </>
      ) : (
        <button type="button" className="rounded-md border px-4 py-2" disabled={busy} onClick={() => void openInvoice()}>
          {busy ? "Membuka tagihan…" : "Buka tagihan QRIS"}
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
