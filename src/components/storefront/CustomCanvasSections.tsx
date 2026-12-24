"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpRight, Check, ChevronDown, Image as ImageIcon, Plus, ShoppingBag, Trash2 } from "lucide-react";
import type { Product } from "@/types/bakery";
import type { CanvasSectionId, CustomContentBlock, SectionCustomConfig } from "@/types/catalove";
import { ProductImage } from "@/components/storefront/ProductImage";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { saveBusinessSettings, saveCanvasDraft } from "@/lib/business-settings";
import { DEFAULT_THEME_CONFIG } from "@/lib/data/universal-presets";
import { useCart } from "@/context/CartContext";
import { formatProductPrice } from "@/lib/utils/product-price";
import { openStorefrontWhatsApp } from "@/components/storefront/PricingSection";
import { getProductDetailPath, isTenantStorefrontPath } from "@/lib/store-routing";
import {
  appendCustomContentBlock,
  isSafeCustomContentUrl,
  patchSectionCustomConfig,
  moveCustomContentBlock,
  publishedCustomContentBlocks,
  removeCustomContentBlock,
  replaceCustomContentBlock,
  shouldSaveSectionChangesToLocalDraft,
} from "@/lib/custom-content";

function useSectionConfig(sectionId: CanvasSectionId, isCanvasMode = false) {
  const pathname = usePathname() || "/";
  const settings = useBusinessSettings(isCanvasMode);
  const activeTheme = settings.theme_config || DEFAULT_THEME_CONFIG;
  const config: SectionCustomConfig =
    activeTheme.section_configs?.[sectionId] || {};

  const updateConfig = (patch: Partial<SectionCustomConfig>) => {
    const nextSettings = {
      ...settings,
      theme_config: patchSectionCustomConfig(activeTheme, sectionId, patch),
    };
    if (shouldSaveSectionChangesToLocalDraft(pathname, isCanvasMode)) {
      saveCanvasDraft(nextSettings);
    } else {
      saveBusinessSettings(nextSettings);
    }
  };

  return { settings, config, updateConfig };
}

export function CustomContentSection({
  isCanvasMode = false,
}: {
  isCanvasMode?: boolean;
}) {
  const { config, updateConfig } = useSectionConfig("custom_content", isCanvasMode);
  const blocks = config.content_blocks || [];
  const visibleBlocks = isCanvasMode ? blocks : publishedCustomContentBlocks(blocks);

  const updateBlock = (block: CustomContentBlock) => {
    updateConfig({ content_blocks: replaceCustomContentBlock(blocks, block) });
  };

  const addBlock = (type: CustomContentBlock["type"]) => {
    const id = crypto.randomUUID();
    const next: CustomContentBlock =
      type === "text"
        ? { id, type, title: "Judul baru", text: "Tulis sesuatu tentang brandmu." }
        : type === "image"
        ? { id, type, image_url: "", alt: "" }
        : type === "button"
          ? { id, type, label: "Lihat selengkapnya", url: "/catalog" }
          : { id, type };
    updateConfig({ content_blocks: appendCustomContentBlock(blocks, next) });
  };

  const updateOrder = (id: string, direction: -1 | 1) => {
    updateConfig({ content_blocks: moveCustomContentBlock(blocks, id, direction) });
  };

  const removeBlock = (id: string) => {
    updateConfig({ content_blocks: removeCustomContentBlock(blocks, id) });
  };

  if (!isCanvasMode && visibleBlocks.length === 0) return null;

  return (
    <section aria-label="Konten Kustom" className="mx-auto max-w-5xl px-4 sm:px-8 lg:px-12">
      <div className="space-y-5">
        {visibleBlocks.map((block, index) => (
          <article
            key={block.id}
            className={`relative min-w-0 ${block.type === "divider" ? "py-3" : "overflow-hidden rounded-2xl bg-[var(--storefront-surface)] p-5 sm:p-8"}`}
          >
            {isCanvasMode && (
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-black/[0.05] dark:border-white/[0.08] pb-3">
                <span className="text-xs font-semibold text-[var(--storefront-accent)]">
                  {block.type === "text" ? "Teks" : block.type === "image" ? "Foto" : block.type === "button" ? "Link" : "Pembatas"} · {index + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" disabled={index === 0} onClick={() => updateOrder(block.id, -1)} aria-label="Pindahkan blok ke atas" className="rounded-lg bg-[var(--storefront-background)] p-1.5 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" disabled={index === visibleBlocks.length - 1} onClick={() => updateOrder(block.id, 1)} aria-label="Pindahkan blok ke bawah" className="rounded-lg bg-[var(--storefront-background)] p-1.5 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" onClick={() => removeBlock(block.id)} aria-label="Hapus blok" className="rounded-lg bg-rose-500/10 p-1.5 text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            )}

            {block.type === "text" && (
              <div className="space-y-3">
                {isCanvasMode ? (
                  <input value={block.title} onChange={(e) => updateBlock({ ...block, title: e.target.value })} aria-label="Judul blok teks" className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 px-3 py-2 font-serif text-2xl sm:text-3xl text-[var(--storefront-ink)] focus:outline-none" />
                ) : (
                  block.title && <h2 className="font-serif text-2xl sm:text-4xl font-medium text-[var(--storefront-ink)]">{block.title}</h2>
                )}
                {isCanvasMode ? (
                  <textarea value={block.text} onChange={(e) => updateBlock({ ...block, text: e.target.value })} aria-label="Isi blok teks" rows={4} className="w-full resize-y rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 px-3 py-2 text-sm sm:text-base leading-relaxed text-[var(--storefront-ink)] focus:outline-none" />
                ) : (
                  <p className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-[var(--storefront-ink)] opacity-80">{block.text}</p>
                )}
              </div>
            )}

            {block.type === "image" && (
              <div className="space-y-3">
                {block.image_url && isSafeCustomContentUrl(block.image_url) ? (
                  <div className="relative aspect-[16/8] overflow-hidden rounded-xl bg-[var(--storefront-background)]">
                    <Image src={block.image_url} alt={block.alt || ""} fill unoptimized sizes="(max-width: 768px) 100vw, 900px" className="object-cover" />
                  </div>
                ) : (
                  <div className="flex aspect-[16/8] items-center justify-center rounded-xl bg-[var(--storefront-background)] text-[var(--storefront-ink)] opacity-60"><ImageIcon className="h-8 w-8" /></div>
                )}
                {isCanvasMode && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input type="url" value={block.image_url} onChange={(e) => updateBlock({ ...block, image_url: e.target.value })} aria-label="URL foto" placeholder="https://... URL foto" className="rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 px-3 py-2 text-sm focus:outline-none" />
                    <input value={block.alt} onChange={(e) => updateBlock({ ...block, alt: e.target.value })} aria-label="Deskripsi foto" placeholder="Deskripsi foto" className="rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 px-3 py-2 text-sm focus:outline-none" />
                  </div>
                )}
              </div>
            )}

            {block.type === "button" && (
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                {isCanvasMode ? (
                  <>
                    <input value={block.label} onChange={(e) => updateBlock({ ...block, label: e.target.value })} aria-label="Label tombol" className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 px-3 py-2 text-sm focus:outline-none sm:w-auto" />
                    <input type="url" value={block.url} onChange={(e) => updateBlock({ ...block, url: e.target.value })} aria-label="Tautan tombol" placeholder="/catalog atau https://..." className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 px-3 py-2 text-sm focus:outline-none sm:flex-1" />
                  </>
                ) : (
                  isSafeCustomContentUrl(block.url) && (
                    <a href={block.url} target={/^https?:\/\//i.test(block.url) ? "_blank" : undefined} rel={/^https?:\/\//i.test(block.url) ? "noopener noreferrer" : undefined} className="inline-flex items-center gap-2 rounded-full bg-[var(--storefront-accent)] px-6 py-3 text-sm font-semibold text-white hover:opacity-90">
                      {block.label}<ArrowUpRight className="h-4 w-4" />
                    </a>
                  )
                )}
              </div>
            )}

            {block.type === "divider" && (
              <hr aria-label="Pembatas konten" className="border-0 border-t border-[var(--storefront-ink)]/20" />
            )}
          </article>
        ))}

        {isCanvasMode && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--storefront-surface)] p-4">
            <span className="mr-1 text-xs font-semibold text-[var(--storefront-ink)]">+ Elemen:</span>
            <button type="button" onClick={() => addBlock("text")} className="min-h-11 rounded-full bg-[var(--storefront-accent)] px-4 py-2 text-xs sm:text-sm font-semibold text-white">+ Teks</button>
            <button type="button" onClick={() => addBlock("image")} className="min-h-11 rounded-full bg-[var(--storefront-background)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--storefront-ink)]">+ Foto</button>
            <button type="button" onClick={() => addBlock("button")} className="min-h-11 rounded-full bg-[var(--storefront-background)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--storefront-ink)]">+ Link</button>
            <button type="button" onClick={() => addBlock("divider")} className="min-h-11 rounded-full bg-[var(--storefront-background)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--storefront-ink)]">+ Pembatas</button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 1. FEATURED PRODUCT SPLIT
 * ========================================================================== */
export function FeaturedSplitSection({
  products,
  isCanvasMode = false,
}: {
  products: Product[];
  isCanvasMode?: boolean;
}) {
  const pathname = usePathname() || "/";
  const { settings, config, updateConfig } = useSectionConfig("featured_split", isCanvasMode);
  const { addItem, openCart } = useCart();
  const currency = settings.currency_symbol || "Rp";

  const activeProducts = products.filter((p) => p.is_active);
  const selected =
    activeProducts.find((p) => p.id === config.featured_product_id) ||
    activeProducts[0];

  if (!selected) {
    return isCanvasMode ? (
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12 text-center text-sm opacity-70">
        Belum ada produk aktif untuk ditampilkan pada Sorotan Produk.
      </div>
    ) : null;
  }

  const image =
    selected.images?.find((img) => img.is_primary) || selected.images?.[0];
  const titleText = config.title ?? selected.name;
  const descText = config.subtitle ?? selected.description;
  const ctaText = config.cta_text ?? "Pesan Sekarang";

  return (
    <section aria-label={titleText}>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-[var(--storefront-surface)]">
            <ProductImage
              src={image?.storage_path}
              alt={image?.alt_text || selected.name}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6 max-w-xl min-w-0">
          {isCanvasMode && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wider opacity-70">
                Produk Sorotan
              </label>
              <select
                value={selected.id}
                onChange={(e) =>
                  updateConfig({ featured_product_id: e.target.value })
                }
                className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/80 dark:bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-900 dark:text-white focus:outline-none"
              >
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatProductPrice(p.price_mode, p.base_price, currency, Boolean(p.variants?.length))})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isCanvasMode ? (
            <input
              type="text"
              value={titleText}
              onChange={(e) => updateConfig({ title: e.target.value })}
              aria-label="Edit judul sorotan produk"
              className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-2 font-serif text-3xl sm:text-5xl font-medium leading-[1.14] text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <h2 className="font-serif text-3xl sm:text-5xl font-medium leading-[1.14] tracking-tight text-[var(--storefront-ink)]">
              {titleText}
            </h2>
          )}

          {isCanvasMode ? (
            <textarea
              rows={3}
              value={descText}
              onChange={(e) => updateConfig({ subtitle: e.target.value })}
              aria-label="Edit deskripsi sorotan produk"
              className="w-full resize-none rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-2 text-sm sm:text-base leading-relaxed text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <p className="text-sm sm:text-base leading-relaxed text-[var(--storefront-ink)] opacity-80">
              {descText}
            </p>
          )}

          <p className="font-serif text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--storefront-ink)]">
            {formatProductPrice(selected.price_mode, selected.base_price, currency, Boolean(selected.variants?.length))}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isCanvasMode ? (
              <div className="inline-flex items-center rounded-full bg-[var(--storefront-accent)] px-6 py-2.5 text-white">
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => updateConfig({ cta_text: e.target.value })}
                  size={Math.max(8, ctaText.length + 1)}
                  aria-label="Edit teks tombol"
                  className="bg-transparent text-center text-sm font-bold text-white focus:outline-none"
                />
              </div>
            ) : selected.price_mode !== "quote" ? (
              <button
                type="button"
                onClick={() => {
                  const v =
                    selected.variants?.find((x) => x.is_default) ||
                    selected.variants?.[0];
                  addItem(selected, v, 1);
                  openCart();
                }}
                className="touch-target inline-flex items-center gap-2 rounded-full bg-[var(--storefront-accent)] px-7 py-3.5 text-sm font-bold text-white hover:opacity-90 transition-opacity"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{ctaText}</span>
              </button>
            ) : null}

            <Link
              href={getProductDetailPath(pathname, selected.slug)}
              className="touch-target inline-flex items-center rounded-full bg-[var(--storefront-surface)] px-6 py-3.5 text-sm font-semibold text-[var(--storefront-ink)] hover:brightness-95 transition-all"
            >
              Detail
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. ARCHITECTURAL COLLECTION PRICE INDEX
 * ========================================================================== */
export function CollectionIndexSection({
  products,
  isCanvasMode = false,
}: {
  products: Product[];
  isCanvasMode?: boolean;
}) {
  const pathname = usePathname() || "/";
  const { settings, config, updateConfig } =
    useSectionConfig("collection_index", isCanvasMode);
  const { addItem, openCart } = useCart();
  const currency = settings.currency_symbol || "Rp";

  const activeProducts = products.filter((p) => p.is_active).slice(0, 12);
  const titleText = config.title ?? "Daftar Produk & Harga";
  const subtitleText =
    config.subtitle ?? "Pilih langsung item favorit untuk melihat detail atau pesan.";

  return (
    <section aria-label={titleText}>
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12 space-y-8">
        <div className="max-w-2xl space-y-2">
          {isCanvasMode ? (
            <input
              type="text"
              value={titleText}
              onChange={(e) => updateConfig({ title: e.target.value })}
              aria-label="Edit judul daftar produk"
              className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 font-serif text-3xl sm:text-5xl font-medium text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <h2 className="font-serif text-3xl sm:text-5xl font-medium leading-[1.14] tracking-tight text-[var(--storefront-ink)]">
              {titleText}
            </h2>
          )}

          {isCanvasMode ? (
            <input
              type="text"
              value={subtitleText}
              onChange={(e) => updateConfig({ subtitle: e.target.value })}
              aria-label="Edit subjudul daftar produk"
              className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-sm sm:text-base text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            subtitleText && (
              <p className="text-sm sm:text-base text-[var(--storefront-ink)] opacity-75">
                {subtitleText}
              </p>
            )
          )}
        </div>

        <dl className="divide-y divide-black/[0.05] dark:divide-white/[0.07] border-y border-black/[0.05] dark:border-white/[0.07]">
          {activeProducts.map((product) => (
            <div
              key={product.id}
              className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6 py-4"
            >
              <dt className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 min-w-0">
                <Link
                  href={getProductDetailPath(pathname, product.slug)}
                  className="font-serif text-lg sm:text-xl font-medium text-[var(--storefront-ink)] hover:text-[var(--storefront-accent)] transition-colors truncate"
                >
                  {product.name}
                </Link>
                {product.category?.name && (
                  <span className="text-xs text-[var(--storefront-ink)] opacity-60 shrink-0">
                    {product.category.name}
                  </span>
                )}
              </dt>

              <dd className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                <span className="font-serif text-base sm:text-lg font-semibold tabular-nums text-[var(--storefront-ink)]">
                  {formatProductPrice(product.price_mode, product.base_price, currency, Boolean(product.variants?.length))}
                </span>
                {product.price_mode !== "quote" && <button
                  type="button"
                  aria-label={`Tambah ${product.name} ke keranjang`}
                  onClick={() => {
                    const v =
                      product.variants?.find((x) => x.is_default) ||
                      product.variants?.[0];
                    addItem(product, v, 1);
                    openCart();
                  }}
                  className="text-xs font-bold text-[var(--storefront-accent)] hover:underline"
                >
                  Tambah
                </button>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ============================================================================
 * 3. BOLD STATEMENT BANNER
 * ========================================================================== */
export function StatementBannerSection({
  isCanvasMode = false,
}: {
  isCanvasMode?: boolean;
}) {
  const pathname = usePathname() || "/";
  const isTenantStore = isTenantStorefrontPath(pathname);
  const { settings, config, updateConfig } = useSectionConfig("statement_banner", isCanvasMode);
  const titleText =
    config.title ??
    (isTenantStore ? "Pilihan yang dibuat untukmu." : "Satu engine katalog, bebas ubah gaya sesuai karakter brandmu.");
  const subtitleText =
    config.subtitle ??
    (isTenantStore ? "Jelajahi koleksi kami dan hubungi toko untuk memesan." : "Ganti tampilan Waterfall, Snap Feed, Grid, palet warna, hingga link Bio QR tanpa coding.");
  const ctaText = config.cta_text ?? (isTenantStore ? "Lihat Produk" : "Pesan Catalove");

  return (
    <section aria-label="Pernyataan Brand">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 text-center space-y-6">
        {isCanvasMode ? (
          <textarea
            rows={2}
            value={titleText}
            onChange={(e) => updateConfig({ title: e.target.value })}
            aria-label="Edit teks pernyataan"
            className="w-full resize-none rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-4 py-3 text-center font-serif text-3xl sm:text-5xl font-medium leading-[1.15] text-[var(--storefront-ink)] focus:outline-none"
          />
        ) : (
          <h2 className="font-serif text-3xl sm:text-5xl lg:text-[3.5rem] font-medium leading-[1.15] tracking-tight text-[var(--storefront-ink)]">
            {titleText}
          </h2>
        )}

        {isCanvasMode ? (
          <input
            type="text"
            value={subtitleText}
            onChange={(e) => updateConfig({ subtitle: e.target.value })}
            aria-label="Edit subjudul pernyataan"
            className="w-full max-w-2xl mx-auto rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-2 text-center text-sm sm:text-base text-[var(--storefront-ink)] focus:outline-none"
          />
        ) : (
          subtitleText && (
            <p className="mx-auto max-w-2xl text-sm sm:text-lg text-[var(--storefront-ink)] opacity-80">
              {subtitleText}
            </p>
          )
        )}

        {(isTenantStore || isCanvasMode) && <div className="pt-2">
          {isCanvasMode ? (
            <div className="inline-flex items-center rounded-full bg-[var(--storefront-accent)] px-6 py-2.5 text-white">
              <input
                type="text"
                value={ctaText}
                onChange={(e) => updateConfig({ cta_text: e.target.value })}
                size={Math.max(8, ctaText.length + 1)}
                aria-label="Edit teks tombol pernyataan"
                className="bg-transparent text-center text-sm font-bold text-white focus:outline-none"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openStorefrontWhatsApp(settings.seller_whatsapp, settings.store_name)}
              className="touch-target inline-flex items-center justify-center rounded-full bg-[var(--storefront-accent)] px-8 py-3.5 text-sm font-bold text-white hover:opacity-90 transition-opacity"
            >
              {ctaText}
            </button>
          )}
        </div>}
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. MINIMAL ASYMMETRIC FAQ
 * ========================================================================== */
const DEFAULT_FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: "Apakah harga mulai sudah termasuk server dan domain?",
    a: "Harga mulai Business dan Enterprise adalah biaya setup satu kali. Pro mandiri Rp47.000 per bulan mencakup layanan katalog terbit. Catalove membayar provider dan mengelola server bersama. Jika kamu mengambil jasa setup atau domain khusus, penawaran menjelaskan biaya dan perpanjangannya.",
  },
  {
    q: "Gratisnya bagaimana? Ada iklan atau tagihan otomatis?",
    a: "Coba tema dan susunan halaman dengan produk contoh tanpa akun. Draft tersimpan di browser ini dan tidak punya tautan publik. Produk nyata, unggah foto, dan publikasi memerlukan Pro aktif. Tidak ada tagihan otomatis dan tidak ada iklan pihak ketiga di katalogmu. Selama preview publik, gunakan data contoh dan jangan terima pesanan pelanggan sungguhan dulu.",
  },
  {
    q: "Kalau tertarik paket berbayar, apa langkah berikutnya?",
    a: "Coba dulu katalog contoh di Preview. Untuk katalog produk nyata dan tautan publik, diperlukan Pro aktif. Di preview ini, pendaftaran dan pembayaran Pro belum tersedia. Untuk bantuan setup atau desain khusus, minta penawaran tertulis lewat WhatsApp.",
  },
  {
    q: "Bagaimana pemilik mengatur ketersediaan produk?",
    a: "Pemilik dapat mengubah status ready stock atau pre-order serta waktu persiapannya dari panel admin. Catalove belum menghitung, mengurangi, atau mengunci jumlah unit otomatis; pemilik toko tetap mengonfirmasi jumlah yang tersedia sebelum menerima pesanan. Demo publik memakai data contoh; pendaftaran akun baru belum dibuka.",
  },
  {
    q: "Apakah pembeli bisa langsung pesan ke WhatsApp?",
    a: "Setelah layanan produksi dibuka, pembeli dapat meneruskan ringkasan pesanan ke WhatsApp toko dan harus menekan Kirim sendiri. Toko tetap mengonfirmasi stok, harga akhir, pembayaran, dan pengiriman. Di preview sekarang, pesanan pelanggan sungguhan belum dibuka.",
  },
];

export function FaqMinimalSection({
  isCanvasMode = false,
}: {
  isCanvasMode?: boolean;
}) {
  const pathname = usePathname() || "/";
  const isTenantStore = isTenantStorefrontPath(pathname);
  const { config, updateConfig } = useSectionConfig("faq_minimal", isCanvasMode);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const titleText = config.title ?? "FAQ";
  const subtitleText = config.subtitle ?? (isTenantStore
    ? "Info singkat sebelum memesan."
    : "Jawaban singkat sebelum mulai.");
  const tenantFaqItems = [
    { q: "Bagaimana cara memesan?", a: "Pilih produk, isi detail pesanan, lalu lanjutkan ke WhatsApp untuk konfirmasi dengan toko." },
    { q: "Apakah produk selalu tersedia?", a: "Stok dapat berubah. Hubungi toko lewat WhatsApp untuk memastikan ketersediaan." },
    { q: "Bagaimana pengiriman atau pengambilan?", a: "Pilih metode yang tersedia saat memesan, lalu konfirmasi detailnya dengan toko." },
  ];
  const items =
    config.faq_items && config.faq_items.length > 0
      ? config.faq_items
      : isTenantStore ? tenantFaqItems : DEFAULT_FAQ_ITEMS;

  const updateItem = (idx: number, field: "q" | "a", value: string) => {
    const next = items.map((item, i) =>
      i === idx ? { ...item, [field]: value } : item
    );
    updateConfig({ faq_items: next });
  };

  const addItem = () => {
    updateConfig({
      faq_items: [
        ...items,
        { q: "Pertanyaan baru...", a: "Tulis jawaban di sini." },
      ],
    });
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    updateConfig({ faq_items: items.filter((_, i) => i !== idx) });
  };

  return (
    <section aria-label={titleText}>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
        <div className="lg:col-span-5 space-y-3">
          {isCanvasMode ? (
            <input
              type="text"
              value={titleText}
              onChange={(e) => updateConfig({ title: e.target.value })}
              aria-label="Edit judul FAQ"
              className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 font-serif text-3xl sm:text-4xl font-medium text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] tracking-tight text-[var(--storefront-ink)]">
              {titleText}
            </h2>
          )}

          {isCanvasMode ? (
            <input
              type="text"
              value={subtitleText}
              onChange={(e) => updateConfig({ subtitle: e.target.value })}
              aria-label="Edit subjudul FAQ"
              className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-sm text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <p className="text-sm sm:text-base text-[var(--storefront-ink)] opacity-75">
              {subtitleText}
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <dl className="divide-y divide-black/[0.05] dark:divide-white/[0.07] border-y border-black/[0.05] dark:border-white/[0.07]">
            {items.map((item, idx) => (
              <div key={idx} className="py-4">
                {isCanvasMode ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.q}
                        onChange={(e) => updateItem(idx, "q", e.target.value)}
                        aria-label={`Pertanyaan ${idx + 1}`}
                        className="flex-1 rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-2.5 py-1.5 font-serif text-base font-medium text-[var(--storefront-ink)] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() => removeItem(idx)}
                        aria-label="Hapus pertanyaan"
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={item.a}
                      onChange={(e) => updateItem(idx, "a", e.target.value)}
                      aria-label={`Jawaban ${idx + 1}`}
                      className="w-full resize-none rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-2.5 py-1.5 text-sm text-[var(--storefront-ink)] focus:outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <dt>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenIndex(openIndex === idx ? null : idx)
                        }
                        aria-expanded={openIndex === idx}
                        className="flex w-full items-center justify-between gap-4 text-left font-serif text-lg font-medium text-[var(--storefront-ink)] hover:text-[var(--storefront-accent)] transition-colors"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform ${
                            openIndex === idx ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </dt>
                    {openIndex === idx && (
                      <dd className="pt-2.5 text-sm leading-relaxed text-[var(--storefront-ink)] opacity-80">
                        {item.a}
                      </dd>
                    )}
                  </>
                )}
              </div>
            ))}
          </dl>

          {isCanvasMode && (
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--storefront-accent)] px-4 py-2 text-xs font-bold text-[var(--storefront-accent)] hover:bg-[var(--color-surface-tint)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Pertanyaan</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. PROCESS STEPS (Alur katalog dan WhatsApp 01-03)
 * ========================================================================== */
const DEFAULT_PROCESS_STEPS = [
  {
    title: "Bagikan Link",
    desc: "Pasang di bio Instagram, TikTok, atau chat.",
  },
  {
    title: "Pembeli Pilih",
    desc: "Foto, varian, harga, dan status siap/PO tampil jelas.",
  },
  {
    title: "Konfirmasi Toko",
    desc: "Lanjut ke WhatsApp atau tautan checkout tokomu.",
  },
];

export function ProcessStepsSection({
  isCanvasMode = false,
}: {
  isCanvasMode?: boolean;
}) {
  const { config, updateConfig } = useSectionConfig("process_steps", isCanvasMode);
  const eyebrowText = config.eyebrow ?? "05 · Alur";
  const titleText = config.title ?? "Tiga langkah, tanpa ribet.";
  const subtitleText =
    config.subtitle ??
    "Dari satu link katalog ke percakapan yang jelas.";
  const items =
    config.steps_items && config.steps_items.length > 0
      ? config.steps_items
      : DEFAULT_PROCESS_STEPS;

  const updateItem = (idx: number, field: "title" | "desc", value: string) => {
    const next = items.map((item, i) =>
      i === idx ? { ...item, [field]: value } : item
    );
    updateConfig({ steps_items: next });
  };

  const addItem = () => {
    updateConfig({
      steps_items: [
        ...items,
        { title: "Langkah Baru", desc: "Penjelasan singkat langkah ini." },
      ],
    });
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    updateConfig({ steps_items: items.filter((_, i) => i !== idx) });
  };

  return (
    <section aria-label={titleText}>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
        <div className="lg:col-span-5 space-y-3">
          {isCanvasMode ? (
            <input
              type="text"
              value={eyebrowText}
              onChange={(e) => updateConfig({ eyebrow: e.target.value })}
              aria-label="Edit label alur pesan"
              className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-[var(--storefront-accent)] focus:outline-none"
            />
          ) : (
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--storefront-accent)]">
              {eyebrowText}
            </p>
          )}

          {isCanvasMode ? (
            <input
              type="text"
              value={titleText}
              onChange={(e) => updateConfig({ title: e.target.value })}
              aria-label="Edit judul alur pesan"
              className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 font-serif text-3xl sm:text-4xl font-medium text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] tracking-tight text-[var(--storefront-ink)]">
              {titleText}
            </h2>
          )}

          {isCanvasMode ? (
            <textarea
              rows={2}
              value={subtitleText}
              onChange={(e) => updateConfig({ subtitle: e.target.value })}
              aria-label="Edit deskripsi alur pesan"
              className="w-full resize-none rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-sm text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <p className="text-sm sm:text-base text-[var(--storefront-ink)] opacity-75">
              {subtitleText}
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <ol className="divide-y divide-black/[0.05] dark:divide-white/[0.07] border-y border-black/[0.05] dark:border-white/[0.07]">
            {items.map((item, idx) => {
              const num = String(idx + 1).padStart(2, "0");
              return (
                <li key={idx} className="py-5 flex items-start gap-5">
                  <span className="font-mono text-xs font-bold tracking-widest text-[var(--storefront-accent)] pt-1 shrink-0">
                    {num}
                  </span>
                  <div className="flex-1 min-w-0">
                    {isCanvasMode ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => updateItem(idx, "title", e.target.value)}
                            aria-label={`Judul langkah ${idx + 1}`}
                            className="flex-1 rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-2.5 py-1.5 font-serif text-base font-medium text-[var(--storefront-ink)] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={items.length <= 1}
                            onClick={() => removeItem(idx)}
                            aria-label="Hapus langkah"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 disabled:opacity-30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={item.desc}
                          onChange={(e) => updateItem(idx, "desc", e.target.value)}
                          aria-label={`Deskripsi langkah ${idx + 1}`}
                          className="w-full resize-none rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-2.5 py-1.5 text-sm text-[var(--storefront-ink)] focus:outline-none"
                        />
                      </div>
                    ) : (
                      <>
                        <h3 className="font-serif text-lg sm:text-xl font-medium text-[var(--storefront-ink)]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--storefront-ink)] opacity-75">
                          {item.desc}
                        </p>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {isCanvasMode && (
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--storefront-accent)] px-4 py-2 text-xs font-bold text-[var(--storefront-accent)] hover:bg-[var(--color-surface-tint)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Langkah</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 6. FEATURE COMPARISON / KEUNGGULAN BRAND
 * ========================================================================== */
const DEFAULT_COMPARISON_ITEMS = [
  {
    label: "Bebas Komisi Transaksi",
    detail: "100% omzet masuk ke rekeningmu karena order langsung menuju WhatsApp.",
  },
  {
    label: "Mode Kanvas Fleksibel",
    detail: "Geser urutan section, ubah palet warna, dan pilih font tanpa menyentuh kode.",
  },
  {
    label: "Ringan di Semua HP",
    detail: "Terbuka cepat dari bio Instagram, TikTok, maupun QR code meja toko.",
  },
];

export function FeatureComparisonSection({
  isCanvasMode = false,
}: {
  isCanvasMode?: boolean;
}) {
  const pathname = usePathname() || "/";
  const isTenantStore = isTenantStorefrontPath(pathname);
  const { config, updateConfig } = useSectionConfig("feature_comparison", isCanvasMode);
  const eyebrowText = config.eyebrow ?? "Keunggulan";
  const titleText = config.title ?? (isTenantStore ? "Kenapa pelanggan memilih kami" : "Kenapa Brand Memilih Catalove");
  const subtitleText =
    config.subtitle ?? (isTenantStore
      ? "Produk pilihan dan informasi yang jelas, agar kamu mudah menentukan pesanan."
      : "Fokus pada visual produk yang menjual, tanpa biaya langganan berat.");
  const items =
    config.comparison_items && config.comparison_items.length > 0
      ? config.comparison_items
      : DEFAULT_COMPARISON_ITEMS;

  const updateItem = (idx: number, field: "label" | "detail", value: string) => {
    const next = items.map((item, i) =>
      i === idx ? { ...item, [field]: value } : item
    );
    updateConfig({ comparison_items: next });
  };

  const addItem = () => {
    updateConfig({
      comparison_items: [
        ...items,
        { label: "Keunggulan Baru", detail: "Deskripsi singkat nilai tambah brandmu." },
      ],
    });
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    updateConfig({ comparison_items: items.filter((_, i) => i !== idx) });
  };

  return (
    <section aria-label={titleText}>
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
        <div className="lg:col-span-5 space-y-3">
          {isCanvasMode ? (
            <input
              type="text"
              value={eyebrowText}
              onChange={(e) => updateConfig({ eyebrow: e.target.value })}
              aria-label="Edit label keunggulan"
              className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-[var(--storefront-accent)] focus:outline-none"
            />
          ) : (
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--storefront-accent)]">
              {eyebrowText}
            </p>
          )}

          {isCanvasMode ? (
            <input
              type="text"
              value={titleText}
              onChange={(e) => updateConfig({ title: e.target.value })}
              aria-label="Edit judul keunggulan"
              className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 font-serif text-3xl sm:text-4xl font-medium text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.15] tracking-tight text-[var(--storefront-ink)]">
              {titleText}
            </h2>
          )}

          {isCanvasMode ? (
            <textarea
              rows={2}
              value={subtitleText}
              onChange={(e) => updateConfig({ subtitle: e.target.value })}
              aria-label="Edit subjudul keunggulan"
              className="w-full resize-none rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-sm text-[var(--storefront-ink)] focus:outline-none"
            />
          ) : (
            <p className="text-sm sm:text-base text-[var(--storefront-ink)] opacity-75">
              {subtitleText}
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <ul className="divide-y divide-black/[0.05] dark:divide-white/[0.07] border-y border-black/[0.05] dark:border-white/[0.07]">
            {items.map((item, idx) => (
              <li key={idx} className="py-4 flex items-start gap-4">
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-tint)] text-[var(--storefront-accent)]">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <div className="flex-1 min-w-0">
                  {isCanvasMode ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateItem(idx, "label", e.target.value)}
                          aria-label={`Judul keunggulan ${idx + 1}`}
                          className="flex-1 rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-2.5 py-1.5 font-serif text-base font-medium text-[var(--storefront-ink)] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={items.length <= 1}
                          onClick={() => removeItem(idx)}
                          aria-label="Hapus keunggulan"
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.detail}
                        onChange={(e) => updateItem(idx, "detail", e.target.value)}
                        aria-label={`Detail keunggulan ${idx + 1}`}
                        className="w-full rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-2.5 py-1.5 text-sm text-[var(--storefront-ink)] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <p className="font-serif text-lg font-medium text-[var(--storefront-ink)]">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-sm text-[var(--storefront-ink)] opacity-75">
                        {item.detail}
                      </p>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {isCanvasMode && (
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--storefront-accent)] px-4 py-2 text-xs font-bold text-[var(--storefront-accent)] hover:bg-[var(--color-surface-tint)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Keunggulan</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 7. SPONSOR SLOT / LINK PROMO NATIVE
 * ========================================================================== */
export function SponsorSlotSection({
  isCanvasMode = false,
}: {
  isCanvasMode?: boolean;
}) {
  const pathname = usePathname() || "/";
  const isTenantStore = isTenantStorefrontPath(pathname);
  const { config, updateConfig } = useSectionConfig("sponsor_slot", isCanvasMode);
  const eyebrowText = config.eyebrow ?? (isTenantStore ? "Info Pilihan" : "Partner & Promo");
  const titleText =
    config.title ?? (isTenantStore ? "Promo dan tautan pilihan" : "Pasang Link Eksternal, Promo Marketplace, atau Slot Sponsor");
  const subtitleText =
    config.subtitle ??
    (isTenantStore ? "Lihat informasi dan kanal lain dari toko kami." : "Bisa dipakai sebagai banner affiliate, tautan marketplace, atau slot sponsor.");
  const ctaText = config.cta_text ?? "Kunjungi Tautan";
  const ctaUrl = config.cta_url ?? "/catalog";
  const safeHref = /^https?:\/\//i.test(ctaUrl) || ctaUrl.startsWith("/") ? ctaUrl : "/catalog";

  return (
    <section aria-label={titleText}>
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <div className="border-y border-black/[0.05] dark:border-white/[0.07] py-8 sm:py-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between min-w-0">
          <div className="max-w-2xl min-w-0 space-y-2 flex-1">
            {isCanvasMode ? (
              <input
                type="text"
                value={eyebrowText}
                onChange={(e) => updateConfig({ eyebrow: e.target.value })}
                aria-label="Edit label sponsor atau promo"
                className="w-full max-w-xs rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--storefront-accent)] focus:outline-none"
              />
            ) : (
              <span className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--storefront-accent)]">
                {eyebrowText}
              </span>
            )}

            {isCanvasMode ? (
              <input
                type="text"
                value={titleText}
                onChange={(e) => updateConfig({ title: e.target.value })}
                aria-label="Edit judul slot sponsor"
                className="w-full rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 font-serif text-2xl sm:text-3xl font-medium text-[var(--storefront-ink)] focus:outline-none"
              />
            ) : (
              <h2 className="font-serif text-2xl sm:text-3xl font-medium leading-snug text-[var(--storefront-ink)]">
                {titleText}
              </h2>
            )}

            {isCanvasMode ? (
              <textarea
                rows={2}
                value={subtitleText}
                onChange={(e) => updateConfig({ subtitle: e.target.value })}
                aria-label="Edit keterangan slot sponsor"
                className="w-full resize-none rounded-xl border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-sm text-[var(--storefront-ink)] focus:outline-none"
              />
            ) : (
              <p className="text-sm text-[var(--storefront-ink)] opacity-75">
                {subtitleText}
              </p>
            )}
          </div>

          <div className="shrink-0 space-y-2">
            {isCanvasMode ? (
              <div className="flex flex-col gap-2 sm:w-72">
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => updateConfig({ cta_text: e.target.value })}
                  placeholder="Teks tombol"
                  aria-label="Edit teks tombol sponsor"
                  className="rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-xs font-bold text-[var(--storefront-ink)] focus:outline-none"
                />
                <input
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => updateConfig({ cta_url: e.target.value })}
                  placeholder="https://..."
                  aria-label="Edit URL tujuan sponsor"
                  className="rounded-lg border border-dashed border-[var(--storefront-accent)] bg-white/60 dark:bg-white/5 px-3 py-1.5 text-xs text-[var(--storefront-ink)] focus:outline-none"
                />
              </div>
            ) : (
              <a
                href={safeHref}
                target={safeHref.startsWith("http") ? "_blank" : undefined}
                rel={safeHref.startsWith("http") ? "noopener noreferrer" : undefined}
                className="touch-target inline-flex items-center gap-2 rounded-full bg-[var(--storefront-accent)] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <span>{ctaText === "Kunjungi Tautan" ? "Buka Link" : ctaText}</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

