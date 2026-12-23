"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { cakeService } from "@/lib/services/cake-service";
import type { Category, ProductSpec } from "@/types/bakery";
import { formatIDR } from "@/lib/utils/formatters";
import { uploadProductImage } from "@/lib/admin/upload-product-image";
import { productDraftKey, readProductDraft, removeProductDraft, saveProductDraft } from "@/lib/admin/local-product-draft";
import { withStoreSlug } from "@/lib/store-routing";
import { discardUnattachedStoreImage } from "@/lib/services/store-media-client";
import { ExternalCheckoutUrlField } from "@/components/admin/ExternalCheckoutUrlField";
import { ProductRequestFieldsEditor } from "@/components/admin/ProductRequestFieldsEditor";
import { ProductPriceModeSelector } from "@/components/admin/ProductPriceModeSelector";
import { ProductAvailabilityControl } from "@/components/admin/ProductAvailabilityControl";
import {
  applyProductAvailabilityMode,
  getProductAvailabilityMode,
  type ProductAvailabilityMode,
} from "@/lib/admin/product-availability";
import {
  buildProductEditPayload,
  getProductFormFieldErrors,
  type ProductFormFieldErrors,
  parseProductLabels,
  PRODUCT_ORDER_PATH_OPTIONS,
} from "@/lib/admin/product-edit";
import { fetchBusinessSettings, flushBusinessSettings, readBusinessSettings, saveBusinessSettings } from "@/lib/business-settings";
import { assignProductOrderPath, getEnabledOrderPaths, getProductOrderPath, toggleEnabledOrderPath } from "@/lib/order-paths";
import type { ProductPriceMode, ProductRequestField, WorkflowMode } from "@/types/catalove";
import { assignProductRequestFields, getProductRequestFields } from "@/lib/product-request-fields";

interface EditImageItem {
  id: string;
  storage_path: string;
  alt_text: string;
  is_primary: boolean;
  display_order: number;
  file?: File;
  previewUrl?: string;
  status?: "saved" | "pending" | "uploading" | "error";
}

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const productId = resolvedParams.id;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ProductFormFieldErrors>({});

  // Categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [creatingCat, setCreatingCat] = useState(false);

  // Product Fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [baseVersion, setBaseVersion] = useState<string>();
  const [currentVersion, setCurrentVersion] = useState<string>();
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [tagline, setTagline] = useState("");
  const [badge, setBadge] = useState("");
  const [basePrice, setBasePrice] = useState<number>(0);
  const [priceMode, setPriceMode] = useState<ProductPriceMode>("fixed");
  const [compareAtPrice, setCompareAtPrice] = useState<number | "">("");
  const [specs, setSpecs] = useState<ProductSpec[]>([]);
  const [enabledOrderPaths, setEnabledOrderPaths] = useState<WorkflowMode[]>(["whatsapp_direct"]);
  const [orderPath, setOrderPath] = useState<WorkflowMode>("whatsapp_direct");
  const [externalCheckoutUrl, setExternalCheckoutUrl] = useState("");
  const [leadTime, setLeadTime] = useState<number>(2);
  const [availabilityMode, setAvailabilityMode] = useState<ProductAvailabilityMode>("made_to_order");
  const [flavorNotesStr, setFlavorNotesStr] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [images, setImages] = useState<EditImageItem[]>([]);
  const [variants, setVariants] = useState<{ id?: string; name: string; price: number; is_default: boolean }[]>([]);
  const [requestFields, setRequestFields] = useState<ProductRequestField[]>([]);

  const changePriceMode = (mode: ProductPriceMode) => {
    setPriceMode(mode);
    if (mode === "quote") {
      setBasePrice(0);
      setCompareAtPrice("");
      setExternalCheckoutUrl("");
      setOrderPath("inquiry_only");
      setAvailabilityMode((current) => current === "preorder"
        ? (leadTime > 0 ? "made_to_order" : "ready")
        : current);
    }
    setFieldErrors((previous) => ({ ...previous, price: undefined }));
  };

  const changeAvailabilityMode = (mode: ProductAvailabilityMode) => {
    const next = applyProductAvailabilityMode({ leadTimeDays: leadTime, orderPath }, mode);
    setAvailabilityMode(next.mode);
    setLeadTime(next.leadTimeDays);
    setOrderPath(next.orderPath);
  };

  const getDraftSnapshot = () => ({
    baseVersion, name, categoryId, description, tagline, badge, basePrice, priceMode, compareAtPrice, specs, orderPath, externalCheckoutUrl, leadTime, availabilityMode, flavorNotesStr, isActive, isFeatured, variants, requestFields,
    images: images.map((img) => img.file ? { ...img, previewUrl: undefined, storage_path: "" } : img),
  });

  const handleSaveDraft = async () => {
    try {
      await saveProductDraft(productDraftKey(productId), getDraftSnapshot());
      setFeedback({ text: "Draft tersimpan di browser ini.", type: "success" });
    } catch {
      setFeedback({ text: "Draft belum tersimpan. Periksa ruang penyimpanan browser.", type: "error" });
    }
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [prod, cats, businessSettings] = await Promise.all([
          cakeService.getProductById(productId),
          cakeService.getCategories(),
          fetchBusinessSettings(),
        ]);

        setCategories(cats);

        if (!prod) {
          setFeedback({ text: "Produk tidak ditemukan.", type: "error" });
          setLoading(false);
          return;
        }

        setName(prod.name);
        setSlug(prod.slug);
        setBaseVersion(prod.updated_at);
        setCurrentVersion(prod.updated_at);
        setCategoryId(prod.category_id || (cats[0]?.id ?? ""));
        setDescription(prod.description);
        setTagline(prod.tagline || "");
        setBadge(prod.badge || "");
        setBasePrice(prod.base_price);
        setPriceMode(prod.price_mode || "fixed");
        setCompareAtPrice(prod.compare_at_price ?? "");
        setSpecs((prod.specs || []).map((spec) => ({ ...spec })));
        setEnabledOrderPaths(getEnabledOrderPaths(businessSettings));
        setOrderPath(getProductOrderPath(businessSettings, prod.id));
        setRequestFields(getProductRequestFields(businessSettings, prod.id));
        setExternalCheckoutUrl(prod.external_checkout_url || "");
        setLeadTime(prod.minimum_lead_time_days);
        setAvailabilityMode(getProductAvailabilityMode(prod.availability_mode, prod.minimum_lead_time_days, getProductOrderPath(businessSettings, prod.id)));
        setFlavorNotesStr((prod.flavor_notes || []).join(", "));
        setIsActive(prod.is_active);
        setIsFeatured(prod.is_featured);

        setImages(
          (prod.images || []).map((img, idx) => ({
            id: img.id || `img-${idx}`,
            storage_path: img.storage_path,
            alt_text: img.alt_text || prod.name,
            is_primary: img.is_primary,
            display_order: img.display_order ?? idx + 1,
            status: "saved",
          }))
        );

        setVariants(
          (prod.variants || []).map((v, idx) => ({
            id: v.id,
            name: v.name,
            price: v.price,
            is_default: v.is_default ?? idx === 0,
          }))
        );
        const draft = await readProductDraft<ReturnType<typeof getDraftSnapshot>>(productDraftKey(productId)).catch(() => undefined);
        if (draft) {
          setBaseVersion(draft.baseVersion ?? prod.updated_at);
          setName(draft.name);
          setCategoryId(draft.categoryId);
          setDescription(draft.description);
          setTagline(draft.tagline);
          setBadge(draft.badge);
          setBasePrice(draft.basePrice);
          setPriceMode(draft.priceMode || "fixed");
          setCompareAtPrice(draft.compareAtPrice);
          setSpecs(draft.specs);
          setOrderPath(draft.orderPath);
          setExternalCheckoutUrl(draft.externalCheckoutUrl);
          setLeadTime(draft.leadTime);
          setAvailabilityMode(getProductAvailabilityMode(draft.availabilityMode, draft.leadTime, draft.orderPath));
          setFlavorNotesStr(draft.flavorNotesStr);
          setIsActive(draft.isActive);
          setIsFeatured(draft.isFeatured);
          setVariants(draft.variants);
          setRequestFields(draft.requestFields || []);
          setImages(draft.images.map((img) => {
            if (!img.file) return img;
            const previewUrl = URL.createObjectURL(img.file);
            return { ...img, previewUrl, storage_path: previewUrl, status: "pending" };
          }));
          setFeedback({ text: "Draft dari browser ini dipulihkan.", type: "success" });
        } else if (new URLSearchParams(window.location.search).has("orderPathSync")) {
          setFeedback({ text: "Produk sudah terbit. Simpan ulang untuk menyelesaikan pengaturan alur pembelian.", type: "error" });
        }
      } catch {
        setFeedback({ text: "Gagal memuat data produk.", type: "error" });
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [productId]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCreatingCat(true);
    try {
      const res = await fetch(withStoreSlug("/api/categories"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      const data = await res.json();
      if (data.success && data.category) {
        setCategories((prev) => [...prev, data.category]);
        setCategoryId(data.category.id);
        setNewCatName("");
        setShowAddCategory(false);
        setFeedback({ text: `Kategori "${data.category.name}" berhasil dibuat.`, type: "success" });
      }
    } catch {
      setFeedback({ text: "Gagal membuat kategori baru.", type: "error" });
    } finally {
      setCreatingCat(false);
    }
  };

  const handleFileUpload = (files: FileList | null) => {
    if (!files?.length) return;
    const incoming = Array.from(files).map((file): EditImageItem => {
      const previewUrl = URL.createObjectURL(file);
      return {
        id: crypto.randomUUID(), storage_path: previewUrl, previewUrl, file,
        alt_text: name, is_primary: false, display_order: 0, status: "pending",
      };
    });
    setImages((previous) => [
      ...previous,
      ...incoming.map((image, index) => ({
        ...image,
        is_primary: previous.length === 0 && index === 0,
        display_order: previous.length + index + 1,
      })),
    ]);
    setFieldErrors((previous) => ({ ...previous, images: undefined }));
  };

  const setPrimaryImage = (id: string) => {
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        is_primary: img.id === id,
      }))
    );
  };

  const removeImage = (id: string) => {
    const removed = images.find((image) => image.id === id);
    if (removed?.file && removed.status === "saved") {
      void discardUnattachedStoreImage(removed.storage_path).catch((error: unknown) => {
        setFeedback({ text: error instanceof Error ? error.message : "Foto belum berhasil dihapus dari penyimpanan.", type: "error" });
      });
    }
    setImages((prev) => {
      const remaining = prev.filter((img) => img.id !== id);
      if (remaining.length > 0 && !remaining.some((img) => img.is_primary)) {
        remaining[0].is_primary = true;
      }
      return remaining;
    });
    setFieldErrors((previous) => ({ ...previous, images: undefined }));
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const to = index + direction;
    if (to < 0 || to >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[to];
      copy[to] = temp;
      return copy;
    });
  };

  const addVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        name: `Ukuran ${prev.length + 1}`,
        price: basePrice || 0,
        is_default: prev.length === 0,
      },
    ]);
  };

  const updateVariant = (
    index: number,
    field: "name" | "price" | "is_default",
    value: string | number | boolean
  ) => {
    setVariants((prev) =>
      prev.map((v, idx) => {
        if (field === "is_default") {
          return { ...v, is_default: idx === index };
        }
        if (idx === index) {
          return { ...v, [field]: field === "price" ? Math.max(0, Number(value)) : String(value) };
        }
        return v;
      })
    );
  };

  const handleEnablePathForStore = async (pathToEnable: WorkflowMode) => {
    const latest = readBusinessSettings();
    const updated = getEnabledOrderPaths(latest).includes(pathToEnable)
      ? latest
      : toggleEnabledOrderPath(latest, pathToEnable);
    saveBusinessSettings(updated);
    await flushBusinessSettings();
    setEnabledOrderPaths(getEnabledOrderPaths(updated));
    setFeedback({ text: "Alur pembelian diaktifkan untuk toko.", type: "success" });
  };

  const removeVariant = (index: number) => {
    setVariants((prev) => {
      const remaining = prev.filter((_, idx) => idx !== index);
      if (remaining.length > 0 && !remaining.some((v) => v.is_default)) {
        remaining[0].is_default = true;
      }
      return remaining;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (baseVersion && currentVersion && baseVersion !== currentVersion) {
      setFeedback({ text: "Draft ini memakai versi lama. Tinjau versi terbit lalu pilih apakah draft boleh menggantikannya.", type: "error" });
      return;
    }
    const errors = getProductFormFieldErrors({
      name,
      basePrice,
      imageCount: images.length,
      priceMode,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback({ text: "Periksa kolom yang ditandai sebelum menyimpan.", type: "error" });
      return;
    }
    setFieldErrors({});

    setSaving(true);
    setFeedback(null);

    const uploaded: string[] = [];
    let productUpdated = false;
    try {
      const readyImages: string[] = [];
      for (const image of images) {
        if (image.file) {
          const result = await uploadProductImage(image.file);
          uploaded.push(result.url);
          readyImages.push(result.url);
        } else {
          readyImages.push(image.storage_path);
        }
      }
      const flavorNotes = parseProductLabels(flavorNotesStr);

      const payload = {
        ...buildProductEditPayload({
          name,
          tagline,
          badge,
          description,
          basePrice,
          compareAtPrice,
          specs,
        }),
        category_id: categoryId || null,
        description: description.trim(),
        flavor_notes: flavorNotes,
        base_price: Number(basePrice),
        price_mode: priceMode,
        external_checkout_url: priceMode === "quote" ? null : externalCheckoutUrl.trim() || null,
        minimum_lead_time_days: Number(leadTime),
        availability_mode: availabilityMode,
        is_active: isActive,
        is_featured: isFeatured,
        variants: variants.map((v, idx) => ({
          id: v.id,
          name: v.name.trim(),
          price: Number(v.price),
          is_default: v.is_default,
          display_order: idx + 1,
        })),
        images: images.map((img, idx) => ({
          storage_path: readyImages[idx],
          alt_text: img.alt_text || name,
          is_primary: img.is_primary,
          display_order: idx + 1,
        })),
      };

      const updated = await cakeService.updateProduct(productId, payload, undefined, baseVersion);
      if (updated) {
        productUpdated = true;
        setBaseVersion(updated.updated_at);
        setCurrentVersion(updated.updated_at);
        setImages(images.map((img, idx) => ({ ...img, file: undefined, previewUrl: undefined, storage_path: readyImages[idx], status: "saved" })));
        await removeProductDraft(productDraftKey(productId)).catch(() => undefined);
        const latestSettings = readBusinessSettings();
        saveBusinessSettings(assignProductRequestFields(
          assignProductOrderPath(latestSettings, productId, priceMode === "quote" ? "inquiry_only" : orderPath),
          productId,
          requestFields
        ));
        if (!(await flushBusinessSettings())) {
          setFeedback({ text: "Produk diperbarui. Alur pembelian belum tersimpan. Coba simpan lagi.", type: "error" });
          return;
        }
        setFeedback({ text: `Perubahan "${name}" dan alur pembeliannya berhasil disimpan.`, type: "success" });
        setTimeout(() => {
          router.push("/admin/products");
        }, 1000);
      } else {
        throw new Error("Gagal memperbarui produk.");
      }
    } catch (err: unknown) {
      if (!productUpdated) await Promise.allSettled(uploaded.map(discardUnattachedStoreImage));
      const msg = err instanceof Error ? err.message : "Gagal menyimpan perubahan.";
      await saveProductDraft(productDraftKey(productId), getDraftSnapshot()).catch(() => undefined);
      setFeedback({ text: msg, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = confirm(
      `Yakin ingin menghapus produk "${name}"?\n\nTindakan ini akan menghapus produk dari etalase.`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      const result = await cakeService.deleteProduct(productId);
      if (result.success) {
        alert(result.message || `Produk "${name}" berhasil dihapus.`);
        router.push("/admin/products");
      } else {
        alert(result.message || "Gagal menghapus produk.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menghapus produk.";
      alert(msg);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#B8794A]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#DBD0C5] pb-6 dark:border-white/10">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="touch-target inline-flex items-center justify-center p-2 text-[#4D3040] hover:text-[#B8794A] dark:text-stone-300"
            aria-label="Kembali ke daftar kue"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[#8D624C] dark:text-[#C88A42]">
              Edit Produk
            </p>
            <h1 className="mt-1 font-serif text-3xl font-medium text-[#4D3040] dark:text-white">
              {name || "Edit Produk"}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/product/${slug}`}
            target="_blank"
            className="touch-target inline-flex items-center gap-1.5 border border-[#BFAE9F] px-3.5 py-2 text-xs font-semibold text-[#4D3040] hover:bg-[#F5EBDD] dark:border-white/20 dark:text-stone-200 dark:hover:bg-white/10"
          >
            <Eye size={14} /> Lihat di Toko
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="touch-target inline-flex items-center gap-1.5 border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400"
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            <span>Hapus Produk</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`border-l-2 p-4 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-rose-600 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-10">
        {/* Section 1: Informasi Utama */}
        <section className="space-y-6">
          <h2 className="font-serif text-2xl font-medium text-[#4D3040] dark:text-white border-b border-[#DBD0C5] pb-2 dark:border-white/10">
            1. Informasi Produk
          </h2>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686] mb-1">
                Nama Produk *
              </label>
              <input
                id="edit-product-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFieldErrors((previous) => ({ ...previous, name: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "edit-product-name-error" : undefined}
                className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-base font-semibold text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
                placeholder="Contoh: Basque Burnt Cheesecake Caramel"
              />
              {fieldErrors.name && <p id="edit-product-name-error" className="mt-1 text-sm text-rose-700 dark:text-rose-300" role="alert">{fieldErrors.name}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686]">
                  Kategori
                </label>
                <button
                  type="button"
                  onClick={() => setShowAddCategory(!showAddCategory)}
                  className="text-xs text-[#B8794A] hover:underline dark:text-amber-400"
                >
                  {showAddCategory ? "Batal" : "+ Kategori Baru"}
                </button>
              </div>

              {showAddCategory ? (
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Nama kategori baru..."
                    className="flex-1 border-b border-[#B8794A] bg-transparent py-1.5 text-sm text-[#33262A] outline-none dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    disabled={creatingCat || !newCatName.trim()}
                    className="border border-[#B8794A] bg-[#B8794A] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {creatingCat ? "..." : "Tambah"}
                  </button>
                </div>
              ) : (
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:bg-[#1A1412] dark:text-white"
                >
                  <option value="">Tanpa Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686] mb-1">
                Kalimat singkat
              </label>
              <input
                type="text"
                maxLength={160}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Contoh: Dibuat segar setiap pagi"
                className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686] mb-1">
                Label produk
              </label>
              <input
                type="text"
                maxLength={40}
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="Contoh: Siap hari ini"
                className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="product-order-path" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686]">
                Alur utama produk
              </label>
              <select
                id="product-order-path"
                value={orderPath}
                onChange={(event) => {
                  const nextPath = event.target.value as WorkflowMode;
                  setOrderPath(nextPath);
                  setAvailabilityMode((current) => nextPath === "preorder_calendar"
                    ? "preorder"
                    : current === "preorder" ? (leadTime > 0 ? "made_to_order" : "ready") : current);
                }}
                className="w-full rounded-lg border border-[#BFAE9F] bg-transparent px-3 py-2.5 text-sm text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:bg-[#1A1412] dark:text-white"
              >
                {PRODUCT_ORDER_PATH_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                    {!enabledOrderPaths.includes(option.value) ? " (belum aktif di toko)" : ""}
                  </option>
                ))}
              </select>
              {!enabledOrderPaths.includes(orderPath) ? (
                <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                  <p>
                    Alur ini belum aktif di pengaturan toko. Saat menyimpan produk, alur ini akan ikut diaktifkan untuk toko.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleEnablePathForStore(orderPath)}
                    className="font-semibold underline underline-offset-4 hover:opacity-80"
                  >
                    Aktifkan di toko sekarang
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-xs leading-relaxed text-[#806C71] dark:text-stone-400">
                  Produk ini punya satu alur utama. Tujuan checkout eksternal tetap diatur terpisah.
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <ProductAvailabilityControl
                value={availabilityMode}
                onChange={changeAvailabilityMode}
              />
              <label className="mt-3 inline-flex min-h-11 items-center gap-3 text-sm font-medium text-[#33262A] dark:text-stone-200">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                  className="h-5 w-5 accent-[#684638]"
                />
                Tampilkan produk di katalog
              </label>
            </div>

            {priceMode !== "quote" && <ExternalCheckoutUrlField value={externalCheckoutUrl} onChange={setExternalCheckoutUrl} />}

            <ProductPriceModeSelector value={priceMode} onChange={changePriceMode} />

            {priceMode === "quote" ? (
              <p className="border-l-2 border-[#8D624C] pl-3 text-sm text-[#55464B] dark:text-stone-300">Pembeli akan mengirim detail kebutuhan lewat WhatsApp. Harga tidak ditampilkan.</p>
            ) : <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686] mb-1">
                Harga Dasar (Rp) *
              </label>
              <input
                id="edit-product-price"
                type="number"
                min="1000"
                step="5000"
                required
                value={basePrice || ""}
                onChange={(e) => {
                  setBasePrice(Math.max(0, Number(e.target.value)));
                  setFieldErrors((previous) => ({ ...previous, price: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.price)}
                aria-describedby={fieldErrors.price ? "edit-product-price-error" : undefined}
                className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm font-semibold tabular-nums text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
              />
              {fieldErrors.price && <p id="edit-product-price-error" className="mt-1 text-sm text-rose-700 dark:text-rose-300" role="alert">{fieldErrors.price}</p>}
              <span className="text-[11px] text-[#806C71] dark:text-stone-400 mt-1 block">
                Tampil sebagai {formatIDR(basePrice || 0)}
              </span>
              <label className="mt-4 block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686]">
                Harga pembanding (opsional)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))}
                placeholder="Kosongkan jika tidak ada"
                className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm tabular-nums text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
              />
            </div>}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686] mb-1">
                Minimum Waktu Persiapan (Lead Time)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={leadTime}
                  onChange={(e) => {
                    const nextLeadTime = Math.max(0, Number(e.target.value));
                    setLeadTime(nextLeadTime);
                    setAvailabilityMode((current) => current === "unavailable" || current === "preorder"
                      ? current
                      : nextLeadTime > 0 ? "made_to_order" : "ready");
                  }}
                  className="w-24 border-b border-[#BFAE9F] bg-transparent py-2 text-sm font-semibold text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
                />
                <span className="text-sm text-[#55464B] dark:text-stone-300">
                  {leadTime === 0 ? "Hari ini (Ready stock)" : `Hari (Pesan H-${leadTime})`}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686] mb-1">
                Catatan Rasa / Tagar (Pisahkan koma)
              </label>
              <input
                type="text"
                value={flavorNotesStr}
                onChange={(e) => setFlavorNotesStr(e.target.value)}
                placeholder="Contoh: Dark Chocolate, Espresso, Cream Cheese"
                className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686] mb-1">
                Deskripsi Produk *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan cita rasa kue, bahan-bahan pilihan, dan keistimewaannya..."
                className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm leading-relaxed text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686]">Detail tambahan</h3>
                  <p className="mt-1 text-xs text-[#806C71] dark:text-stone-400">Tambahkan pasangan label dan nilai, misalnya ukuran atau isi produk.</p>
                </div>
                <button type="button" onClick={() => setSpecs((current) => [...current, { label: "", value: "" }])} className="text-xs font-semibold text-[#8D624C] underline underline-offset-4 dark:text-[#D1A686]">Tambah detail</button>
              </div>
              {specs.map((spec, index) => (
                <div key={`spec-${index}`} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                  <input
                    value={spec.label}
                    maxLength={80}
                    onChange={(e) => setSpecs((current) => current.map((item, i) => i === index ? { ...item, label: e.target.value } : item))}
                    aria-label={`Label detail ${index + 1}`}
                    placeholder="Label, mis. Ukuran"
                    className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
                  />
                  <input
                    value={spec.value}
                    maxLength={500}
                    onChange={(e) => setSpecs((current) => current.map((item, i) => i === index ? { ...item, value: e.target.value } : item))}
                    aria-label={`Nilai detail ${index + 1}`}
                    placeholder="Nilai"
                    className="w-full border-b border-[#BFAE9F] bg-transparent py-2 text-sm text-[#33262A] outline-none focus:border-[#4D3040] dark:border-white/20 dark:text-white"
                  />
                  <button type="button" onClick={() => setSpecs((current) => current.filter((_, i) => i !== index))} className="justify-self-start text-xs text-rose-700 underline underline-offset-4 dark:text-rose-300">Hapus</button>
                </div>
              ))}
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-8 pt-2">
              <label className="inline-flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-[#4D3040] focus:ring-[#B8794A]"
                />
                <span className="text-sm font-medium text-[#33262A] dark:text-white">
                  Jadikan Produk Unggulan di Beranda
                </span>
              </label>
            </div>
          </div>
        </section>

        {/* Section 2: Foto Kue */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#DBD0C5] pb-2 dark:border-white/10">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#4D3040] dark:text-white">
                2. Foto Produk ({images.length})
              </h2>
              <p className="text-xs text-[#67575B] dark:text-stone-300">
                Pilih foto utama yang akan tampil di katalog. Kamu juga bisa menambah foto dari perangkat.
              </p>
            </div>
            <label className="touch-target inline-flex items-center gap-2 border border-[#B8794A] bg-[#B8794A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9E6433] cursor-pointer">
              <UploadCloud size={16} />
              <span>+ Tambah Foto</span>
              <input
                type="file"
                multiple
                accept="image/*"
                aria-label="Pilih foto produk dari galeri atau kamera"
                aria-invalid={Boolean(fieldErrors.images)}
                aria-describedby={fieldErrors.images ? "edit-product-images-error" : undefined}
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files)}
              />
            </label>
          </div>
          {fieldErrors.images && <p id="edit-product-images-error" className="text-sm text-rose-700 dark:text-rose-300" role="alert">{fieldErrors.images}</p>}

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {images.map((img, idx) => (
              <div
                key={img.id}
                className={`group relative aspect-[4/5] overflow-hidden rounded-xl border-2 bg-stone-100 dark:bg-stone-900 ${
                  img.is_primary ? "border-[#B8794A] ring-2 ring-[#B8794A]/30" : "border-stone-200 dark:border-white/10"
                }`}
              >
                <Image
                  src={img.storage_path}
                  unoptimized={img.storage_path?.startsWith("/api/catalog-image/")}
                  alt={img.alt_text}
                  fill
                  className="object-cover"
                />

                {img.is_primary && (
                  <span className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded bg-[#B8794A] px-2 py-0.5 text-[10px] font-bold text-white shadow">
                    <Star size={10} fill="currentColor" /> Utama
                  </span>
                )}

                {img.status === "uploading" && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 text-white">
                    <Loader2 size={24} className="animate-spin" />
                  </div>
                )}

                {/* Hover overlay controls */}
                <div className="absolute inset-0 z-10 flex flex-col justify-between bg-black/50 p-2 opacity-0 transition-opacity group-hover:opacity-100">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="rounded bg-rose-600 p-1.5 text-white hover:bg-rose-700"
                      title="Hapus foto ini"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        className="rounded bg-white/80 p-1 text-black hover:bg-white disabled:opacity-30"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        className="rounded bg-white/80 p-1 text-black hover:bg-white disabled:opacity-30"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>

                    {!img.is_primary && (
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(img.id)}
                        className="rounded bg-white px-2 py-1 text-[11px] font-semibold text-[#4D3040] hover:bg-amber-50"
                      >
                        Jadikan Utama
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Varian Ukuran & Harga */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#DBD0C5] pb-2 dark:border-white/10">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#4D3040] dark:text-white">
                3. Varian Ukuran & Harga ({variants.length})
              </h2>
              <p className="text-xs text-[#67575B] dark:text-stone-300">
                Pilihan ukuran atau porsi kue yang dapat dipilih pelanggan saat memesan.
              </p>
            </div>
            <button
              type="button"
              onClick={addVariant}
              className="touch-target inline-flex items-center gap-1.5 border border-[#4D3040] px-3.5 py-1.5 text-xs font-semibold text-[#4D3040] hover:bg-[#F5EBDD] dark:border-white/20 dark:text-stone-200 dark:hover:bg-white/10"
            >
              <Plus size={14} />
              <span>+ Tambah Ukuran</span>
            </button>
          </div>

          {variants.length === 0 ? (
            <div className="border border-dashed border-[#BFAE9F] p-6 text-center dark:border-white/20">
              <p className="text-sm text-[#67575B] dark:text-stone-300">
                Belum ada varian spesifik. Pelanggan akan memesan berdasarkan harga dasar ({formatIDR(basePrice || 0)}).
              </p>
              <button
                type="button"
                onClick={addVariant}
                className="mt-3 text-xs font-semibold text-[#B8794A] hover:underline"
              >
                + Tambah Pilihan Varian (Contoh: 16cm, 20cm)
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#DBD0C5] border-y border-[#DBD0C5] dark:divide-white/10 dark:border-white/10">
              {variants.map((v, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686]">
                        Nama Varian
                      </label>
                      <input
                        type="text"
                        value={v.name}
                        onChange={(e) => updateVariant(idx, "name", e.target.value)}
                        placeholder="Contoh: Diameter 16cm (4-6 Porsi)"
                        className="w-full border-b border-[#BFAE9F] bg-transparent py-1 text-sm font-medium text-[#33262A] outline-none dark:border-white/20 dark:text-white"
                      />
                    </div>
                    {priceMode !== "quote" && <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8D624C] dark:text-[#D1A686]">
                        Harga (Rp)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="5000"
                        value={v.price}
                        onChange={(e) => updateVariant(idx, "price", e.target.value)}
                        className="w-full border-b border-[#BFAE9F] bg-transparent py-1 text-sm font-semibold tabular-nums text-[#33262A] outline-none dark:border-white/20 dark:text-white"
                      />
                    </div>}
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#55464B] dark:text-stone-300 cursor-pointer">
                      <input
                        type="radio"
                        name="default_variant"
                        checked={v.is_default}
                        onChange={() => updateVariant(idx, "is_default", true)}
                        className="text-[#B8794A]"
                      />
                      <span>Pilihan Default</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => removeVariant(idx)}
                      className="touch-target p-1.5 text-rose-600 hover:text-rose-800 dark:text-rose-400"
                      title="Hapus varian"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3 border-t border-[#DBD0C5] pt-5 dark:border-white/10">
          <ProductRequestFieldsEditor fields={requestFields} onChange={setRequestFields} basePrice={basePrice} pricingEnabled={priceMode !== "quote"} />
        </section>

        {/* Sticky Action Footer */}
        <div className="sticky bottom-4 flex items-center justify-between border border-[#DBD0C5] bg-[#FCFAF6] p-4 shadow-xl dark:border-white/10 dark:bg-[#211B19]">
          <Link
            href="/admin/products"
            className="touch-target border border-[#BFAE9F] px-5 py-2.5 text-sm font-medium text-[#4D3040] hover:bg-[#F5EBDD] dark:border-white/20 dark:text-stone-200 dark:hover:bg-white/10"
          >
            Batal
          </Link>

          {baseVersion && currentVersion && baseVersion !== currentVersion && (
            <button type="button" className="border px-5 py-2.5 text-sm"
              onClick={() => {
                if (window.confirm("Gunakan draft ini untuk menggantikan versi terbit terbaru saat diterbitkan?")) {
                  setBaseVersion(currentVersion);
                }
              }}>
              Gunakan Draft Ini
            </button>
          )}
          <button type="button" disabled={saving} onClick={() => void handleSaveDraft()} className="border px-5 py-2.5 text-sm">
            Simpan Draft Lokal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="touch-target inline-flex items-center gap-2 border border-[#4D3040] bg-[#4D3040] px-8 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#392333] disabled:opacity-50 dark:border-[#C88A42] dark:bg-[#C88A42] dark:text-[#211B19] dark:hover:bg-[#E5BC96] cursor-pointer"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            <span>Terbitkan Perubahan</span>
          </button>
        </div>
      </form>
    </div>
  );
}
