"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Product, ProductVariant, OrderRequest, FulfillmentMethod } from "@/types/bakery";
import { formatPrice, getTodayJakarta } from "@/lib/utils/formatters";
import { FulfillmentDatePicker } from "./FulfillmentDatePicker";
import { Button } from "@/components/ui/Button";
import { WhatsAppConfirmationModal } from "./WhatsAppConfirmationModal";
import { Minus, Plus, MessageCircle, AlertCircle, ShoppingBag } from "lucide-react";
import { orderService } from "@/lib/services/order-service";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { useCart } from "@/context/CartContext";
import { getStoreSlugFromPath, isCataloveShowcaseStoreSlug } from "@/lib/store-routing";
import { usePublicOrderIntake } from "@/hooks/usePublicOrderIntake";
import {
  buildProductInquiryWhatsAppUrl,
} from "@/lib/utils/store-whatsapp";
import { PUBLIC_SIGNUP_ENABLED } from "@/lib/auth/signup-policy";
import { getProductOrderPath } from "@/lib/order-paths";
import { getProductQuoteVersion, getProductRequestFields, hasRequiredProductAnswers } from "@/lib/product-request-fields";
import { buildQuoteEstimateHandoffAnswers, estimateConfiguredQuote } from "@/lib/quote-estimator";
import { formatProductVariantPrice } from "@/lib/utils/product-price";

interface OrderFormProps {
  product: Product;
}

export const OrderForm: React.FC<OrderFormProps> = ({ product }) => {
  const pathname = usePathname() || "/";
  const isShowcasePreview = isCataloveShowcaseStoreSlug(getStoreSlugFromPath(pathname));
  const settings = useBusinessSettings();
  const publicOrderIntake = usePublicOrderIntake();
  const { addItem, openCart } = useCart();

  const isBakery = settings.industry_preset === "bakery";
  const productOrderPath = product.price_mode === "quote" ? "inquiry_only" : getProductOrderPath(settings, product.id);
  const isPreorderMode = productOrderPath === "preorder_calendar";
  const isCartMode = productOrderPath === "cart_checkout";
  const isInquiryMode = productOrderPath === "inquiry_only";
  const currency = settings.currency_symbol || "Rp";

  const defaultVariant =
    product.variants?.find((v) => v.is_default) || product.variants?.[0];
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    defaultVariant
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [requestedDate, setRequestedDate] = useState<string>(() => {
    if (!isPreorderMode) {
      return getTodayJakarta();
    }
    return "";
  });
  const [isDateValid, setIsDateValid] = useState<boolean>(true);

  useEffect(() => {
    setRequestedDate(isPreorderMode ? "" : getTodayJakarta());
    setIsDateValid(true);
  }, [isPreorderMode, product.id]);

  // Form Fields
  const [customerName, setCustomerName] = useState<string>("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState<string>("");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<FulfillmentMethod>("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState<string>("");
  const [cakeInscription, setCakeInscription] = useState<string>("");
  const [candleCount, setCandleCount] = useState<number>(1);
  const [customerNotes, setCustomerNotes] = useState<string>("");
  const [requestAnswers, setRequestAnswers] = useState<Record<string, string>>({});
  const requestFields = getProductRequestFields(settings, product.id);
  const hasAllRequiredAnswers = hasRequiredProductAnswers(requestFields, requestAnswers);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [createdOrder, setCreatedOrder] = useState<OrderRequest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const unitPrice = selectedVariant ? selectedVariant.price : product.base_price;
  const subtotal = unitPrice * quantity;
  const quoteEstimate = estimateConfiguredQuote(requestFields, requestAnswers, unitPrice);
  const quoteVersion = getProductQuoteVersion(settings, product.id);

  const handleAddToCart = () => {
    if (!hasAllRequiredAnswers) {
      setErrorMessage("Isi pertanyaan wajib sebelum menambahkan produk ke keranjang.");
      return;
    }
    const requestNote = requestFields
      .map((field) => ({ label: field.label.trim(), value: (requestAnswers[field.id] || "").trim() }))
      .filter((answer) => answer.label && answer.value)
      .map((answer) => `${answer.label}: ${answer.value}`)
      .join("\n");
    const notes = [customerNotes.trim(), cakeInscription.trim(), requestNote].filter(Boolean).join("\n");
    addItem(
      product,
      selectedVariant,
      quantity,
      notes || undefined
    );
    openCart();
  };

  if (isShowcasePreview) {
    return (
      <aside className="rounded-2xl border border-[var(--storefront-line)] bg-[var(--storefront-surface)] p-5 text-sm text-[var(--storefront-ink)]">
        <h2 className="font-semibold">Ini katalog contoh</h2>
        <p className="mt-2 leading-6 opacity-75">Form order dinonaktifkan di showcase ini. Nama, nomor WhatsApp, alamat, dan pesanan tidak akan diminta atau disimpan.</p>
        <Link href={PUBLIC_SIGNUP_ENABLED ? "/admin/register" : "/catalog"} className="mt-4 inline-flex font-semibold text-[var(--storefront-accent)] underline underline-offset-4">{PUBLIC_SIGNUP_ENABLED ? "Buat katalog gratis" : "Lihat demo katalog"}</Link>
      </aside>
    );
  }

  if (publicOrderIntake !== "enabled" || isInquiryMode) {
    const handoffUrl = buildProductInquiryWhatsAppUrl({
      phoneNumber: settings.seller_whatsapp,
      storeName: settings.store_name || "toko ini",
      productName: product.name,
      availabilityMode: product.availability_mode,
      orderPath: productOrderPath,
      variantName: selectedVariant?.name,
      quantity: isInquiryMode ? undefined : quantity,
      requestedDate: isPreorderMode ? requestedDate || undefined : undefined,
      fulfillmentMethod: isInquiryMode ? undefined : fulfillmentMethod,
      priceLabel: product.price_mode === "quote" ? undefined : isInquiryMode
        ? (quoteEstimate.totalEstimate === null
          ? undefined
          : `${formatPrice(quoteEstimate.totalEstimate, currency)} (perkiraan)${quoteEstimate.depositEstimate === null ? "" : `; DP perkiraan ${formatPrice(quoteEstimate.depositEstimate, currency)}`}`)
        : formatPrice(subtotal, currency),
      notes: customerNotes.trim() || cakeInscription.trim() || undefined,
      customAnswers: [
        ...requestFields.map((field) => ({
          label: field.type === "quantity" ? `${field.label} (${field.quantity_unit || "pcs"})` : field.label,
          value: requestAnswers[field.id] || "",
        })),
        ...(isInquiryMode && product.price_mode !== "quote"
          ? buildQuoteEstimateHandoffAnswers(quoteEstimate, currency)
          : []),
        ...(isInquiryMode && product.price_mode !== "quote" && quoteEstimate.configured && quoteVersion
          ? [{ label: "Versi aturan estimasi", value: `v${quoteVersion}` }]
          : []),
      ],
    });

    const primaryCtaLabel = isInquiryMode
      ? "Tanya / minta penawaran via WhatsApp"
      : isPreorderMode
        ? "Tanya jadwal preorder via WhatsApp"
        : "Kirim detail via WhatsApp";

    return (
      <section className="space-y-5 rounded-2xl border border-[var(--storefront-line)] bg-[var(--storefront-surface)] p-5 text-sm text-[var(--storefront-ink)]" aria-label="Pilih detail produk">
        <div className="space-y-1">
          <h2 className="font-semibold">
            {isInquiryMode ? "Siapkan permintaan penawaran" : publicOrderIntake === "checking" ? "Memeriksa status pesanan" : "Lanjutkan lewat WhatsApp"}
          </h2>
          <p className="text-xs leading-5 opacity-75">
            {isInquiryMode
              ? "Pilih kebutuhan kerja di bawah. Jawaban dan estimasi hanya masuk ke draft WhatsApp yang kamu periksa sebelum dikirim."
              : "Pesanan online belum dibuka — data pemesan tidak dikirim atau disimpan. Pilih detail produk di bawah untuk menyiapkan draft pesan ke penjual."}
          </p>
        </div>

        {requestFields.map((field) => (
          <div key={field.id} className="space-y-1.5">
            <label htmlFor={`buyer-request-${field.id}`} className="block text-xs font-semibold opacity-85">
              {field.label}{field.required ? " *" : ""}
            </label>
            {field.type === "choice" ? (
              <select
                id={`buyer-request-${field.id}`}
                value={requestAnswers[field.id] || ""}
                onChange={(event) => setRequestAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                className="min-h-11 w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-3 text-sm"
              >
                <option value="">Pilih {field.label.toLowerCase()}</option>
              {(field.options || []).map((option) => {
                const surcharge = field.option_surcharges?.[option] || 0;
                return <option key={option} value={option}>{option}{product.price_mode !== "quote" && surcharge > 0 ? ` (+${formatPrice(surcharge, currency)}/item)` : ""}</option>;
              })}
              </select>
            ) : field.type === "date" ? (
              <input
                id={`buyer-request-${field.id}`}
                type="date"
                value={requestAnswers[field.id] || ""}
                onChange={(event) => setRequestAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                className="min-h-11 w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-3 text-sm"
              />
            ) : field.type === "quantity" ? (
              <input
                id={`buyer-request-${field.id}`}
                type="number"
                inputMode="numeric"
                min={field.quantity_min ?? 1}
                max={field.quantity_max ?? 1000}
                step={1}
                value={requestAnswers[field.id] || ""}
                onChange={(event) => setRequestAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                aria-describedby={`buyer-request-hint-${field.id}`}
                className="min-h-11 w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-3 text-sm tabular-nums"
              />
            ) : field.type === "note" ? (
              <textarea
                id={`buyer-request-${field.id}`}
                rows={3}
                value={requestAnswers[field.id] || ""}
                onChange={(event) => setRequestAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                className="w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] p-3 text-sm"
              />
            ) : (
              <input
                id={`buyer-request-${field.id}`}
                value={requestAnswers[field.id] || ""}
                onChange={(event) => setRequestAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                className="min-h-11 w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-3 text-sm"
              />
            )}
            {field.type === "quantity" && (
              <p id={`buyer-request-hint-${field.id}`} className="text-xs opacity-65">
                {field.quantity_min ?? 1}–{field.quantity_max ?? 1000} {field.quantity_unit || "pcs"}
              </p>
            )}
          </div>
        ))}

        {isInquiryMode && product.price_mode !== "quote" && quoteEstimate.configured && (
          <div className="space-y-2 border-y border-[var(--storefront-line)] py-3" aria-live="polite">
            <h3 className="text-sm font-semibold">Rangkuman estimasi</h3>
            {quoteEstimate.totalEstimate === null ? (
              <p className="text-sm opacity-75">Lengkapi detail wajib untuk melihat estimasi. Harga akhir tetap dikonfirmasi penjual.</p>
            ) : (
              <>
                <div className="flex justify-between gap-3 text-sm">
                    <span>{quoteEstimate.quantity} × {formatProductVariantPrice(product.price_mode, quoteEstimate.unitEstimate!, currency)}</span>
                  <strong className="tabular-nums">{formatPrice(quoteEstimate.totalEstimate, currency)}</strong>
                </div>
                {quoteEstimate.optionAddOns.length > 0 && (
                  <ul className="space-y-1 text-xs opacity-70">
                    {quoteEstimate.optionAddOns.map((addOn) => (
                      <li key={addOn.label} className="flex justify-between gap-3">
                        <span>{addOn.label}</span>
                        <span>+{formatPrice(addOn.amountPerUnit, currency)} / item</span>
                      </li>
                    ))}
                  </ul>
                )}
                {quoteEstimate.selectedTierMinimum !== null && (
                  <p className="text-xs opacity-70">Harga jumlah besar: tier mulai {quoteEstimate.selectedTierMinimum} item.</p>
                )}
                {quoteEstimate.depositEstimate !== null && (
                  <div className="flex justify-between gap-3 text-sm">
                    <span>DP perkiraan</span>
                    <strong className="tabular-nums">{formatPrice(quoteEstimate.depositEstimate, currency)}</strong>
                  </div>
                )}
                {quoteVersion && <p className="text-xs opacity-65">Versi aturan harga v{quoteVersion}</p>}
              </>
            )}
            <p className="text-xs leading-5 opacity-70">Ini perkiraan dari pilihan yang kamu isi, bukan harga final atau konfirmasi produksi.</p>
          </div>
        )}

        {product.variants && product.variants.length > 0 && (
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider opacity-80">
              Pilih Opsi Varian
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {product.variants.map((variant) => {
                const isSelected = selectedVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`touch-target p-3 rounded-xl text-left border transition-all ${
                      isSelected
                        ? "border-[var(--storefront-accent)] bg-[var(--storefront-accent)]/10 font-semibold"
                        : "border-[var(--storefront-line)] bg-[var(--storefront-background)] hover:opacity-90"
                    }`}
                  >
                    <span className="block text-xs font-bold">{variant.name}</span>
                    <span className="block text-xs text-[var(--storefront-accent)] mt-0.5 font-semibold">
                      {formatProductVariantPrice(product.price_mode, variant.price, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!isInquiryMode && (
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider opacity-80">Jumlah</span>
              <span className="text-xs opacity-70 tabular-nums">
                Estimasi {formatPrice(subtotal, currency)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Kurangi jumlah"
                className="touch-target h-9 w-9 rounded-lg border border-[var(--storefront-line)] flex items-center justify-center disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-semibold text-sm min-w-[1.5rem] text-center tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tambah jumlah"
                className="touch-target h-9 w-9 rounded-lg border border-[var(--storefront-line)] flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {isPreorderMode && (
          <div className="space-y-1.5">
            <label htmlFor="buyer-preorder-date" className="block text-xs font-bold uppercase tracking-wider opacity-80">
              Tanggal yang Diinginkan
            </label>
            <input
              id="buyer-preorder-date"
              type="date"
              min={getTodayJakarta()}
              value={requestedDate}
              onChange={(e) => setRequestedDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] px-3 py-2 text-xs"
            />
          </div>
        )}

        {!isInquiryMode && (
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider opacity-80">
              Cara Pengambilan / Kirim
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "pickup", label: "Ambil di Toko" },
                  { id: "delivery", label: "Kurir Instan" },
                  { id: "shipping", label: "Ekspedisi" },
                ] as { id: FulfillmentMethod; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFulfillmentMethod(m.id)}
                  className={`touch-target p-2 rounded-xl text-xs font-semibold border transition-all ${
                    fulfillmentMethod === m.id
                      ? "border-[var(--storefront-accent)] bg-[var(--storefront-accent)]/10"
                      : "border-[var(--storefront-line)] bg-[var(--storefront-background)]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="buyer-draft-note" className="block text-xs font-medium opacity-80">
            Catatan untuk Penjual (opsional)
          </label>
          <textarea
            id="buyer-draft-note"
            rows={2}
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            placeholder={
              isInquiryMode
                ? "Tuliskan kebutuhan custom, warna, atau jadwal yang diinginkan..."
                : "Contoh: tulisan kartu, request warna, atau pertanyaan..."
            }
            className="w-full rounded-xl border border-[var(--storefront-line)] bg-[var(--storefront-background)] p-3 text-xs focus:outline-none focus:border-[var(--storefront-accent)]"
          />
        </div>

        {handoffUrl && hasAllRequiredAnswers ? (
          <a
            href={handoffUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>{primaryCtaLabel}</span>
          </a>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              disabled
              className="touch-target flex w-full items-center justify-center gap-2 rounded-full bg-stone-300 dark:bg-white/15 px-5 py-3.5 text-sm font-semibold text-stone-600 dark:text-stone-400 cursor-not-allowed"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{primaryCtaLabel}</span>
            </button>
            <p className="text-xs text-amber-800 dark:text-amber-200">
              {!hasAllRequiredAnswers
                ? "Isi pertanyaan wajib untuk menyiapkan pesan. Jawaban belum dikirim atau disimpan."
                : "Nomor WhatsApp toko belum diatur atau tidak valid. Pengelola dapat mengaturnya di Pengaturan Toko."}
            </p>
          </div>
        )}

        <p className="text-[11px] leading-relaxed opacity-75">
          Membuka draft pesan di WhatsApp. Catalove tidak menyimpan data atau mengonfirmasi ketersediaan; penjual akan membalas langsung.
        </p>

        {isCartMode && (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!hasAllRequiredAnswers}
            className="touch-target inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--storefront-accent)] underline underline-offset-4"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{hasAllRequiredAnswers ? "Atau simpan ke keranjang dulu" : "Isi pertanyaan wajib untuk lanjut"}</span>
          </button>
        )}
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!customerName.trim()) {
      setErrorMessage("Silakan masukkan nama pemesan.");
      return;
    }
    if (!customerWhatsapp.trim()) {
      setErrorMessage("Silakan masukkan nomor WhatsApp aktif.");
      return;
    }
    if (isPreorderMode && (!requestedDate || !isDateValid)) {
      setErrorMessage("Silakan pilih tanggal acara/pengiriman yang tersedia.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await orderService.createOrder({
        productId: product.id,
        variantId: selectedVariant?.id,
        quantity,
        customerName: customerName.trim(),
        customerWhatsapp: customerWhatsapp.trim(),
        requestedDate: requestedDate || getTodayJakarta(),
        fulfillmentMethod,
        deliveryAddress:
          fulfillmentMethod !== "pickup" ? deliveryAddress.trim() : undefined,
        cakeInscription: cakeInscription.trim() || undefined,
        candleCount: isBakery ? candleCount : 0,
        customerNotes: customerNotes.trim() || undefined,
      });

      setIsSubmitting(false);

      if (res.error || !res.order) {
        setErrorMessage(
          res.error || "Gagal mencatat pesanan. Silakan periksa formulir."
        );
        return;
      }

      setCreatedOrder(res.order);
      setIsModalOpen(true);
    } catch {
      setIsSubmitting(false);
      setErrorMessage("Terjadi kesalahan koneksi. Silakan coba lagi.");
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6 pt-2">
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Variant Selector */}
        {product.variants && product.variants.length > 0 && (
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-300">
              Pilih Opsi Varian
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((variant) => {
                const isSelected = selectedVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`touch-target p-3.5 rounded-2xl text-left border transition-all ${
                      isSelected
                        ? "border-[var(--storefront-accent)] bg-[var(--storefront-accent)]/10 text-cocoa-950 dark:text-white shadow-sm font-semibold"
                        : "border-caramel-200 dark:border-white/15 bg-white dark:bg-white/5 text-cocoa-700 dark:text-stone-300 hover:bg-vanilla-50 dark:hover:bg-white/10"
                    }`}
                  >
                    <span className="block text-xs font-bold">{variant.name}</span>
                    <span className="block text-xs text-[var(--storefront-accent)] mt-0.5 font-semibold">
                      {formatProductVariantPrice(product.price_mode, variant.price, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quantity Stepper */}
        {!isInquiryMode && (
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-300">
              Jumlah Pesanan
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="touch-target h-10 w-10 rounded-xl border border-stone-300 dark:border-white/15 flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/10 disabled:opacity-40"
                aria-label="Kurangi jumlah"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-semibold text-base min-w-[2rem] text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="touch-target h-10 w-10 rounded-xl border border-stone-300 dark:border-white/15 flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/10"
                aria-label="Tambah jumlah"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Quick Cart Action when Cart Workflow is active */}
        {isCartMode && (
          <div className="p-4 rounded-2xl bg-[var(--storefront-accent)]/10 border border-[var(--storefront-accent)]/30 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone-700 dark:text-stone-200">
                Subtotal item ini:
              </span>
              <span className="font-serif text-lg font-bold text-[var(--storefront-accent)]">
                {formatPrice(subtotal, currency)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className="touch-target w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[var(--storefront-accent)] text-white font-bold text-sm shadow-md hover:opacity-90 active:scale-[0.99] transition-all"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Tambahkan ke Keranjang Belanja</span>
            </button>
            <p className="text-[11px] text-center text-stone-500 dark:text-stone-400">
              Atau pesan instan 1 produk saja melalui formulir WhatsApp di bawah.
            </p>
          </div>
        )}

        {/* Fulfillment Date Picker (only when Preorder Calendar Mode) */}
        {isPreorderMode && (
          <FulfillmentDatePicker
            productId={product.id}
            leadTimeDays={product.minimum_lead_time_days}
            selectedDate={requestedDate}
            onChangeDate={setRequestedDate}
            onValidationChange={setIsDateValid}
          />
        )}

        {/* Fulfillment Method */}
        {!isInquiryMode && (
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-cocoa-800 dark:text-stone-300">
              Metode Pengambilan / Pengiriman
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "pickup", label: "Ambil di Toko" },
                { id: "delivery", label: "Kurir Instan" },
                { id: "shipping", label: "Ekspedisi" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFulfillmentMethod(m.id as FulfillmentMethod)}
                  className={`touch-target p-2.5 rounded-2xl text-xs font-bold border transition-all text-center ${
                    fulfillmentMethod === m.id
                      ? "border-[var(--storefront-accent)] bg-[var(--storefront-accent)]/10 text-cocoa-900 dark:text-white shadow-sm"
                      : "border-caramel-200 dark:border-white/15 bg-white dark:bg-white/5 text-cocoa-700 dark:text-stone-300 hover:bg-vanilla-50 dark:hover:bg-white/10"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Delivery Address Field */}
        {!isInquiryMode && fulfillmentMethod !== "pickup" && (
          <div className="space-y-1.5 animate-slide-up">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Alamat Lengkap Pengiriman <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Contoh: Jl. Sudirman No. 45, Jakarta Selatan (Patokan seberang gedung)"
              className="w-full p-3 rounded-2xl bg-vanilla-50 dark:bg-white/5 border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-white focus:outline-none focus:border-[var(--storefront-accent)]"
            />
          </div>
        )}

        {/* Customization Details */}
        <div className="space-y-3 pt-2 border-t border-caramel-100 dark:border-white/10">
          <span className="block text-xs font-bold uppercase tracking-wider text-caramel-700 dark:text-amber-300">
            {isBakery
              ? "Personalisasi Kue"
              : isInquiryMode
              ? "Kebutuhan & Brief Anda"
              : "Catatan Pesanan"}
          </span>

          {isBakery ? (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-cocoa-800 dark:text-stone-200">
                  Tulisan di atas kue (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={cakeInscription}
                  onChange={(e) => setCakeInscription(e.target.value)}
                  placeholder="Contoh: Happy 25th Birthday Sarah"
                  className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-white/5 border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-white focus:outline-none focus:border-[var(--storefront-accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-cocoa-800 dark:text-stone-200">
                    Jumlah Lilin Batang
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={candleCount}
                    onChange={(e) => setCandleCount(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-white/5 border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-white focus:outline-none focus:border-[var(--storefront-accent)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-cocoa-800 dark:text-stone-200">
                    Catatan Tambahan
                  </label>
                  <input
                    type="text"
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Contoh: Pisahkan saus"
                    className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-white/5 border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-white focus:outline-none focus:border-[var(--storefront-accent)]"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-cocoa-800 dark:text-stone-200">
                {isInquiryMode
                  ? "Jelaskan detail proyek / jadwal yang diinginkan"
                  : "Catatan Khusus (Warna, Ukuran, Kartu Ucapan, Request)"}
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Tuliskan detail kebutuhan atau request khusus Anda di sini..."
                className="w-full p-3 rounded-2xl bg-vanilla-50 dark:bg-white/5 border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-white focus:outline-none focus:border-[var(--storefront-accent)]"
              />
            </div>
          )}
        </div>

        {/* Customer Contact Information */}
        <div className="space-y-3 pt-2 border-t border-caramel-100 dark:border-white/10">
          <span className="block text-xs font-bold uppercase tracking-wider text-caramel-700 dark:text-amber-300">
            Data Pemesan
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-cocoa-800 dark:text-stone-200">
                Nama Lengkap <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama Anda"
                required
                className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-white/5 border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-white focus:outline-none focus:border-[var(--storefront-accent)]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-cocoa-800 dark:text-stone-200">
                Nomor WhatsApp <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                value={customerWhatsapp}
                onChange={(e) => setCustomerWhatsapp(e.target.value)}
                placeholder="081234567890"
                required
                className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-white/5 border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-white focus:outline-none focus:border-[var(--storefront-accent)]"
              />
            </div>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-stone-500 dark:text-stone-400">
          Checkout mencatat nama, nomor WhatsApp, dan detail pesanan di dashboard toko. WhatsApp membuka draft pesan; kamu yang menekan Kirim. Baca <Link href="/privacy" className="underline underline-offset-2">Kebijakan Privasi</Link>.
        </p>

        {/* Price Summary & Submit CTA */}
        <div className="pt-4 border-t border-caramel-200 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-cocoa-500 dark:text-stone-400 block">
                Estimasi Total
              </span>
              <span className="font-serif text-2xl font-bold text-cocoa-950 dark:text-white">
                {formatPrice(subtotal, currency)}
              </span>
            </div>
            <span className="text-[11px] text-cocoa-500 dark:text-stone-400">
              {isInquiryMode ? "Estimasi awal paket" : "Belum termasuk ongkir"}
            </span>
          </div>

          <Button
            type="submit"
            size="lg"
            variant="whatsapp"
            isLoading={isSubmitting}
            className="w-full gap-2 text-sm shadow-warm"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span>
              {isInquiryMode
                ? "Kirim detail & minta penawaran via WhatsApp"
                : "Pesan Instan & Chat WhatsApp"}
            </span>
          </Button>

          {!isCartMode && (
            <button
              type="button"
              onClick={handleAddToCart}
              className="touch-target w-full flex items-center justify-center gap-2 py-3 rounded-full border border-stone-300 dark:border-white/15 text-xs font-bold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/10 transition-all"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Atau Simpan ke Keranjang Dulu</span>
            </button>
          )}

          <p className="text-[11px] text-center text-cocoa-500 dark:text-stone-400 leading-normal">
            Permintaan diteruskan sebagai draft WhatsApp ke penjual. Ketersediaan dan detail akhir dikonfirmasi penjual di luar Catalove.
          </p>
        </div>
      </form>

      <WhatsAppConfirmationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        order={createdOrder}
      />
    </>
  );
};

export default OrderForm;
