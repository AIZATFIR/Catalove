"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ProductRequestField } from "@/types/catalove";

const TYPES = [
  { type: "text", label: "Teks", fieldLabel: "Pertanyaan" },
  { type: "choice", label: "Pilihan", fieldLabel: "Pilih opsi" },
  { type: "date", label: "Tanggal", fieldLabel: "Tanggal" },
  { type: "note", label: "Catatan", fieldLabel: "Catatan" },
  { type: "quantity", label: "Jumlah", fieldLabel: "Jumlah pesanan" },
] as const;

export function ProductRequestFieldsEditor({
  fields,
  onChange,
  basePrice = 0,
  pricingEnabled = true,
}: {
  fields: ProductRequestField[];
  onChange: (fields: ProductRequestField[]) => void;
  basePrice?: number;
  pricingEnabled?: boolean;
}) {
  return (
    <section className="space-y-3 border-t border-caramel-100 pt-3 dark:border-white/10" aria-label="Pertanyaan pembeli">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-cocoa-900 dark:text-stone-100">Yang perlu ditanyakan</h3>
          <p className="text-xs text-cocoa-600 dark:text-stone-400">Jawaban pembeli masuk ke draft WhatsApp saja.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {TYPES.map(({ type, label, fieldLabel }) => (
            <button
              key={type}
              type="button"
              disabled={fields.length >= 8}
              onClick={() => onChange([...fields, {
                id: crypto.randomUUID(),
                type,
                label: fieldLabel,
                required: type !== "note",
                ...(type === "choice" ? { options: ["Opsi 1", "Opsi 2"] } : {}),
                ...(type === "quantity" ? { quantity_min: 1, quantity_max: 1000, quantity_unit: "pcs", quantity_price_tiers: [] } : {}),
              }])}
              className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-caramel-300 px-3 text-xs font-semibold text-cocoa-800 disabled:opacity-40 dark:border-white/15 dark:text-stone-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>
      {fields.map((field, index) => (
        <div key={field.id} className="space-y-2 rounded-xl border border-caramel-200 p-3 dark:border-white/10">
          <div className="flex items-center gap-2">
            <input
              value={field.label}
              onChange={(event) => onChange(fields.map((item) => item.id === field.id ? { ...item, label: event.target.value } : item))}
              aria-label={`Pertanyaan pembeli ${index + 1}`}
              maxLength={60}
              placeholder="Contoh: Ukuran atau tanggal acara"
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-caramel-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
            />
            <button
              type="button"
              onClick={() => onChange(fields.filter((item) => item.id !== field.id))}
              aria-label={`Hapus pertanyaan ${field.label || index + 1}`}
              className="touch-target rounded-lg p-2 text-rose-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {field.type === "choice" && (
            <div className="space-y-2">
              <input
                value={(field.options || []).join(", ")}
                onChange={(event) => onChange(fields.map((item) => {
                  if (item.id !== field.id) return item;
                  const options = [...new Set(event.target.value.split(",").map((option) => option.trim()).filter(Boolean))].slice(0, 12);
                  const previous = item.option_surcharges || {};
                  return {
                    ...item,
                    options,
                    option_surcharges: Object.fromEntries(options.map((option) => [option, previous[option] || 0])),
                  };
                }))}
                aria-label={`Pilihan untuk ${field.label}`}
                placeholder="Pilihan, pisahkan dengan koma"
                className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
              />
              {pricingEnabled && <p className="text-xs text-cocoa-600 dark:text-stone-400">Tambahan harga per item. Isi 0 kalau tidak ada.</p>}
              {pricingEnabled && (field.options || []).map((option) => (
                <label key={option} className="grid grid-cols-[minmax(0,1fr)_8rem] items-center gap-3 text-sm">
                  <span className="truncate">{option}</span>
                  <input
                    type="number"
                    min={0}
                    max={100000000}
                    step={1000}
                    value={field.option_surcharges?.[option] ?? 0}
                    onChange={(event) => {
                      const parsed = Number(event.target.value);
                      const amount = Number.isSafeInteger(parsed) ? Math.max(0, Math.min(100000000, parsed)) : 0;
                      onChange(fields.map((item) => item.id === field.id
                        ? { ...item, option_surcharges: { ...(item.option_surcharges || {}), [option]: amount } }
                        : item));
                    }}
                    aria-label={`Tambahan harga untuk ${option} dalam rupiah`}
                    className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-3 text-right text-sm tabular-nums dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
                  />
                </label>
              ))}
            </div>
          )}
          {field.type === "quantity" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <label className="space-y-1 text-xs text-cocoa-700 dark:text-stone-300">
                <span>Minimal</span>
                <input
                  type="number" min={1} max={100000} value={field.quantity_min ?? 1}
                  onChange={(event) => {
                    const min = Math.max(1, Math.min(100000, Number(event.target.value) || 1));
                    onChange(fields.map((item) => item.id === field.id ? { ...item, quantity_min: min, quantity_max: Math.max(min, item.quantity_max ?? 1000) } : item));
                  }}
                  className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-2 text-sm dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
                />
              </label>
              <label className="space-y-1 text-xs text-cocoa-700 dark:text-stone-300">
                <span>Maksimal</span>
                <input
                  type="number" min={field.quantity_min ?? 1} max={100000} value={field.quantity_max ?? 1000}
                  onChange={(event) => {
                    const max = Math.max(field.quantity_min ?? 1, Math.min(100000, Number(event.target.value) || 1000));
                    onChange(fields.map((item) => item.id === field.id ? { ...item, quantity_max: max } : item));
                  }}
                  className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-2 text-sm dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
                />
              </label>
              <label className="space-y-1 text-xs text-cocoa-700 dark:text-stone-300">
                <span>Satuan</span>
                <input
                  value={field.quantity_unit ?? "pcs"} maxLength={16}
                  onChange={(event) => onChange(fields.map((item) => item.id === field.id ? { ...item, quantity_unit: event.target.value.slice(0, 16) } : item))}
                  aria-label="Satuan jumlah"
                  className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-2 text-sm dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
                />
              </label>
              {pricingEnabled && <label className="space-y-1 text-xs text-cocoa-700 dark:text-stone-300">
                <span>DP (%) opsional</span>
                <input
                  type="number" min={0} max={100} value={field.deposit_percent ?? 0}
                  onChange={(event) => {
                    const value = Math.max(0, Math.min(100, Number(event.target.value) || 0));
                    onChange(fields.map((item) => {
                      if (item.id !== field.id) return item;
                      const next = { ...item };
                      if (value === 0) delete next.deposit_percent;
                      else next.deposit_percent = value;
                      return next;
                    }));
                  }}
                  aria-label="Persentase uang muka perkiraan"
                  className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-2 text-sm dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
                />
              </label>}
              </div>
              {pricingEnabled && <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-cocoa-700 dark:text-stone-300">Harga per item saat jumlah tertentu tercapai</p>
                  <button
                    type="button"
                    disabled={(field.quantity_price_tiers || []).length >= 12 || basePrice < 1000}
                    onClick={() => onChange(fields.map((item) => item.id === field.id
                      ? { ...item, quantity_price_tiers: [...(item.quantity_price_tiers || []), { minimum_quantity: Math.min(item.quantity_max ?? 1000, (item.quantity_min ?? 1) * 2), price_per_unit: basePrice }].slice(0, 12) }
                      : item))}
                    className="touch-target inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />Tambah tier
                  </button>
                </div>
                {basePrice < 1000 && <p className="text-xs text-cocoa-600 dark:text-stone-400">Isi harga dasar produk sebelum menambahkan tier.</p>}
                {(field.quantity_price_tiers || []).map((tier, tierIndex) => (
                  <div key={`${field.id}-tier-${tierIndex}`} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                    <label className="space-y-1 text-xs text-cocoa-700 dark:text-stone-300">
                      <span>Mulai jumlah</span>
                      <input
                        type="number" min={field.quantity_min ?? 1} max={field.quantity_max ?? 1000}
                        value={tier.minimum_quantity}
                        onChange={(event) => {
                          const minimum_quantity = Math.max(field.quantity_min ?? 1, Math.min(field.quantity_max ?? 1000, Number(event.target.value) || 1));
                          const tiers = (field.quantity_price_tiers || []).map((item, index) => index === tierIndex ? { ...item, minimum_quantity } : item);
                          onChange(fields.map((item) => item.id === field.id ? { ...item, quantity_price_tiers: tiers } : item));
                        }}
                        className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
                      />
                    </label>
                    <label className="space-y-1 text-xs text-cocoa-700 dark:text-stone-300">
                      <span>Harga / item (Rp)</span>
                      <input
                        type="number" min={1000} max={100000000} step={1000} value={tier.price_per_unit}
                        onChange={(event) => {
                          const price_per_unit = Math.max(1000, Math.min(100000000, Number(event.target.value) || 1000));
                          const tiers = (field.quantity_price_tiers || []).map((item, index) => index === tierIndex ? { ...item, price_per_unit } : item);
                          onChange(fields.map((item) => item.id === field.id ? { ...item, quantity_price_tiers: tiers } : item));
                        }}
                        className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => onChange(fields.map((item) => item.id === field.id
                        ? { ...item, quantity_price_tiers: (item.quantity_price_tiers || []).filter((_, index) => index !== tierIndex) }
                        : item))}
                      aria-label={`Hapus tier harga ${tierIndex + 1}`}
                      className="touch-target mb-0.5 p-2 text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>}
            </div>
          )}
          {field.type !== "note" && (
            <label className="inline-flex min-h-10 items-center gap-2 text-sm text-cocoa-800 dark:text-stone-200">
              <input
                type="checkbox"
                checked={field.required}
                onChange={(event) => onChange(fields.map((item) => item.id === field.id ? { ...item, required: event.target.checked } : item))}
                className="h-4 w-4 accent-caramel-700"
              />
              Wajib diisi sebelum lanjut
            </label>
          )}
        </div>
      ))}
    </section>
  );
}
