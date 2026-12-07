"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { usePathname } from "next/navigation";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { readBusinessSettings, saveBusinessSettings } from "@/lib/business-settings";
import { INITIAL_SETTINGS } from "@/lib/data/seed-catalog";
import { DEFAULT_THEME_CONFIG } from "@/lib/data/universal-presets";
import type { CanvasSectionId } from "@/types/catalove";
import { buildCataloveInquiryWhatsAppUrl, type CatalovePlan } from "@/lib/utils/catalove-whatsapp";
import { buildStoreContactWhatsAppUrl } from "@/lib/utils/store-whatsapp";
import { isTenantStorefrontPath } from "@/lib/store-routing";
import { PUBLIC_SIGNUP_ENABLED } from "@/lib/auth/signup-policy";

export type CatalovePlanId = CatalovePlan;

export const DEFAULT_CANVAS_ORDER: CanvasSectionId[] = ["hero"];

export const DEFAULT_SHOWCASE_ORDER: CanvasSectionId[] = [
  "hero",
  "statement_banner",
  "feed",
  "process_steps",
  "pricing",
  "faq_minimal",
  "cta",
];

export const DEFAULT_SECTION_ORDER: CanvasSectionId[] = DEFAULT_SHOWCASE_ORDER;

export const ALL_CANVAS_SECTIONS: {
  id: CanvasSectionId;
  title: string;
  desc: string;
}[] = [
  { id: "hero", title: "Hero Utama", desc: "Banner pembuka, tipografi & tombol aksi" },
  { id: "feed", title: "Katalog Produk", desc: "Grid/Waterfall/Snap + editor kartu produk" },
  { id: "featured_split", title: "Sorotan Produk", desc: "Foto besar 1 produk + cerita & pesan cepat" },
  { id: "collection_index", title: "Daftar Menu & Harga", desc: "Indeks tipografi nama & harga bersih" },
  { id: "statement_banner", title: "Banner Pernyataan", desc: "Teks besar penegas konsep brand" },
  { id: "lookbook", title: "Lookbook Koleksi", desc: "Kartu visual bertumpuk interaktif" },
  { id: "showcase", title: "Showcase Scroll", desc: "Foto penuh melebar saat di-scroll" },
  { id: "carousel", title: "Galeri Carousel", desc: "Carousel putar koleksi produk" },
  { id: "process_steps", title: "Alur Pesan", desc: "Langkah order 01-03 yang ringkas & jelas" },
  { id: "feature_comparison", title: "Daftar Keunggulan", desc: "Checklist nilai tambah brand tanpa kartu berlebih" },
  { id: "sponsor_slot", title: "Slot Sponsor & Link", desc: "Banner promo, link eksternal, atau slot iklan native" },
  { id: "faq_minimal", title: "Tanya Jawab (FAQ)", desc: "2 kolom pertanyaan & jawaban ringkas" },
  { id: "pricing", title: "Paket & Skema", desc: "Gratis, Business, dan Enterprise" },
  { id: "cta", title: "Ajakan Pesan", desc: "Banner split + tautan langsung ke WA" },
  { id: "custom_content", title: "Konten Kustom", desc: "Tambah blok teks, foto, dan tombol brand" },
];

const PLAN_DETAILS: Record<
  CatalovePlanId,
  {
    name: string;
    price: string;
    priceLabel: string;
    tagline: string;
    features: string[];
  }
> = {
  business: {
    name: "Business",
    price: "Rp 299rb",
    priceLabel: "Harga mulai untuk setup satu kali; bukan total akhir atau biaya bulanan server.",
    tagline: "Dibantu menyiapkan katalog agar siap dipakai.",
    features: [
      "Bantuan setup awal dan input katalog sesuai scope yang disepakati",
      "Warna, susunan halaman, dan identitas brand disiapkan bersama",
      "Akses admin untuk mengubah produk, foto, harga, varian, status siap/PO, dan waktu persiapan sendiri",
      "Katalog siap dibagikan dengan alur WhatsApp setelah layanan produksi siap",
      "Jika layanan produksi dibuka, server bersama dikelola Catalove; biaya rutinnya disepakati terpisah. Domain khusus opsional",
    ],
  },
  enterprise: {
    name: "Enterprise",
    price: "Rp 799rb",
    priceLabel: "Harga mulai untuk setup satu kali; bukan total akhir atau biaya bulanan server.",
    tagline: "Pendampingan dan branding khusus sesuai kebutuhan brand.",
    features: [
      "Semua bantuan setup Business sesuai scope yang disepakati",
      "Kurasi katalog awal berdasarkan materi yang kamu sediakan",
      "Penyesuaian branding dan konten dirinci sebelum pengerjaan",
      "Timeline, jumlah revisi, dan serah-terima disepakati tertulis",
      "Jika layanan produksi dibuka, server bersama dikelola Catalove; biaya rutinnya disepakati terpisah. Domain khusus opsional",
    ],
  },
};

export function openCataloveWhatsApp(plan?: CatalovePlan) {
  if (typeof window === "undefined") return;
  const url = buildCataloveInquiryWhatsAppUrl(INITIAL_SETTINGS.seller_whatsapp, plan);
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function openStorefrontWhatsApp(
  phoneNumber = readBusinessSettings().seller_whatsapp,
  storeName = readBusinessSettings().store_name
) {
  if (typeof window === "undefined") return;
  const url = isTenantStorefrontPath(window.location.pathname)
    ? buildStoreContactWhatsAppUrl(phoneNumber, storeName)
    : buildCataloveInquiryWhatsAppUrl(INITIAL_SETTINGS.seller_whatsapp);
  if (url) window.open(url, "_blank", "noopener,noreferrer");
}

interface PricingSectionProps {
  isCanvasMode?: boolean;
  onEnableCanvasMode?: () => void;
}

export function PricingSection({
  isCanvasMode = false,
  onEnableCanvasMode,
}: PricingSectionProps) {
  const pathname = usePathname() || "/";
  const settings = useBusinessSettings();
  const [selectedPlan, setSelectedPlan] = useState<CatalovePlanId>("business");
  if (isTenantStorefrontPath(pathname)) return null;
  const pricingCfg = settings.theme_config?.section_configs?.pricing;
  const headingText = pricingCfg?.title ?? "Pilih cara bangun katalog brandmu.";
  const subtitleText = pricingCfg?.subtitle ??
    "Coba demo tanpa biaya. Untuk setup atau branding, tanyakan paket lewat WhatsApp. Hosting produksi belum dibuka; semua biaya dan periodenya akan tertulis sebelum kamu setuju.";

  const updatePricingConfig = (field: "title" | "subtitle", value: string) => {
    const activeTheme = settings.theme_config || DEFAULT_THEME_CONFIG;
    saveBusinessSettings({
      ...settings,
      theme_config: {
        ...activeTheme,
        section_configs: {
          ...(activeTheme.section_configs || {}),
          pricing: {
            ...(activeTheme.section_configs?.pricing || {}),
            [field]: value,
          },
        },
      },
    });
  };

  const handleStartCanvas = () => {
    if (onEnableCanvasMode) {
      onEnableCanvasMode();
    } else if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("catalove-toggle-canvas", { detail: { open: true } })
      );
    }
    if (typeof window !== "undefined" && !isCanvasMode) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <section id="harga" aria-labelledby="pricing-heading">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12 space-y-10">
        <div className="max-w-2xl space-y-3">
          {isCanvasMode ? (
            <input
              type="text"
              value={headingText}
              onChange={(e) => updatePricingConfig("title", e.target.value)}
              aria-label="Edit judul paket harga"
              className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 font-serif text-3xl sm:text-5xl font-medium leading-[1.12] tracking-tight text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <h2
              id="pricing-heading"
              className="font-serif text-3xl sm:text-5xl font-medium leading-[1.12] tracking-tight text-[var(--storefront-ink)]"
            >
              {headingText}
            </h2>
          )}

          {isCanvasMode ? (
            <input
              type="text"
              value={subtitleText}
              onChange={(e) => updatePricingConfig("subtitle", e.target.value)}
              aria-label="Edit subjudul paket harga"
              className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-sm sm:text-base text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <p className="text-sm sm:text-base text-[var(--storefront-ink)] opacity-75">
              {subtitleText}
            </p>
          )}
        </div>

        <aside className="grid gap-4 rounded-2xl border border-[var(--storefront-line)] bg-[var(--storefront-surface)] p-5 text-sm sm:grid-cols-[auto_1fr] sm:items-start sm:p-6" aria-label="Status layanan dan penjelasan biaya">
          <span className="inline-flex w-fit items-center rounded-full border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-3 py-1 text-xs font-bold text-[var(--storefront-accent)]">Preview · belum menerima order produksi</span>
          <div className="space-y-2 text-[var(--storefront-ink)]">
            <p className="font-semibold">Belum ada pembayaran atau tagihan sekarang.</p>
            <p className="opacity-75">Demo bisa dijelajahi, tetapi katalog klien dan pesanan sungguhan belum dibuka. Tombol WhatsApp hanya untuk bertanya; kami belum menerima pembayaran untuk layanan produksi.</p>
          </div>
        </aside>

        <section
          aria-labelledby="fee-summary-heading"
          className="space-y-5 border-y border-[var(--storefront-line)] py-6 sm:py-8"
        >
          <div className="max-w-2xl space-y-2">
            <h3 id="fee-summary-heading" className="font-serif text-2xl font-medium text-[var(--storefront-ink)] sm:text-3xl">
              Rincian biayanya sebelum kamu setuju.
            </h3>
            <p className="text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">
              Belum ada tagihan sekarang. Kalau layanan produksi nanti dibuka, semua nominal dan tanggalnya disepakati tertulis lebih dulu.
            </p>
          </div>
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--storefront-accent)]">Sekarang</dt>
              <dd className="text-lg font-semibold text-[var(--storefront-ink)]">Rp0</dd>
              <dd className="text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">Demo untuk dijelajahi. Belum ada pembayaran, akun Free baru, atau order produksi.</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--storefront-accent)]">Setup katalog</dt>
              <dd className="text-lg font-semibold text-[var(--storefront-ink)]">Mulai Rp299rb / Rp799rb</dd>
              <dd className="text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">Biaya pekerjaan satu kali. Harga akhir mengikuti produk, branding, dan revisi yang ditulis di penawaran.</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--storefront-accent)]">Layanan bulanan</dt>
              <dd className="text-lg font-semibold text-[var(--storefront-ink)]">Belum ditetapkan</dd>
              <dd className="text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">Belum ditagih. Jika aktif, kamu membayar tarif Catalove yang disetujui; provider tidak menagihmu langsung.</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--storefront-accent)]">Domain khusus</dt>
              <dd className="text-lg font-semibold text-[var(--storefront-ink)]">Opsional</dd>
              <dd className="text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">Biaya registrasi, perpanjangan, dan pihak yang membayar dicantumkan terpisah jika dipilih.</dd>
            </div>
          </dl>
          <p className="border-l-2 border-[var(--storefront-accent)] pl-4 text-sm leading-relaxed text-[var(--storefront-ink)]">
            <strong>Total sebelum aktif:</strong> setup satu kali + layanan bulanan yang disepakati + domain atau pekerjaan tambahan bila dipilih. Tagihan rutin baru mulai pada tanggal layanan aktif yang kamu setujui.
          </p>
        </section>

        <div className="grid gap-5 md:grid-cols-3 items-stretch">
          <article className="flex flex-col justify-between rounded-xl bg-[var(--storefront-surface)] p-6 sm:p-8">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[var(--storefront-accent)]">Mulai tanpa biaya</p>
              <h3 className="font-serif text-2xl font-medium text-[var(--storefront-ink)]">Gratis</h3>
              <p className="text-sm text-[var(--storefront-ink)] opacity-75">{PUBLIC_SIGNUP_ENABLED ? "Coba editor dan siapkan katalog dengan batas produk dan foto yang jelas. Gratis, tanpa iklan pihak ketiga di tokomu. Selagi preview, gunakan data contoh dan jangan andalkan untuk order bisnis penting." : "Jelajahi editor demo tanpa akun. Pendaftaran Free dibuka setelah perlindungan akun dan layanan penyimpanan siap."}</p>
              <ul className="space-y-3 text-sm text-[var(--storefront-ink)] opacity-90">
                {["Maksimal 25 produk dan 50 foto yang diunggah (2 MiB per foto, total 100 MiB per katalog)", "Foto yang di-host Catalove memakai kapasitas preview bersama; jika penuh, upload dijeda tanpa menghapus foto lama", "Kelola produk, harga, varian, status siap/PO, dan waktu persiapan", "Lihat alur WhatsApp dalam demo; order pelanggan sungguhan belum dibuka", "Powered by Catalove"].map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--storefront-accent)]" /><span>{feature}</span></li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 pt-8">
              <Link
                href={PUBLIC_SIGNUP_ENABLED ? "/admin/register" : "/catalog"}
                className="touch-target inline-flex items-center justify-center rounded-full bg-[var(--storefront-accent)] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:brightness-95"
              >
                {PUBLIC_SIGNUP_ENABLED ? "Coba gratis" : "Jelajahi demo katalog"}
              </Link>
              <button type="button" onClick={handleStartCanvas} className="touch-target rounded-full border border-[var(--storefront-line)] px-5 py-3.5 text-sm font-semibold text-[var(--storefront-ink)] transition-colors hover:border-[var(--storefront-accent)]">Coba editor demo</button>
            </div>
          </article>

          {(["business", "enterprise"] as CatalovePlanId[]).map((plan) => {
            const details = PLAN_DETAILS[plan];
            return (
              <article key={plan} className={`flex flex-col justify-between rounded-xl p-6 sm:p-8 ${plan === "enterprise" ? "border-2 border-[var(--storefront-accent)] bg-[var(--storefront-background)]" : "bg-[var(--storefront-surface)]"}`}>
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[var(--storefront-accent)]">{plan === "business" ? "Untuk bisnis yang berkembang" : "Branding dan pendampingan khusus"}</p>
                  <h3 className="font-serif text-2xl font-medium text-[var(--storefront-ink)]">{details.name}</h3>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-serif text-4xl font-semibold tabular-nums text-[var(--storefront-ink)]">Mulai {details.price}</span>
                  </div>
                  <p className="text-sm text-[var(--storefront-ink)] opacity-75">{details.tagline} {details.priceLabel}</p>
                  <ul className="space-y-3 text-sm text-[var(--storefront-ink)] opacity-90">
                    {details.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--storefront-accent)]" /><span>{feature}</span></li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
        <div className="grid gap-8 rounded-2xl border border-[var(--storefront-line)] bg-[var(--storefront-surface)] p-5 sm:p-8 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--storefront-accent)]">Kalau nanti membeli</p>
              <h3 className="font-serif text-2xl font-medium text-[var(--storefront-ink)]">Server dibayar Catalove, bukan olehmu ke provider.</h3>
              <p className="text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">Kamu membayar satu biaya bulanan langsung ke Catalove sesuai penawaran tertulis. Tidak ada tagihan langsung dari Supabase atau Google Cloud ke klien. Nominal bulanannya belum ditetapkan karena server produksi dan pemakaian nyata belum diukur.</p>
              <p className="text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">Tarif bulanan Catalove dihitung dari porsi biaya server bersama, pemakaian katalog, dan operasi/dukungan. Sebelum kamu setuju, penawaran mencantumkan tarif, batas produk/foto/traffic, dukungan, dan tanggal mulai.</p>
              <details className="rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-4 py-3 text-sm text-[var(--storefront-ink)]">
                <summary className="touch-target cursor-pointer font-semibold">Dasar biaya server Catalove</summary>
                <p className="mt-3 leading-relaxed opacity-75">Acuan biaya internal saat ini: Supabase Pro mulai US$25 per bulan untuk satu project bersama Catalove, bukan US$25 untuk setiap katalog. Cloud Run dan transfer data mengikuti pemakaian. Catalove mengelola dan membayar tagihan provider bersama; harga provider ini bukan tarif Catalove untuk klien.</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  <a href="https://supabase.com/pricing" target="_blank" rel="noreferrer" className="inline-flex text-xs font-semibold text-[var(--storefront-accent)] underline underline-offset-4">Lihat harga Supabase</a>
                  <a href="https://cloud.google.com/run/pricing" target="_blank" rel="noreferrer" className="inline-flex text-xs font-semibold text-[var(--storefront-accent)] underline underline-offset-4">Lihat harga Cloud Run</a>
                </div>
              </details>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-[var(--storefront-background)] p-4"><dt className="font-semibold text-[var(--storefront-ink)]">Setup satu kali</dt><dd className="mt-1 text-[var(--storefront-ink)] opacity-75">Mulai Rp299rb / Rp799rb. Scope final dan jadwal pembayaran tercantum di penawaran.</dd></div>
              <div className="rounded-xl bg-[var(--storefront-background)] p-4"><dt className="font-semibold text-[var(--storefront-ink)]">Server & operasi</dt><dd className="mt-1 text-[var(--storefront-ink)] opacity-75">Biaya rutin terpisah; nominal, batas layanan, dan periode disepakati tertulis sebelum aktif.</dd></div>
              <div className="rounded-xl bg-[var(--storefront-background)] p-4"><dt className="font-semibold text-[var(--storefront-ink)]">Domain khusus</dt><dd className="mt-1 text-[var(--storefront-ink)] opacity-75">Opsional. Harga registrasi dan perpanjangan dijelaskan terpisah.</dd></div>
            </dl>
            <p className="text-xs leading-relaxed text-[var(--storefront-ink)] opacity-65">Total biaya produksi belum bisa dipastikan sebelum server dan pemakaian nyata diukur. Sebelum layanan aktif, Catalove akan mencantumkan biaya bulanan, batas layanan, dan tanggal mulai di penawaran. Kamu membayar Catalove sesuai penawaran; tagihan baru mulai pada tanggal yang disetujui. Biaya selama periode yang disepakati tidak berubah tanpa persetujuanmu; perubahan harga dibahas sebelum perpanjangan. Jika biaya layanan yang berkelanjutan belum bisa dihitung, Catalove tetap preview dan tidak meminta pembayaran produksi.</p>
            <ol className="grid gap-3 text-sm text-[var(--storefront-ink)] sm:grid-cols-2">
              <li><span className="mr-2 font-semibold text-[var(--storefront-accent)]">01</span>Tanya kebutuhan dan pilih paket melalui WhatsApp. Pesanmu hanya permintaan informasi.</li>
              <li><span className="mr-2 font-semibold text-[var(--storefront-accent)]">02</span>Jika layanan siap, Catalove kirim penawaran tertulis: setup satu kali, biaya server bulanan, domain opsional, batas, dukungan, dan tanggal tagih.</li>
              <li><span className="mr-2 font-semibold text-[var(--storefront-accent)]">03</span>Kamu meninjau semua biaya dan menyetujui secara tertulis. Pembayaran hanya mengikuti cara dan jadwal pada penawaran.</li>
              <li><span className="mr-2 font-semibold text-[var(--storefront-accent)]">04</span>Katalog dibuat sebagai draft. Kamu cek harga, status siap/PO, waktu persiapan, tampilan HP, dan kontak; publikasi setelah persetujuanmu.</li>
            </ol>
          </div>
          <div className="flex flex-col gap-3 lg:items-end">
            <label htmlFor="catalove-plan-inquiry" className="text-sm font-medium text-[var(--storefront-ink)]">Paket yang ingin dibahas</label>
            <select id="catalove-plan-inquiry" value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value as CatalovePlanId)} className="min-h-12 w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-4 text-sm text-[var(--storefront-ink)] outline-none focus:border-[var(--storefront-accent)] lg:max-w-sm">
              <option value="business">Business — mulai Rp299rb</option>
              <option value="enterprise">Enterprise — mulai Rp799rb</option>
            </select>
            <button type="button" onClick={() => openCataloveWhatsApp(selectedPlan)} className="touch-target min-h-12 w-full rounded-full bg-[var(--storefront-accent)] px-7 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 lg:max-w-sm">
              Tanya harga dan ketersediaan via WhatsApp
            </button>
              <p className="max-w-sm text-xs leading-relaxed text-[var(--storefront-ink)] opacity-65 lg:text-right">WhatsApp membuka draf pertanyaan yang bisa kamu edit. Belum ada pembayaran atau tagihan otomatis di website.</p>
            <Link href="/terms" className="text-xs font-semibold text-[var(--storefront-accent)] underline underline-offset-4 lg:max-w-sm lg:text-right">Baca Ketentuan Preview</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
