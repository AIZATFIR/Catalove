"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ProductRequestField } from "@/types/catalove";

const TYPES = [
  { type: "text", label: "Teks", fieldLabel: "Pertanyaan" },
  { type: "choice", label: "Pilihan", fieldLabel: "Pilih opsi" },
  { type: "date", label: "Tanggal", fieldLabel: "Tanggal" },
  { type: "note", label: "Catatan", fieldLabel: "Catatan" },
] as const;

export function ProductRequestFieldsEditor({
  fields,
  onChange,
}: {
  fields: ProductRequestField[];
  onChange: (fields: ProductRequestField[]) => void;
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
            <input
              value={(field.options || []).join(", ")}
              onChange={(event) => onChange(fields.map((item) => item.id === field.id ? { ...item, options: event.target.value.split(",").map((option) => option.trim()).filter(Boolean).slice(0, 12) } : item))}
              aria-label={`Pilihan untuk ${field.label}`}
              placeholder="Pilihan, pisahkan dengan koma"
              className="min-h-11 w-full rounded-lg border border-caramel-300 bg-white px-3 text-sm dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-100"
            />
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
