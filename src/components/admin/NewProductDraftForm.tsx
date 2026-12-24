"use client";

import { useEffect, useRef, useState } from "react";
import type { Category } from "@/types/bakery";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  UploadCloud,
  Check,
  Trash2,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Loader2,
  MessageCircle,
  CalendarDays,
  ShoppingBasket,
  CircleHelp,
} from "lucide-react";
import { cakeService } from "@/lib/services/cake-service";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { Button } from "@/components/ui/Button";
import { MotionIcon } from "@/components/ui/MotionIcon";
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
  getProductImageCapacity,
  getProductOrderPathOptions,
  MAX_PRODUCT_IMAGES,
  parseProductLabels,
  type ProductFormFieldErrors,
  safeProductImageUrl,
} from "@/lib/admin/product-edit";
import { flushBusinessSettings, readBusinessSettings, saveBusinessSettings } from "@/lib/business-settings";
import { assignProductOrderPath, getEnabledOrderPaths, getProductOrderPath } from "@/lib/order-paths";
import { usePathname } from "next/navigation";
import { isCanvasSandboxPath } from "@/lib/store-routing";
import { deleteLocalCatalogMedia, saveLocalCatalogMedia } from "@/lib/admin/local-catalog-media";
import { prepareCatalogImage } from "@/lib/prepare-catalog-image";
import type { ProductPriceMode, ProductRequestField, WorkflowMode } from "@/types/catalove";
import { assignProductRequestFields, getProductRequestFields } from "@/lib/product-request-fields";

interface UploadedImageItem {
  id: string;
  previewUrl: string;
  isPrimary: boolean;
  file?: File;
  uploadedUrl?: string;
  storagePath?: string;
  status?: "pending" | "uploading" | "success" | "error";
  errorMsg?: string;
}

export function NewProductDraftForm({ localPreview = false, productId }: { localPreview?: boolean; productId?: string }) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const isLocalPreview = localPreview || isCanvasSandboxPath(pathname);
  const settings = useBusinessSettings();
  const currencySymbol = settings.currency_symbol || "Rp";

  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [activeStep, setActiveStep] = useState<"photo" | "product">(() => productId ? "product" : "photo");

  // Form Fields
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [badge, setBadge] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState<number>(0);
  const [priceMode, setPriceMode] = useState<ProductPriceMode>("fixed");
  const availableOrderPaths = getProductOrderPathOptions(getEnabledOrderPaths(settings), priceMode);
  const [compareAtPrice, setCompareAtPrice] = useState<string>("");
  const [orderPath, setOrderPath] = useState<WorkflowMode>(() => settings.workflow_mode || "whatsapp_direct");
  const [hasChosenOrderPath, setHasChosenOrderPath] = useState(false);
  const [externalCheckoutUrl, setExternalCheckoutUrl] = useState("");
  const [leadTime, setLeadTime] = useState<number>(0);
  const [isActive, setIsActive] = useState(true);
  const [availabilityMode, setAvailabilityMode] = useState<ProductAvailabilityMode>("ready");
  const [flavorNotesStr, setFlavorNotesStr] = useState("");
  const [specs, setSpecs] = useState<{ label: string; value: string }[]>([]);
  const [variants, setVariants] = useState<{ name: string; price: number }[]>([]);
  const [requestFields, setRequestFields] = useState<ProductRequestField[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ProductFormFieldErrors>({});
  const [feedback, setFeedback] = useState<{ message: string; tone: "error" | "success" | "info" }>({ message: "", tone: "info" });
  const [aiLoading, setAiLoading] = useState(false);

  const showFeedback = (message: string, tone: "error" | "success" | "info" = "error") => {
    setFeedback({ message, tone });
  };

  const changePriceMode = (mode: ProductPriceMode) => {
    setPriceMode(mode);
    if (mode === "quote") {
      setBasePrice(0);
      setCompareAtPrice("");
      setExternalCheckoutUrl("");
      setHasChosenOrderPath(true);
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
    setHasChosenOrderPath(true);
  };

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (isLocalPreview) await cakeService.enableLocalPreviewMode();
        const cats = await cakeService.getCategories();
        if (!active) return;
        setCategories(cats);
        if (cats.length > 0) setCategoryId(cats[0].id);
        if (productId) {
          const product = await cakeService.getProductById(productId);
          if (!active) return;
          if (!product) {
            showFeedback("Produk ini tidak ditemukan di draft browser ini.");
            return;
          }
          setName(product.name);
          setTagline(product.tagline || "");
          setBadge(product.badge || "");
          setCategoryId(product.category_id || cats[0]?.id || "");
          setDescription(product.description || "");
          setBasePrice(product.base_price);
          setPriceMode(product.price_mode || "fixed");
          setCompareAtPrice(product.compare_at_price ? String(product.compare_at_price) : "");
          setExternalCheckoutUrl(product.external_checkout_url || "");
          setLeadTime(product.minimum_lead_time_days || 0);
          setIsActive(product.is_active);
          setFlavorNotesStr((product.flavor_notes || []).join(", "));
          setSpecs(product.specs || []);
          setVariants((product.variants || []).map((variant) => ({ name: variant.name, price: variant.price })));
          const savedOrderPath = getProductOrderPath(readBusinessSettings(), productId);
          setOrderPath(savedOrderPath);
          setAvailabilityMode(getProductAvailabilityMode(product.availability_mode, product.minimum_lead_time_days, savedOrderPath));
          setRequestFields(getProductRequestFields(readBusinessSettings(), productId));
          setImages((product.images || []).map((image) => ({
            id: image.id,
            previewUrl: image.storage_path,
            uploadedUrl: image.storage_path,
            storagePath: image.storage_path,
            isPrimary: image.is_primary,
            status: "success" as const,
          })));
          setHasChosenOrderPath(true);
        }
      } catch (error) {
        if (active) showFeedback(error instanceof Error ? error.message : "Katalog lokal belum siap.");
      }
    })();
    return () => { active = false; };
  }, [isLocalPreview, productId]);

  useEffect(() => {
    if (hasChosenOrderPath) return;
    const defaultPath = settings.workflow_mode || "whatsapp_direct";
    setOrderPath(defaultPath);
    setAvailabilityMode(getProductAvailabilityMode(undefined, leadTime, defaultPath));
  }, [hasChosenOrderPath, leadTime, settings.workflow_mode]);

  const handleQuickAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    setCreatingCategory(true);
    try {
      const created = await cakeService.createCategory({ name: newCategoryName.trim() });
      setCategories((prev) => [...prev, created]);
      setCategoryId(created.id);
      setNewCategoryName("");
      setIsAddingNewCategory(false);
    } catch (err: unknown) {
      showFeedback(
        err instanceof Error ? err.message : "Gagal membuat kategori baru"
      );
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= MAX_PRODUCT_IMAGES) {
      showFeedback(`Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.`);
      return;
    }
    const safeUrl = safeProductImageUrl(trimmed);
    if (!safeUrl) {
      showFeedback("Gunakan URL foto HTTPS yang valid.");
      return;
    }

    const newItem: UploadedImageItem = {
      id: `url-${Date.now()}`,
      previewUrl: safeUrl,
      uploadedUrl: safeUrl,
      storagePath: safeUrl,
      isPrimary: images.length === 0,
      status: "success",
    };
    setImages((prev) => [...prev, newItem]);
    setFieldErrors((previous) => ({ ...previous, images: undefined }));
    setImageUrlInput("");
    showFeedback("", "info");
  };

  // Handle Multi-file Selection from Mobile Gallery / File picker
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    const capacity = getProductImageCapacity(images.length, files.length);
    if (capacity.accepted === 0) {
      showFeedback(`Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.`);
      e.currentTarget.value = "";
      return;
    }

    const newItems: UploadedImageItem[] = files.slice(0, capacity.accepted).map((file, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      file,
      previewUrl: URL.createObjectURL(file),
      isPrimary: images.length === 0 && idx === 0,
      status: "pending",
    }));

    setImages((prev) => [...prev, ...newItems]);
    setFieldErrors((previous) => ({ ...previous, images: undefined }));
    showFeedback(capacity.rejected ? `Ditambahkan ${capacity.accepted} foto. Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.` : "", capacity.rejected ? "info" : "success");
    e.currentTarget.value = "";

  };

  const requestAiAssistant = async () => {
    const uploaded = images.find((img) => img.status === "success" && img.storagePath?.startsWith("stores/"));
    if (!uploaded?.storagePath) {
      showFeedback("Tunggu minimal 1 foto selesai diunggah sebelum meminta saran AI.");
      return;
    }

    setAiLoading(true);
    showFeedback("", "info");

    try {
      const res = await fetch(withStoreSlug("/api/ai/organize"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: uploaded.storagePath }),
      });

      const data = await res.json();
      if (!data.available) {
        showFeedback(data.message || "Saran AI belum tersedia.", "info");
        return;
      }

      if (data.suggestions) {
        if (data.suggestions.draft_description) {
          setDescription(data.suggestions.draft_description);
        }
        if (data.suggestions.flavor_notes && data.suggestions.flavor_notes.length > 0) {
          setFlavorNotesStr(data.suggestions.flavor_notes.join(", "));
        }
        if (data.suggestions.suggested_category) {
          setCategoryId(data.suggestions.suggested_category);
        }
        showFeedback("Saran AI diterapkan. Periksa dan ubah sebelum menyimpan.", "success");
      }
    } catch {
      showFeedback("Layanan saran AI sedang tidak dapat dijangkau.");
    } finally {
      setAiLoading(false);
    }
  };

  const setPrimary = (id: string) => {
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        isPrimary: img.id === id,
      }))
    );
  };

  const removeImage = (id: string) => {
    const removed = images.find((image) => image.id === id);
    if (removed?.uploadedUrl) {
      void discardUnattachedStoreImage(removed.uploadedUrl).catch((error: unknown) => {
        showFeedback(error instanceof Error ? error.message : "Foto belum berhasil dihapus dari penyimpanan.");
      });
    }
    setImages((prev) => {
      const filtered = prev.filter((img) => img.id !== id);
      if (filtered.length > 0 && !filtered.some((img) => img.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return filtered;
    });
    setFieldErrors((previous) => ({ ...previous, images: undefined }));
  };

  const moveImage = (index: number, direction: "left" | "right") => {
    const targetIdx = direction === "left" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= images.length) return;

    setImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const publishRequestId = useRef<string | undefined>(undefined);

  const getDraftSnapshot = () => ({
    requestId: publishRequestId.current,
    name, tagline, badge, categoryId, description, basePrice, priceMode, compareAtPrice, orderPath, externalCheckoutUrl, leadTime, isActive, availabilityMode, flavorNotesStr, specs, variants, requestFields,
    images: images.map((image) => ({ ...image, previewUrl: image.file ? "" : image.previewUrl })),
  });

  useEffect(() => {
    let active = true;
    const previews: string[] = [];
    if (productId) return;
    void readProductDraft<ReturnType<typeof getDraftSnapshot>>(productDraftKey()).then((draft) => {
      if (!active || !draft) return;
      publishRequestId.current = draft.requestId;
      setName(draft.name);
      setTagline(draft.tagline);
      setBadge(draft.badge);
      setCategoryId(draft.categoryId);
      setDescription(draft.description);
      setBasePrice(draft.basePrice);
      setPriceMode(draft.priceMode || "fixed");
      setCompareAtPrice(draft.compareAtPrice);
      setOrderPath(draft.orderPath);
      setExternalCheckoutUrl(draft.externalCheckoutUrl);
      setLeadTime(draft.leadTime);
      if (typeof draft.isActive === "boolean") setIsActive(draft.isActive);
      setAvailabilityMode(getProductAvailabilityMode(draft.availabilityMode, draft.leadTime, draft.orderPath));
      setFlavorNotesStr(draft.flavorNotesStr);
      setSpecs(draft.specs);
      setVariants(draft.variants);
      setRequestFields(draft.requestFields || []);
      setHasChosenOrderPath(true);
      setImages(draft.images.map((image) => {
        if (!image.file) return image;
        const previewUrl = URL.createObjectURL(image.file);
        previews.push(previewUrl);
        return { ...image, previewUrl, status: "pending" };
      }));
      if (draft.images.length > 0) setActiveStep("product");
      showFeedback("Draft dari browser ini dipulihkan.", "success");
    }).catch(() => {
      if (active) showFeedback("Penyimpanan draft di browser belum tersedia.");
    });
    return () => {
      active = false;
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [productId]);

  const handleSaveDraft = async () => {
    try {
      await saveProductDraft(productDraftKey(productId), getDraftSnapshot());
      showFeedback("Draft tersimpan di browser ini.", "success");
    } catch {
      showFeedback("Draft belum tersimpan. Periksa ruang penyimpanan browser.");
    }
  };

  const handleSave = async () => {
    if (isSubmitting) return;
    const errors = getProductFormFieldErrors({
      name,
      basePrice,
      imageCount: images.length,
      priceMode,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      if (errors.images) setActiveStep("photo");
      showFeedback("Periksa kolom yang ditandai sebelum menyimpan.");
      return;
    }
    setFieldErrors({});

    setIsSubmitting(true);
    showFeedback("", "info");

    const uploaded: string[] = [];
    const localMediaRefs: string[] = [];
    let createdId: string | undefined;
    try {
      publishRequestId.current ??= crypto.randomUUID();
      if (!productId) await saveProductDraft(productDraftKey(), getDraftSnapshot()).catch(() => undefined);
      const readyImages: string[] = [];
      for (const image of images) {
        if (image.file) {
          if (isLocalPreview) {
            const prepared = await prepareCatalogImage(image.file);
            const reference = await saveLocalCatalogMedia(prepared);
            localMediaRefs.push(reference);
            readyImages.push(reference);
          } else {
            const result = await uploadProductImage(image.file);
            uploaded.push(result.url);
            readyImages.push(result.url);
          }
        } else {
          readyImages.push(image.uploadedUrl || image.storagePath || image.previewUrl);
        }
      }
      const flavorNotes = parseProductLabels(flavorNotesStr);

      const editBase = buildProductEditPayload({
        name,
        tagline,
        badge,
        description,
        basePrice,
        compareAtPrice,
        specs,
      });

      const productInput = {
        name: editBase.name,
        tagline: editBase.tagline || undefined,
        badge: editBase.badge || undefined,
        category_id: categoryId || null,
        description: editBase.description,
        flavor_notes: flavorNotes,
        specs: editBase.specs,
        base_price: editBase.base_price,
        price_mode: priceMode,
        compare_at_price: priceMode === "quote" ? null : editBase.compare_at_price,
        external_checkout_url: priceMode === "quote" ? null : externalCheckoutUrl.trim() || null,
        minimum_lead_time_days: Number(leadTime),
        availability_mode: availabilityMode,
        is_active: isActive,
        is_featured: false,
        variants: variants.map((v, idx) => ({
          name: v.name.trim() || `Varian ${idx + 1}`,
          price: Number(v.price),
          is_default: idx === 0,
          display_order: idx + 1,
        })),
        images: images.map((img, idx) => ({
          storage_path: readyImages[idx],
          alt_text: `${editBase.name} foto ${idx + 1}`,
          is_primary: img.isPrimary,
          display_order: idx + 1,
        })),
      };
      const originalProduct = productId ? await cakeService.getProductById(productId) : null;
      const created = productId
        ? await cakeService.updateProduct(productId, productInput)
        : await cakeService.createProduct(productInput, undefined, publishRequestId.current);

      if (!created?.id) throw new Error("Produk belum berhasil diterbitkan.");
      createdId = created.id;
      if (productId && originalProduct) {
        const retained = new Set(created.images.map((image) => image.storage_path));
        await Promise.allSettled(originalProduct.images
          .map((image) => image.storage_path)
          .filter((path) => path.startsWith("catalove-local-media://") && !retained.has(path))
          .map(deleteLocalCatalogMedia));
      }
      const savedImages = new Set(created.images.map((image) => image.storage_path));
      await Promise.allSettled(uploaded.filter((url) => !savedImages.has(url)).map(discardUnattachedStoreImage));
      if (createdId) {
        const latestSettings = readBusinessSettings();
        saveBusinessSettings(assignProductRequestFields(
          assignProductOrderPath(latestSettings, created.id, priceMode === "quote" ? "inquiry_only" : orderPath),
          created.id,
          requestFields
        ));
        const synced = isLocalPreview ? true : await flushBusinessSettings();
        if (!synced) {
          if (!productId) await removeProductDraft(productDraftKey()).catch(() => undefined);
          router.replace(`/admin/products/${createdId}?orderPathSync=retry`);
          return;
        }
      }

      setIsSubmitting(false);
      if (!productId) await removeProductDraft(productDraftKey()).catch(() => undefined);
      router.push(isLocalPreview ? "/canvas" : "/admin/products");
    } catch (err: unknown) {
      setIsSubmitting(false);
      if (!createdId) await Promise.allSettled(uploaded.map(discardUnattachedStoreImage));
      if (!createdId) await Promise.allSettled(localMediaRefs.map(deleteLocalCatalogMedia));
      const msg = err instanceof Error ? err.message : "Gagal menyimpan produk.";
      showFeedback(msg);
    }
  };

  const continueToProduct = () => {
    if (images.length === 0) {
      setFieldErrors((previous) => ({ ...previous, images: "Pilih setidaknya satu foto produk." }));
      showFeedback("Tambahkan foto produk untuk lanjut.");
      return;
    }
    setFieldErrors((previous) => ({ ...previous, images: undefined }));
    showFeedback("", "info");
    setActiveStep("product");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={isLocalPreview ? "/canvas" : "/admin/products"}
          className="touch-target p-2 rounded-full hover:bg-vanilla-200 text-cocoa-700"
          aria-label="Kembali ke daftar produk"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-serif text-2xl font-bold text-cocoa-950 dark:text-white">
            {productId ? "Edit produk" : "Tambah produk"}
          </h1>
          <p className="text-xs text-cocoa-600 dark:text-stone-300">
            {isLocalPreview
              ? productId ? "Ubah rincian, foto, dan varian di perangkat ini." : "Buat produk nyata dalam draft lokal. Belum ada yang dipublikasikan atau dibagikan."
              : "Foto, nama, harga, lalu pilih cara pesan."}
          </p>
        </div>
      </div>

      {feedback.message && (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          aria-live={feedback.tone === "error" ? "assertive" : "polite"}
          className={`flex items-center gap-2 border px-3.5 py-3 text-sm ${
            feedback.tone === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
              : feedback.tone === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
                : "border-caramel-200 bg-vanilla-50 text-cocoa-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-200"
          }`}
        >
          {feedback.tone === "error" ? <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
          <span>{feedback.message}</span>
        </div>
      )}

      <div aria-label="Langkah tambah produk" className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className={activeStep === "photo" ? "font-semibold text-cocoa-950 dark:text-white" : "text-cocoa-500 dark:text-stone-400"} aria-current={activeStep === "photo" ? "step" : undefined}>
            1. Foto
          </span>
          <span className={activeStep === "product" ? "font-semibold text-cocoa-950 dark:text-white" : "text-cocoa-500 dark:text-stone-400"} aria-current={activeStep === "product" ? "step" : undefined}>
            2. Info produk
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Kemajuan tambah produk"
          aria-valuemin={1}
          aria-valuemax={2}
          aria-valuenow={activeStep === "photo" ? 1 : 2}
          className="h-1.5 overflow-hidden rounded-full bg-caramel-100 dark:bg-white/10"
        >
          <div className={`h-full rounded-full bg-caramel-700 transition-[width] dark:bg-[#D1A686] ${activeStep === "photo" ? "w-1/2" : "w-full"}`} />
        </div>
      </div>

      {/* SECTION 1: BULK IMAGE UPLOADER (HIGH PRIORITY) */}
      {activeStep === "photo" && (
      <div className="rounded-3xl bg-white dark:bg-[#211B19] border border-caramel-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-cocoa-900 dark:text-[#FAF4EE]">
            Foto produk <span className="text-rose-600">*</span>{images.length ? ` · ${images.length}` : ""}
          </h2>
          <span className="text-xs text-cocoa-500 dark:text-[#C5B5A8]">
            {images.length ? "Pilih utama" : "Wajib"}
          </span>
        </div>

        {/* Upload Zone */}
        <label className="touch-target min-h-36 border-2 border-dashed border-caramel-300 dark:border-white/20 hover:border-caramel-500 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer bg-vanilla-50/60 dark:bg-white/5 hover:bg-butter-50 dark:hover:bg-white/10 transition-all text-center">
          <MotionIcon icon={UploadCloud} size={36} className="mb-2 text-caramel-600 dark:text-[#D1A686]" />
          <span className="font-semibold text-base text-cocoa-900 dark:text-[#FAF4EE]">
            Tambah foto
          </span>
          <span className="text-xs text-cocoa-500 dark:text-[#C5B5A8] mt-1">
            Galeri atau kamera · maks. {MAX_PRODUCT_IMAGES} foto
          </span>
          <input
            type="file"
            multiple
            accept="image/*"
            aria-label="Pilih foto produk dari galeri atau kamera"
            aria-invalid={Boolean(fieldErrors.images)}
            aria-describedby={fieldErrors.images ? "product-images-error" : undefined}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
        {fieldErrors.images && <p id="product-images-error" className="text-sm text-rose-700 dark:text-rose-300" role="alert">{fieldErrors.images}</p>}

        {/* URL is a secondary path; keep the gallery action as the clear first choice. */}
        <details className="group border-t border-caramel-100 pt-3 dark:border-white/10">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-cocoa-700 underline decoration-caramel-300 underline-offset-4 dark:text-stone-200">
            Pakai URL foto
          </summary>
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <label className="sr-only" htmlFor="product-image-url">URL foto HTTPS</label>
            <input
              id="product-image-url"
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="Tempel tautan foto HTTPS"
              className="min-h-12 min-w-0 flex-1 border border-caramel-300 bg-vanilla-50 px-3.5 py-2 text-sm text-cocoa-900 focus:outline-none focus:border-caramel-600 dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              disabled={!imageUrlInput.trim()}
              className="min-h-12 border border-caramel-300 px-4 text-sm font-semibold text-cocoa-800 hover:bg-vanilla-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:text-stone-100 dark:hover:bg-white/10"
            >
              Tambah URL
            </button>
          </div>
        </details>

        {/* Thumbnail Previews Grid with Reorder & Primary Controls */}
        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            {images.map((img, idx) => (
              <div
                key={img.id}
                className={`relative rounded-2xl overflow-hidden border-2 bg-white dark:bg-[#2A221F] shadow-sm p-1.5 transition-all ${
                  img.isPrimary
                    ? "border-amber-500 ring-2 ring-amber-200"
                    : "border-caramel-200 dark:border-white/10"
                }`}
              >
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-vanilla-200">
                  <Image
                    src={img.previewUrl}
                    alt="Preview foto produk"
                    fill
                    unoptimized
                    sizes="180px"
                    className="object-cover"
                  />

                  {img.isPrimary && (
                    <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-bold shadow-sm">
                      Foto Utama
                    </div>
                  )}
                </div>

                {/* Control Actions Row (Touch Friendly) */}
                <div className="flex items-center justify-between pt-2 px-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveImage(idx, "left")}
                      disabled={idx === 0}
                      className="touch-target p-1 rounded-md text-cocoa-600 hover:bg-vanilla-200 disabled:opacity-30"
                      title="Geser ke kiri"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(idx, "right")}
                      disabled={idx === images.length - 1}
                      className="touch-target p-1 rounded-md text-cocoa-600 hover:bg-vanilla-200 disabled:opacity-30"
                      title="Geser ke kanan"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPrimary(img.id)}
                      className={`touch-target p-1.5 rounded-full ${
                        img.isPrimary
                          ? "text-amber-500"
                          : "text-cocoa-400 hover:text-amber-500"
                      }`}
                      title="Jadikan Foto Utama"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="touch-target p-1.5 rounded-full text-rose-500 hover:bg-rose-50"
                      title="Hapus foto ini"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* SECTION 2: PRODUCT DATA FORM */}
      {activeStep === "product" && (
      <div className="rounded-3xl bg-white dark:bg-[#211B19] border border-caramel-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
        <button
          type="button"
          onClick={() => setActiveStep("photo")}
          className="touch-target -ml-2 inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-cocoa-700 hover:bg-vanilla-100 dark:text-stone-200 dark:hover:bg-white/5"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Ubah foto
        </button>
        <h2 className="border-b border-caramel-100 pb-2 text-base font-semibold text-cocoa-900 dark:border-white/10 dark:text-[#FAF4EE]">
          Info produk
        </h2>

        {/* Name */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-cocoa-800 dark:text-stone-200">
            Nama produk <span className="text-rose-500">*</span>
          </label>
          <input
            id="product-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFieldErrors((previous) => ({ ...previous, name: undefined }));
            }}
            placeholder="Contoh: Buket bunga pastel"
            required
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "product-name-error" : undefined}
            className="w-full min-h-14 px-4 py-3 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-base font-semibold text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
          />
          {fieldErrors.name && <p id="product-name-error" className="text-sm text-rose-700 dark:text-rose-300" role="alert">{fieldErrors.name}</p>}
        </div>

        <ProductPriceModeSelector value={priceMode} onChange={changePriceMode} />
        {priceMode === "quote" ? (
          <p className="border-l-2 border-caramel-500 pl-3 text-sm text-cocoa-700 dark:text-stone-300">
            Harga angka tidak ditampilkan. Pembeli akan mengirim kebutuhan lewat WhatsApp untuk dibahas.
          </p>
        ) : (
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-cocoa-800 dark:text-stone-200">
              {priceMode === "starting_at" ? "Harga mulai dari" : "Harga"} ({currencySymbol}) <span className="text-rose-500">*</span>
            </label>
            <input
              id="product-price"
              type="number"
              min="1000"
              step="1000"
              inputMode="numeric"
              value={basePrice || ""}
              onChange={(e) => {
                setBasePrice(Math.max(0, Number(e.target.value)));
                setFieldErrors((previous) => ({ ...previous, price: undefined }));
              }}
              placeholder="Contoh: 85000"
              required
              aria-invalid={Boolean(fieldErrors.price)}
              aria-describedby={fieldErrors.price ? "product-price-error" : undefined}
              className="w-full min-h-14 px-4 py-3 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-base font-semibold tabular-nums text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
            />
            {fieldErrors.price && <p id="product-price-error" className="text-sm text-rose-700 dark:text-rose-300" role="alert">{fieldErrors.price}</p>}
          </div>
        )}

        <ProductAvailabilityControl
          value={availabilityMode}
          onChange={changeAvailabilityMode}
        />

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-cocoa-800 dark:text-stone-200">
            Pembeli pesan lewat apa?
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {availableOrderPaths.map((option) => {
              const isSelected = orderPath === option.value;
              const OptionIcon = option.value === "whatsapp_direct"
                ? MessageCircle
                : option.value === "preorder_calendar"
                  ? CalendarDays
                  : option.value === "cart_checkout"
                    ? ShoppingBasket
                    : CircleHelp;
              const shortLabel = option.value === "whatsapp_direct"
                ? "WhatsApp"
                : option.value === "preorder_calendar"
                  ? "Pilih tanggal"
                  : option.value === "cart_checkout"
                    ? "Keranjang"
                    : "Minta penawaran";

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={priceMode === "quote" && option.value !== "inquiry_only"}
                  onClick={() => {
                    setHasChosenOrderPath(true);
                    setOrderPath(option.value);
                    setAvailabilityMode((current) => option.value === "preorder_calendar"
                      ? "preorder"
                      : current === "preorder" ? (leadTime > 0 ? "made_to_order" : "ready") : current);
                  }}
                  className={`touch-target flex min-h-14 items-center gap-2 rounded-2xl border px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-caramel-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#211B19] ${
                    isSelected
                      ? "border-caramel-700 bg-caramel-50 text-cocoa-950 ring-1 ring-caramel-600 dark:border-[#D1A686] dark:bg-[#3A2C25] dark:text-white"
                    : `border-caramel-200 bg-white text-cocoa-700 hover:border-caramel-400 dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-200 ${priceMode === "quote" ? "cursor-not-allowed opacity-50" : ""}`
                  }`}
                >
                  <OptionIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="leading-tight">{shortLabel}</span>
                </button>
              );
            })}
          </div>
          <p className="min-h-5 text-xs leading-5 text-cocoa-500 dark:text-stone-400" aria-live="polite">
            {availableOrderPaths.find((option) => option.value === orderPath)?.hint}
          </p>
          {priceMode === "quote" && !getEnabledOrderPaths(settings).includes("inquiry_only") && (
            <p className="text-xs leading-5 text-cocoa-600 dark:text-stone-400">
              Alur tanya akan diaktifkan untuk toko ini karena produk memakai harga penawaran.
            </p>
          )}
        </fieldset>

        <details className="group rounded-2xl border border-caramel-200/80 dark:border-white/10 bg-vanilla-50/50 dark:bg-white/[0.03] p-4">
          <summary className="min-h-11 flex cursor-pointer items-center justify-between gap-3 font-semibold text-sm text-cocoa-900 dark:text-stone-100">
            Rincian produk <span className="text-xs font-normal text-cocoa-500 dark:text-stone-400">Opsional</span>
          </summary>
          <div className="mt-4 space-y-4">

        {/* Tagline & Badge */}
        {priceMode !== "quote" && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Tagline / Hook Singkat (Opsional)
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Contoh: Handmade batch terbatas / Anti luntur"
              className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Badge Sorotan (Opsional)
            </label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="Contoh: Best Seller, Baru, Hemat 20%"
              className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
            />
          </div>
        </div>}

        {/* Comparison price */}
        {priceMode !== "quote" && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Harga Coret / Sebelum Diskon (Opsional)
            </label>
            <input
              type="number"
              min="0"
              step="1000"
              value={compareAtPrice}
              onChange={(e) => setCompareAtPrice(e.target.value)}
              placeholder="Kosongkan jika tidak promo"
              className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs tabular-nums text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
            />
          </div>
        </div>}

        {priceMode !== "quote" && <ExternalCheckoutUrlField value={externalCheckoutUrl} onChange={setExternalCheckoutUrl} />}

        {/* Category & Lead Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
                Kategori
              </label>
              <button
                type="button"
                onClick={() => setIsAddingNewCategory((v) => !v)}
                className="text-[11px] font-semibold text-caramel-700 hover:text-caramel-900 dark:text-amber-400"
              >
                {isAddingNewCategory ? "Batal" : "+ Kategori Baru"}
              </button>
            </div>

            {isAddingNewCategory ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nama kategori baru..."
                  className="flex-1 px-3 py-2 rounded-xl bg-vanilla-50 border border-caramel-300 text-xs font-medium text-cocoa-900 focus:outline-none focus:border-caramel-600 dark:bg-[#2C2421] dark:text-stone-100 dark:border-white/20"
                />
                <button
                  type="button"
                  onClick={handleQuickAddCategory}
                  disabled={creatingCategory || !newCategoryName.trim()}
                  className="px-3 py-2 rounded-xl bg-caramel-600 text-white text-xs font-semibold hover:bg-caramel-700 disabled:opacity-50"
                >
                  {creatingCategory ? "..." : "Simpan"}
                </button>
              </div>
            ) : (
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-vanilla-50 border border-caramel-300 text-xs font-semibold text-cocoa-900 focus:outline-none focus:border-caramel-600 dark:bg-[#2C2421] dark:text-stone-100 dark:border-white/20"
              >
                <option value="">(Tanpa Kategori / Bebas)</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Waktu Persiapan (Lead Time)
            </label>
            <select
              value={leadTime}
              onChange={(e) => {
                const nextLeadTime = Number(e.target.value);
                setLeadTime(nextLeadTime);
                setAvailabilityMode((current) => current === "unavailable" || current === "preorder"
                  ? current
                  : nextLeadTime > 0 ? "made_to_order" : "ready");
              }}
              className="w-full px-3 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/20 text-xs font-semibold text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
            >
              <option value={0}>H-0 (Ready Stock Hari Ini)</option>
              <option value={1}>H-1 (Butuh 1 Hari)</option>
              <option value={2}>H-2 (Butuh 2 Hari - Standar)</option>
              <option value={3}>H-3 (Butuh 3 Hari - Custom / Pre-Order)</option>
            </select>
          </div>
        </div>

        {/* Description with AI Suggestion Button */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Deskripsi &amp; Keunggulan Produk
            </label>
            {images.some((img) => img.status === "success" && img.storagePath?.startsWith("stores/")) && (
              <button
                type="button"
                onClick={requestAiAssistant}
                disabled={aiLoading}
                title="Foto produk dan nama kategori toko akan dikirim ke Google Gemini untuk saran. Periksa hasilnya sebelum disimpan."
                aria-label="Kirim foto produk dan nama kategori toko ke Google Gemini untuk saran deskripsi dan tag"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-caramel-700 hover:text-caramel-800 bg-caramel-50 px-2.5 py-1 rounded-full border border-caramel-200"
              >
                {aiLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                <span>Saran AI dari Foto</span>
              </button>
            )}
          </div>
          {images.some((img) => img.status === "success" && img.storagePath?.startsWith("stores/")) && (
            <p className="text-[10px] leading-4 text-cocoa-500 dark:text-stone-400">
              Saat diminta, foto produk dan nama kategori toko dikirim ke Google Gemini. Data pesanan tidak ikut dikirim.
            </p>
          )}
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan keunggulan produk, bahan/material, isi paket, dan manfaatnya..."
            className="w-full p-3 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
          />
        </div>

        {/* Tags / Key Notes */}
        <div className="space-y-1">
          <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
            Tag / Kata Kunci Produk (Pisahkan koma)
          </label>
          <input
            type="text"
            value={flavorNotesStr}
            onChange={(e) => setFlavorNotesStr(e.target.value)}
            placeholder="Contoh: Best Seller, Handmade, Bergaransi, Material Premium"
            className="w-full px-4 py-2.5 rounded-2xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-stone-100 focus:outline-none focus:border-caramel-600"
          />
        </div>

        {/* Dynamic Specs Key-Value */}
        <div className="space-y-2 pt-2 border-t border-caramel-100 dark:border-white/10">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Spesifikasi Produk (Opsional)
            </label>
            <button
              type="button"
              onClick={() => setSpecs((prev) => [...prev, { label: "", value: "" }])}
              className="text-xs font-semibold text-caramel-700 dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Spesifikasi</span>
            </button>
          </div>
          {specs.map((spec, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={spec.label}
                onChange={(e) =>
                  setSpecs((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                  )
                }
                placeholder="Label (cth: Bahan / Garansi)"
                className="w-1/3 px-3 py-2 rounded-xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-stone-100"
              />
              <input
                type="text"
                value={spec.value}
                onChange={(e) =>
                  setSpecs((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                  )
                }
                placeholder="Nilai (cth: Katun 100% / 1 Tahun)"
                className="flex-1 px-3 py-2 rounded-xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-stone-100"
              />
              <button
                type="button"
                onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                className="p-1.5 text-cocoa-400 hover:text-rose-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Variants */}
        <div className="space-y-2 pt-2 border-t border-caramel-100 dark:border-white/10">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-cocoa-800 dark:text-stone-200">
              Varian &amp; Harga (Opsional)
            </label>
            <button
              type="button"
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  { name: `Varian ${prev.length + 1}`, price: basePrice },
                ])
              }
              className="text-xs font-semibold text-caramel-700 dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Varian</span>
            </button>
          </div>

          <div className="space-y-2">
            {variants.map((v, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={v.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVariants((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                    );
                  }}
                  className="flex-1 px-3 py-2 rounded-xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs text-cocoa-900 dark:text-stone-100"
                  placeholder="Nama varian (cth: Standar / Size M / Paket Pro)"
                />
                {priceMode !== "quote" ? <input
                  type="number"
                  value={v.price}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setVariants((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, price: val } : item))
                    );
                    if (idx === 0 && basePrice === 0) setBasePrice(val);
                  }}
                  className="w-28 px-3 py-2 rounded-xl bg-vanilla-50 dark:bg-[#2C2421] border border-caramel-300 dark:border-white/15 text-xs font-semibold text-cocoa-900 dark:text-stone-100"
                  placeholder="Harga"
                /> : <span className="shrink-0 text-xs text-cocoa-500 dark:text-stone-400">Harga via WhatsApp</span>}
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="p-1.5 text-cocoa-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

        <ProductRequestFieldsEditor fields={requestFields} onChange={setRequestFields} basePrice={basePrice} pricingEnabled={priceMode !== "quote"} />
        </div>
          </div>
        </details>
      </div>
      )}

      {/* Action Buttons */}
      {activeStep === "photo" ? (
      <Button
        type="button"
        onClick={continueToProduct}
        className="min-h-14 w-full py-4 text-base"
      >
        <span>Lanjut ke info produk</span>
        <ChevronRight className="ml-1.5 h-5 w-5" aria-hidden="true" />
      </Button>
      ) : (
      <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
        <Button
          type="button"
          onClick={() => void handleSave()}
          isLoading={isSubmitting}
          className="min-h-14 w-full sm:flex-1 py-4 text-base"
        >
          <CheckCircle2 className="w-4 h-4 mr-1.5" />
          <span>{productId ? "Simpan perubahan" : "Simpan produk"}</span>
        </Button>

        {!productId && <Button
          type="button"
          variant="outline"
          onClick={() => void handleSaveDraft()}
          isLoading={isSubmitting}
          className="min-h-12 w-full sm:w-auto px-6 py-3.5"
        >
          <span>{productId ? "Simpan draft" : "Simpan Sebagai Draf"}</span>
        </Button>}
      </div>
      )}
    </div>
  );
}

