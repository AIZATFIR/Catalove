"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Plus, Trash2, UploadCloud, X, Loader2, Sparkles, AlertCircle, FileSpreadsheet, Download } from "lucide-react";
import { cakeService } from "@/lib/services/cake-service";
import type { Category } from "@/types/bakery";
import { ProductImage } from "@/components/storefront/ProductImage";
import { MotionIcon } from "@/components/ui/MotionIcon";
import { prepareCatalogImage } from "@/lib/prepare-catalog-image";
import { withStoreSlug } from "@/lib/store-routing";
import { discardUnattachedStoreImage } from "@/lib/services/store-media-client";
import { CATALOG_CSV_TEMPLATE, CATALOG_IMPORT_FIELDS, parseCatalogCsv, suggestCatalogImportMapping, type CatalogImportMapping } from "@/lib/admin/catalog-csv-import";
import { parseCatalogXlsx } from "@/lib/admin/catalog-xlsx-import";

type PhotoItem = {
  id: string;
  file?: File;
  previewUrl: string;
  uploadedUrl?: string;
  storagePath?: string;
  status: "pending" | "uploading" | "success" | "error";
  errorMsg?: string;
};

type BulkRow = {
  key: string;
  requestId: string;
  sourceRow?: number;
  importIssues?: string[];
  name: string;
  price: string;
  categoryId: string;
  leadTime: string;
  description: string;
  flavorNotes: string[];
  photos: PhotoItem[];
  photoRequired: boolean;
};

const makeRow = (): BulkRow => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  requestId: crypto.randomUUID(),
  name: "",
  price: "",
  categoryId: "",
  leadTime: "2",
  description: "",
  flavorNotes: [],
  photos: [],
  photoRequired: true,
});

export default function BulkProductsPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [rows, setRows] = useState<BulkRow[]>(() => [makeRow()]);
  const [pendingImport, setPendingImport] = useState<BulkRow[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [importingFile, setImportingFile] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);
  const [importHeaders, setImportHeaders] = useState<string[]>([]);
  const [importMapping, setImportMapping] = useState<CatalogImportMapping>({});
  const [feedback, setFeedback] = useState("");
  const [aiLoadingKey, setAiLoadingKey] = useState<string | null>(null);
  const objectUrls = useRef(new Set<string>());
  const importInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    cakeService.getCategories().then((cats) => {
      setCategories(cats);
    });
  }, []);

  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const handleQuickAddCategory = async () => {
    if (!newCatName.trim()) return;
    setCreatingCategory(true);
    try {
      const res = await fetch(withStoreSlug("/api/categories"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      const data = await res.json();
      if (data.success && data.category) {
        setCategories((prev) => [...prev, data.category]);
        setNewCatName("");
        setIsAddingNewCategory(false);
        setFeedback(`Kategori "${data.category.name}" berhasil dibuat.`);
      } else {
        setFeedback(data.error || "Gagal membuat kategori baru");
      }
    } catch {
      setFeedback("Gagal membuat kategori baru");
    } finally {
      setCreatingCategory(false);
    }
  };

  const updateRow = (key: string, changes: Partial<BulkRow>) => {
    setRows((current) => current.map((row) => row.key === key ? { ...row, ...changes } : row));
  };

  const toImportRows = (result: ReturnType<typeof parseCatalogCsv>) => {
    const valid = result.rows.map((item) => ({ ...item, issueList: [] as string[], rawPrice: String(item.price), rawLeadTime: String(item.leadTimeDays) }));
    const invalid = result.invalidRows.map((item) => ({ ...item, issueList: item.issues, rawPrice: item.price, rawLeadTime: item.leadTimeDays }));
    return [...valid, ...invalid].map((item): BulkRow => {
      const category = categories.find((candidate) => candidate.name.toLowerCase() === item.categoryName.toLowerCase());
      return {
        ...makeRow(),
        sourceRow: item.sourceRow,
        name: item.name,
        price: item.rawPrice,
        categoryId: category?.id ?? "",
        description: item.description,
        leadTime: item.rawLeadTime || "0",
        photoRequired: false,
        importIssues: item.issueList,
      };
    });
  };

  const pendingIssues = (row: BulkRow, allRows: BulkRow[]) => {
    const issues: string[] = [];
    if (row.name.trim().length < 3 || row.name.trim().length > 100) issues.push("Nama produk perlu 3–100 karakter.");
    const price = Number(row.price.replace(/\D/g, ""));
    if (!Number.isSafeInteger(price) || price < 1_000 || price > 999_999_999_999) issues.push("Harga perlu angka Rp1.000–Rp999.999.999.999.");
    const leadTime = Number(row.leadTime);
    if (!Number.isInteger(leadTime) || leadTime < 0 || leadTime > 30) issues.push("Waktu persiapan harus 0–30 hari.");
    const slug = row.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (slug && allRows.some((candidate) => candidate.key !== row.key && candidate.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") === slug)) {
      issues.push("Nama ini sama dengan produk lain setelah dijadikan slug. Ubah nama atau lewati salah satu.");
    }
    return issues;
  };

  const uploadSinglePhoto = async (rowKey: string, photoId: string, file: File): Promise<{ url: string; storagePath: string } | null> => {
    // Set status uploading
    setRows((current) =>
      current.map((row) =>
        row.key === rowKey
          ? {
              ...row,
              photos: row.photos.map((p) =>
                p.id === photoId ? { ...p, status: "uploading", errorMsg: undefined } : p
              ),
            }
          : row
      )
    );

    try {
      const formData = new FormData();
      formData.append("file", await prepareCatalogImage(file));

      const res = await fetch(withStoreSlug("/api/upload"), {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengunggah foto");
      }

      setRows((current) =>
        current.map((row) =>
          row.key === rowKey
            ? {
                ...row,
                photos: row.photos.map((p) =>
                  p.id === photoId
                    ? {
                        ...p,
                        status: "success",
                        uploadedUrl: data.url,
                        storagePath: data.storage_path,
                      }
                    : p
                ),
              }
            : row
        )
      );
      return { url: data.url, storagePath: data.storage_path };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal upload";
      setRows((current) =>
        current.map((row) =>
          row.key === rowKey
            ? {
                ...row,
                photos: row.photos.map((p) =>
                  p.id === photoId ? { ...p, status: "error", errorMsg: msg } : p
                ),
              }
            : row
        )
      );
      return null;
    }
  };

  const addPhotos = (key: string, files: FileList | null) => {
    if (!files) return;
    const selectedFiles = Array.from(files);
    const row = rows.find((item) => item.key === key);
    const remaining = Math.max(0, 10 - (row?.photos.length ?? 0));

    const newPhotoItems: PhotoItem[] = selectedFiles.slice(0, remaining).map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      objectUrls.current.add(previewUrl);
      const photoId = `photo-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
      return {
        id: photoId,
        file,
        previewUrl,
        status: "pending",
      };
    });

    setRows((current) =>
      current.map((r) =>
        r.key === key ? { ...r, photos: [...r.photos, ...newPhotoItems].slice(0, 10) } : r
      )
    );

    if (selectedFiles.length > remaining) {
      setFeedback("Maksimal 10 foto per produk. Foto sisanya tidak ditambahkan.");
    }
  };

  const removePhoto = (rowKey: string, photoId: string) => {
    const row = rows.find((item) => item.key === rowKey);
    const photo = row?.photos.find((p) => p.id === photoId);
    if (photo?.uploadedUrl) {
      void discardUnattachedStoreImage(photo.uploadedUrl).catch((error: unknown) => {
        setFeedback(error instanceof Error ? error.message : "Foto belum berhasil dihapus dari penyimpanan.");
      });
    }
    if (photo?.previewUrl) {
      URL.revokeObjectURL(photo.previewUrl);
      objectUrls.current.delete(photo.previewUrl);
    }
    setRows((current) =>
      current.map((r) =>
        r.key === rowKey ? { ...r, photos: r.photos.filter((p) => p.id !== photoId) } : r
      )
    );
  };

  const setCoverPhoto = (rowKey: string, photoId: string) => {
    setRows((current) =>
      current.map((r) => {
        if (r.key !== rowKey) return r;
        const target = r.photos.find((p) => p.id === photoId);
        if (!target) return r;
        return {
          ...r,
          photos: [target, ...r.photos.filter((p) => p.id !== photoId)],
        };
      })
    );
  };

  const removeRow = (key: string) => {
    const row = rows.find((item) => item.key === key);
    row?.photos.forEach((photo) => {
      if (photo.uploadedUrl) void discardUnattachedStoreImage(photo.uploadedUrl).catch(() => undefined);
      URL.revokeObjectURL(photo.previewUrl);
      objectUrls.current.delete(photo.previewUrl);
    });
    setRows((current) => current.filter((item) => item.key !== key));
  };

  const importCatalogFile = async (file: File | undefined) => {
    if (!file) return;
    const extension = file.name.toLowerCase().split(".").pop();
    if (extension !== "csv" && extension !== "xlsx") {
      setFeedback("Pilih file .csv atau .xlsx dari perangkat.");
      return;
    }
    if (file.size > 200 * 1024) {
      setFeedback("File terlalu besar. Maksimal 200 KB.");
      return;
    }
    setImportingFile(true);
    let result: ReturnType<typeof parseCatalogCsv>;
    try {
      result = extension === "xlsx"
        ? await parseCatalogXlsx(await file.arrayBuffer())
        : parseCatalogCsv(await file.text());
    } catch {
      setFeedback("File belum bisa dibaca. Coba simpan ulang sebagai CSV UTF-8 atau workbook .xlsx biasa.");
      setImportingFile(false);
      return;
    }
    setImportingFile(false);
    setPendingImportFile(file);
    setImportHeaders(result.headers);
    setImportMapping(suggestCatalogImportMapping(result.headers));
    if (result.rows.length === 0 && result.invalidRows.length === 0) {
      setPendingImport([]);
      setFeedback(result.errors.join(" ") || "Tidak ada baris produk valid di file ini.");
      return;
    }

    const importedCount = result.rows.length + result.invalidRows.length;
    const hasExistingRows = rows.some((row) => row.name.trim() || row.price.trim() || row.description.trim() || row.photos.length);
    if (hasExistingRows && !window.confirm(`Tinjau ${importedCount} baris dari ${extension.toUpperCase()}? Baris yang sudah diisi tetap ada.`)) return;

    const mappedRows = toImportRows(result);
    setPendingImport(mappedRows);
    const unknownCategory = result.rows.some((item) => item.categoryName && !categories.some((category) => category.name.toLowerCase() === item.categoryName.toLowerCase()));
    const hasPhotoColumn = result.headers.some((header) => /^(foto|photo|image|gambar)/i.test(header.trim()));
    setFeedback([
      `${result.rows.length} produk valid, ${result.invalidRows.length} perlu diperbaiki atau dilewati.`,
      result.errors.filter((message) => !/^Baris \d+:/.test(message)).join(" "),
      unknownCategory ? "Kategori yang belum ada dibiarkan kosong." : "",
      hasPhotoColumn ? "Kolom foto dari file tidak diimpor. Tambahkan foto di daftar produk sebelum menyimpan." : "",
    ].filter(Boolean).join(" "));
  };

  const applyImportMapping = async () => {
    if (!pendingImportFile) return;
    setImportingFile(true);
    try {
      const extension = pendingImportFile.name.toLowerCase().split(".").pop();
      const result = extension === "xlsx"
        ? await parseCatalogXlsx(await pendingImportFile.arrayBuffer(), importMapping)
        : parseCatalogCsv(await pendingImportFile.text(), importMapping);
      const mappedRows = toImportRows(result);
      setPendingImport(mappedRows);
      const hasPhotoColumn = result.headers.some((header) => /^(foto|photo|image|gambar)/i.test(header.trim()));
      setFeedback(mappedRows.length
        ? `${result.rows.length} produk valid, ${result.invalidRows.length} perlu diperbaiki atau dilewati.${hasPhotoColumn ? " Kolom foto tidak diimpor; tambahkan foto setelahnya." : ""}`
        : result.errors.join(" ") || "Tidak ada baris produk valid dengan pemetaan ini.");
    } catch {
      setFeedback("Pemetaan belum berhasil dibaca. Pilih ulang file CSV atau XLSX.");
    } finally {
      setImportingFile(false);
    }
  };

  const requestAiSuggestions = async (rowKey: string) => {
    const row = rows.find((r) => r.key === rowKey);
    setAiLoadingKey(rowKey);
    setFeedback("");

    try {
      let firstUploaded = row?.photos.find((p) => p.status === "success" && p.storagePath?.startsWith("stores/"));
      if (!firstUploaded) {
        const localPhoto = row?.photos.find((p) => p.file && p.status !== "uploading");
        if (localPhoto?.file) {
          const uploaded = await uploadSinglePhoto(rowKey, localPhoto.id, localPhoto.file);
          if (uploaded) firstUploaded = { ...localPhoto, ...uploaded, status: "success" };
        }
      }

      if (!firstUploaded?.storagePath) {
        setFeedback("Pilih foto produk dulu sebelum meminta saran AI.");
        return;
      }
      const res = await fetch(withStoreSlug("/api/ai/organize"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: firstUploaded.storagePath }),
      });

      const data = await res.json();

      if (!data.available) {
        setFeedback(data.message || "Saran AI belum tersedia.");
        return;
      }

      if (data.suggestions) {
        updateRow(rowKey, {
          description: data.suggestions.draft_description || row?.description,
          flavorNotes: data.suggestions.flavor_notes || row?.flavorNotes,
        });
        setFeedback(`Saran dan deskripsi diterapkan untuk produk ${rows.findIndex(r => r.key === rowKey) + 1}. Kamu tetap bisa mengubahnya.`);
      }
    } catch {
      setFeedback("Kendala saat menghubungi layanan AI. Deskripsi bisa diisi secara manual.");
    } finally {
      setAiLoadingKey(null);
    }
  };

  const saveRows = async () => {
    const filled = rows.filter((row) => row.name.trim() || row.price.trim());
    if (!filled.length) {
      setFeedback("Isi nama dan harga untuk minimal satu produk.");
      return;
    }
    if (filled.some((row) => !row.name.trim() || Number(row.price) < 1000)) {
      setFeedback("Setiap baris perlu nama dan harga minimal Rp1.000.");
      return;
    }
    if (filled.some((row) => row.photoRequired && row.photos.length === 0)) {
      setFeedback("Pilih minimal satu foto untuk setiap produk yang ditambahkan manual.");
      return;
    }

    // Check if any photo is still uploading or has error
    const anyUploading = filled.some((row) => row.photos.some((p) => p.status === "uploading"));
    if (anyUploading) {
      setFeedback("Harap tunggu beberapa saat hingga seluruh foto selesai diunggah.");
      return;
    }

    const anyError = filled.some((row) => row.photos.some((p) => p.status === "error"));
    if (anyError) {
      setFeedback("Ada foto yang gagal diunggah. Ketuk 'Coba lagi' pada foto bermasalah.");
      return;
    }

    setSaving(true);
    setFeedback("");

    try {
      for (const row of filled) {
        const readyPhotos: PhotoItem[] = [];
        for (const photo of row.photos) {
          if (photo.uploadedUrl || photo.storagePath?.startsWith("stores/")) {
            readyPhotos.push(photo);
            continue;
          }
          if (!photo.file) continue;
          const uploaded = await uploadSinglePhoto(row.key, photo.id, photo.file);
          if (!uploaded) throw new Error(`Foto untuk ${row.name.trim()} belum berhasil diunggah. Perbaiki lalu simpan lagi.`);
          readyPhotos.push({ ...photo, ...uploaded, status: "success" });
        }
        await cakeService.createProduct({
          name: row.name.trim(),
          category_id: row.categoryId,
          description: row.description.trim(),
          flavor_notes: row.flavorNotes,
          specs: [],
          base_price: Number(row.price),
          minimum_lead_time_days: Number(row.leadTime),
          is_active: true,
          is_featured: false,
          variants: [],
          images: readyPhotos.map((p, index) => ({
            storage_path: p.uploadedUrl || p.storagePath || p.previewUrl,
            alt_text: `${row.name.trim()} foto ${index + 1}`,
            is_primary: index === 0,
            display_order: index + 1,
          })),
        }, undefined, row.requestId);
      }

      setFeedback(`${filled.length} produk berhasil ditambahkan ke katalog.`);
      window.setTimeout(() => router.push("/admin/products"), 900);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Produk belum tersimpan. Periksa data lalu coba lagi.";
      setFeedback(msg);
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-12">
      <header className="flex items-start gap-4 border-b border-caramel-200 pb-6 dark:border-white/10">
        <Link href="/admin/products" aria-label="Kembali ke katalog" className="touch-target inline-flex items-center justify-center border border-caramel-300 text-cocoa-800 hover:bg-vanilla-100 dark:border-white/20 dark:text-stone-200 dark:hover:bg-stone-900">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="font-serif text-2xl font-medium text-cocoa-950 sm:text-3xl dark:text-white">Tambah banyak produk</h1>
          <p className="mt-2 max-w-xl text-sm text-cocoa-600 dark:text-stone-300">
            Satu baris untuk satu produk. Isi nama, harga, dan kategori, lalu pilih foto dari galeri perangkat.
          </p>
        </div>
      </header>

      <aside className="border-l-2 border-caramel-500 bg-vanilla-100 px-4 py-3 text-sm leading-6 text-cocoa-700 dark:bg-stone-900 dark:border-[#C88A42] dark:text-stone-300">
        <strong className="font-semibold text-cocoa-900 dark:text-white">Mulai cepat:</strong> isi satu produk atau impor CSV/Excel. Data dibaca di browser; foto bisa ditambahkan sebelum produk disimpan.
      </aside>

      <section className="flex flex-col gap-3 border-b border-caramel-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10" aria-label="Impor produk dari spreadsheet">
        <input
          ref={importInput}
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          aria-label="Pilih file CSV atau XLSX produk"
          onChange={(event) => {
            const input = event.currentTarget;
            void importCatalogFile(input.files?.[0]).finally(() => { input.value = ""; });
          }}
        />
        <button type="button" disabled={importingFile} onClick={() => importInput.current?.click()} className="touch-target inline-flex min-h-12 items-center justify-center gap-2 border border-caramel-400 bg-white px-5 text-sm font-semibold text-cocoa-900 hover:bg-vanilla-50 disabled:opacity-60 dark:border-white/20 dark:bg-stone-900 dark:text-white dark:hover:bg-stone-800">
          {importingFile ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <FileSpreadsheet size={18} aria-hidden="true" />}
          {importingFile ? "Membaca file…" : "Impor CSV atau Excel"}
        </button>
        <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(CATALOG_CSV_TEMPLATE)}`} download="template-katalog-catalove.csv" className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-medium text-cocoa-700 underline underline-offset-4 hover:text-cocoa-950 dark:text-stone-300 dark:hover:text-white">
          <Download size={16} aria-hidden="true" />
          Unduh format CSV
        </a>
      </section>

      {feedback && (
        <div role="alert" className="border-l-2 border-caramel-600 bg-white p-4 text-sm text-cocoa-900 shadow-sm dark:bg-stone-900 dark:text-stone-200 flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback("")} className="text-cocoa-400 hover:text-cocoa-600"><X size={16} /></button>
        </div>
      )}

      {pendingImport && (
        <section aria-labelledby="import-preview-title" className="border border-caramel-300 bg-white p-4 dark:border-white/15 dark:bg-stone-900 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="import-preview-title" className="text-base font-semibold text-cocoa-950 dark:text-white">
                Tinjau {pendingImport.length} produk
              </h2>
              <p className="mt-1 text-sm text-cocoa-600 dark:text-stone-300">
                Belum masuk ke daftar. Cek nama dan harga, lalu tambahkan kalau sudah benar.
              </p>
            </div>
            <button type="button" onClick={() => setPendingImport(null)} className="min-h-11 px-3 text-sm font-medium text-cocoa-700 underline underline-offset-4 dark:text-stone-300">
              Batal
            </button>
          </div>
          {importHeaders.length > 0 && (
            <div className="mt-4 border-y border-caramel-100 py-4 dark:border-white/10">
              <h3 className="text-sm font-semibold text-cocoa-900 dark:text-white">Cocokkan kolom file</h3>
              <p className="mt-1 text-xs text-cocoa-600 dark:text-stone-400">Catalove menebak dari judul kolom. Ubah jika nama atau harga belum cocok.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {CATALOG_IMPORT_FIELDS.map(({ field, label, required }) => (
                  <label key={field} className="block text-xs font-medium text-cocoa-700 dark:text-stone-200">
                    {label}{required ? " *" : ""}
                    <select
                      value={importMapping[field] ?? ""}
                      onChange={(event) => setImportMapping((current) => ({ ...current, [field]: event.target.value }))}
                      className="mt-1 min-h-11 w-full border border-caramel-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-stone-900"
                    >
                      <option value="">Tidak diimpor</option>
                      {importHeaders.map((header, index) => <option key={`${header}-${index}`} value={header}>{header || `Kolom ${index + 1}`}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <button type="button" disabled={importingFile} onClick={() => void applyImportMapping()} className="mt-3 min-h-11 border border-caramel-400 px-4 text-sm font-semibold text-cocoa-900 disabled:opacity-60 dark:border-white/20 dark:text-white">
                {importingFile ? "Membaca file…" : "Terapkan pemetaan"}
              </button>
            </div>
          )}
          <div className="mt-4 space-y-3">
            {pendingImport.map((row, index) => {
              const issues = pendingIssues(row, pendingImport);
              return (
                <div key={row.key} className={`border p-3 ${issues.length ? "border-rose-300 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/20" : "border-caramel-100 dark:border-white/10"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-cocoa-600 dark:text-stone-400">{row.sourceRow ? `Baris file ${row.sourceRow}` : `Produk ${index + 1}`}</p>
                    <button type="button" onClick={() => setPendingImport((current) => current?.filter((item) => item.key !== row.key) ?? null)} className="min-h-9 px-2 text-xs font-semibold text-cocoa-600 underline dark:text-stone-300">Lewati baris</button>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_10rem_9rem]">
                    <label className="text-xs font-medium">Nama produk<input value={row.name} onChange={(event) => setPendingImport((current) => current?.map((item) => item.key === row.key ? { ...item, name: event.target.value } : item) ?? null)} className="mt-1 min-h-10 w-full border border-caramel-200 bg-white px-3 text-sm dark:border-white/15 dark:bg-stone-950" /></label>
                    <label className="text-xs font-medium">Harga (Rp)<input inputMode="numeric" value={row.price} onChange={(event) => setPendingImport((current) => current?.map((item) => item.key === row.key ? { ...item, price: event.target.value.replace(/\D/g, "") } : item) ?? null)} className="mt-1 min-h-10 w-full border border-caramel-200 bg-white px-3 text-sm tabular-nums dark:border-white/15 dark:bg-stone-950" /></label>
                    <label className="text-xs font-medium">Persiapan (hari)<input type="number" min={0} max={30} value={row.leadTime} onChange={(event) => setPendingImport((current) => current?.map((item) => item.key === row.key ? { ...item, leadTime: event.target.value } : item) ?? null)} className="mt-1 min-h-10 w-full border border-caramel-200 bg-white px-3 text-sm dark:border-white/15 dark:bg-stone-950" /></label>
                  </div>
                  {issues.length > 0 && <p className="mt-2 text-xs text-rose-800 dark:text-rose-300">{issues.join(" ")}</p>}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            disabled={pendingImport.length === 0 || pendingImport.some((row) => pendingIssues(row, pendingImport).length > 0)}
            onClick={() => {
              setRows((current) => [...current.filter((row) => row.name.trim() || row.price.trim() || row.description.trim() || row.photos.length), ...pendingImport]);
              setPendingImport(null);
              setFeedback(`${pendingImport.length} produk ditambahkan ke daftar. Tinjau detail dan tambahkan foto sebelum disimpan.`);
            }}
            className="mt-4 min-h-12 w-full border border-cocoa-900 bg-cocoa-900 px-4 text-sm font-semibold text-white hover:bg-cocoa-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto dark:border-stone-200 dark:bg-stone-100 dark:text-stone-950"
          >
            Tambahkan ke daftar
          </button>
        </section>
      )}

      {/* Quick Category Creator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-vanilla-100 dark:bg-stone-900 border border-caramel-300 dark:border-white/10 rounded-2xl">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-cocoa-800 dark:text-stone-200">Kategori:</span>
          <span className="text-xs text-cocoa-600 dark:text-stone-400 font-medium">
            {categories.length > 0 ? categories.map((c) => c.name).join(", ") : "Belum ada kategori"}
          </span>
        </div>
        {isAddingNewCategory ? (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Ketik nama kategori baru..."
              className="px-3 py-1.5 text-xs bg-white dark:bg-stone-800 border border-caramel-300 dark:border-white/20 rounded-xl text-cocoa-900 dark:text-white"
            />
            <button
              type="button"
              onClick={handleQuickAddCategory}
              disabled={creatingCategory || !newCatName.trim()}
              className="px-3 py-1.5 bg-caramel-600 hover:bg-caramel-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
            >
              {creatingCategory ? "..." : "Simpan"}
            </button>
            <button
              type="button"
              onClick={() => setIsAddingNewCategory(false)}
              className="text-xs text-cocoa-600 hover:text-cocoa-900 dark:text-stone-400"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsAddingNewCategory(true)}
            className="text-xs font-semibold text-caramel-700 hover:text-caramel-900 dark:text-amber-400"
          >
            + Buat Kategori Baru
          </button>
        )}
      </div>

      <div className="divide-y divide-caramel-200 border-y border-caramel-200 dark:divide-white/10 dark:border-white/10">
        {rows.map((row, index) => (
          <section key={row.key} className="grid gap-4 border-b border-caramel-100 py-6 xl:grid-cols-[3rem_minmax(14rem,1.5fr)_minmax(10rem,.9fr)_minmax(19rem,1.7fr)_12rem_auto] xl:items-end dark:border-white/5">
            <span className="text-xs font-semibold text-cocoa-500 dark:text-stone-400">Produk {index + 1}</span>

            <label className="block text-xs font-semibold text-cocoa-700 dark:text-stone-200">
              Nama produk
              <input
                disabled={saving}
                value={row.name}
                onChange={(event) => updateRow(row.key, { name: event.target.value })}
                placeholder="Contoh: Buket mawar"
                className="mt-1 w-full border-b border-caramel-300 bg-transparent px-0 py-2 text-sm text-cocoa-950 placeholder:text-cocoa-400 focus:border-caramel-700 focus:outline-none dark:border-white/20 dark:text-white dark:focus:border-[#C88A42]"
              />
            </label>

            <label className="block text-xs font-semibold text-cocoa-700 dark:text-stone-200">
              Harga (Rp)
              <input
                disabled={saving}
                inputMode="numeric"
                value={row.price}
                onChange={(event) => updateRow(row.key, { price: event.target.value.replace(/\D/g, "") })}
                placeholder="250000"
                className="mt-1 w-full border-b border-caramel-300 bg-transparent px-0 py-2 text-sm tabular-nums text-cocoa-950 placeholder:text-cocoa-400 focus:border-caramel-700 focus:outline-none dark:border-white/20 dark:text-white dark:focus:border-[#C88A42]"
              />
            </label>

            <div className="grid grid-cols-[1.5fr_1fr] gap-3">
              <label className="block text-xs font-semibold text-cocoa-700 dark:text-stone-200">
                Kategori
                <select
                  disabled={saving}
                  value={row.categoryId}
                  onChange={(event) => updateRow(row.key, { categoryId: event.target.value })}
                  className="mt-1 w-full border-b border-caramel-300 bg-transparent py-2 text-sm text-cocoa-950 focus:border-caramel-700 focus:outline-none dark:border-white/20 dark:text-white dark:bg-stone-900"
                >
                    <option value="" className="dark:bg-stone-900 dark:text-white">
                      (Tanpa Kategori)
                    </option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id} className="dark:bg-stone-900 dark:text-white">
                        {category.name}
                      </option>
                    ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-cocoa-700 dark:text-stone-200">
                Persiapan (hari)
                <input
                  disabled={saving}
                  type="number"
                  min={0}
                  max={30}
                  value={row.leadTime}
                  onChange={(event) => updateRow(row.key, { leadTime: event.target.value })}
                  className="mt-1 w-full border-b border-caramel-300 bg-transparent py-2 text-sm text-cocoa-950 focus:border-caramel-700 focus:outline-none dark:border-white/20 dark:text-white"
                />
              </label>
            </div>

            <label className="col-span-full block text-xs font-semibold text-cocoa-700 dark:text-stone-200">
              Detail produk <span className="font-normal text-cocoa-500 dark:text-stone-400">opsional</span>
              <textarea
                disabled={saving}
                rows={2}
                maxLength={4000}
                value={row.description}
                onChange={(event) => updateRow(row.key, { description: event.target.value })}
                placeholder="Bahan, ukuran, isi paket, atau informasi yang pembeli perlu tahu"
                className="mt-1 w-full resize-y border-b border-caramel-300 bg-transparent px-0 py-2 text-sm text-cocoa-950 placeholder:text-cocoa-400 focus:border-caramel-700 focus:outline-none dark:border-white/20 dark:text-white dark:focus:border-[#C88A42]"
              />
            </label>

            <div className="flex items-center gap-2">
              <label className={`touch-target flex-1 inline-flex items-center justify-center gap-2 border border-caramel-300 px-3 text-xs font-semibold text-cocoa-800 dark:border-white/20 dark:text-stone-200 ${saving ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-vanilla-100 dark:hover:bg-stone-900"}`}>
                <MotionIcon icon={UploadCloud} size={16} />
                <span>{row.photos.length ? `${row.photos.length}/10 foto` : "Pilih foto produk"}</span>
                <input
                  type="file"
                  disabled={saving}
                  accept="image/*"
                  multiple
                  onChange={(event) => {
                    addPhotos(row.key, event.target.files);
                    event.currentTarget.value = "";
                  }}
                  className="sr-only"
                  aria-label={`Pilih beberapa foto untuk ${row.name || `produk ${index + 1}`}`}
                />
              </label>

              {row.photos.length > 0 && (
                <button
                  type="button"
                  onClick={() => requestAiSuggestions(row.key)}
                  disabled={saving || aiLoadingKey === row.key}
                  title="Foto akan diproses Google Gemini untuk membuat saran. Periksa hasilnya sebelum disimpan."
                  aria-label="Kirim foto produk ke Google Gemini untuk saran deskripsi dan tag"
                  className="touch-target inline-flex items-center justify-center border border-caramel-300 px-2 text-caramel-800 hover:bg-caramel-100 dark:border-white/20 dark:text-caramel-400"
                >
                  {aiLoadingKey === row.key ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Sparkles size={16} />
                  )}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => removeRow(row.key)}
              disabled={saving}
              aria-label={`Hapus baris ${index + 1}`}
              className="touch-target inline-flex items-center justify-center text-cocoa-500 hover:text-rose-700 dark:text-stone-400 dark:hover:text-rose-400"
            >
              <Trash2 size={16} />
            </button>

            {/* Photo Preview Strip */}
            {row.photos.length > 0 && (
              <div className="col-span-full flex gap-3 overflow-x-auto pb-2 pt-1">
                {row.photos.map((photo, photoIndex) => (
                  <div key={photo.id} className="relative h-20 w-20 shrink-0 border border-caramel-300 bg-stone-100 dark:border-white/20">
                    <button
                      type="button"
                      onClick={() => setCoverPhoto(row.key, photo.id)}
                      disabled={saving}
                      title="Ketuk untuk jadikan foto sampul"
                      aria-label={`Jadikan foto ${photoIndex + 1} sebagai sampul`}
                      className="absolute inset-0"
                    >
                      <ProductImage
                        src={photo.uploadedUrl || photo.previewUrl}
                        alt={`${row.name || "Produk"}, foto ${photoIndex + 1}`}
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>

                    {/* Upload Status Overlay */}
                    {photo.status === "uploading" && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white text-[9px] gap-1 z-10">
                        <Loader2 size={14} className="animate-spin text-amber-300" />
                        <span>Unggah...</span>
                      </div>
                    )}

                    {photo.status === "error" && (
                      <div className="absolute inset-0 bg-rose-950/80 flex flex-col items-center justify-center text-white text-[9px] gap-1 p-1 z-10 text-center">
                        <AlertCircle size={14} className="text-rose-300" />
                        <button
                          type="button"
                          onClick={() => photo.file && uploadSinglePhoto(row.key, photo.id, photo.file)}
                          disabled={saving}
                          className="underline font-bold"
                        >
                          Coba lagi
                        </button>
                      </div>
                    )}

                    {/* Cover Badge */}
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-[#4D3040]/85 py-1 text-[9px] font-medium text-white z-10">
                      {photoIndex === 0 ? (
                        <>
                          <Check size={11} /> Sampul
                        </>
                      ) : (
                        `Foto ${photoIndex + 1}`
                      )}
                    </span>

                    {/* Remove Photo */}
                    <button
                      type="button"
                      onClick={() => removePhoto(row.key, photo.id)}
                      disabled={saving}
                      title="Hapus foto"
                      aria-label={`Hapus foto ${photoIndex + 1}`}
                      className="absolute right-0 top-0 inline-flex h-6 w-6 items-center justify-center bg-white/90 text-cocoa-900 shadow-sm z-20 hover:bg-white"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {row.photos.some((photo) => photo.status === "success" && photo.storagePath?.startsWith("stores/")) && (
              <p className="col-span-full text-[10px] text-cocoa-500 dark:text-stone-400">
                Jika meminta saran AI, foto terpilih dan nama kategori toko dikirim ke Google Gemini. Data pesanan tidak ikut dikirim.
              </p>
            )}
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setRows((current) => [...current, makeRow()])}
          disabled={saving}
          className="touch-target inline-flex items-center gap-2 border-b border-caramel-500 text-sm font-semibold text-cocoa-800 dark:text-stone-200"
        >
          <Plus size={16} /> Tambah produk
        </button>

        <button
          type="button"
          onClick={() => void saveRows()}
          disabled={saving}
          className="touch-target inline-flex items-center justify-center bg-caramel-700 px-6 text-sm font-semibold text-white hover:bg-caramel-800 disabled:opacity-50 dark:bg-[#C88A42] dark:hover:bg-[#A46726]"
        >
          {saving ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" />
              <span>Mengunggah foto & menyimpan...</span>
            </span>
          ) : (
            `Simpan ${rows.filter((row) => row.name.trim() || row.price.trim()).length} produk ke katalog`
          )}
        </button>
      </div>
    </div>
  );
}
