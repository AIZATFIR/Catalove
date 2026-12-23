"use client";

import type { ProductPriceMode } from "@/types/catalove";

const OPTIONS: Array<{ value: ProductPriceMode; label: string; hint: string }> = [
  { value: "fixed", label: "Harga tetap", hint: "Harga yang dibayar" },
  { value: "starting_at", label: "Mulai dari", hint: "Ada pilihan dengan harga berbeda" },
  { value: "quote", label: "Minta harga", hint: "Sepakati lewat chat" },
];

export function ProductPriceModeSelector({
  value,
  onChange,
}: {
  value: ProductPriceMode;
  onChange: (value: ProductPriceMode) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-cocoa-800 dark:text-stone-200">Cara menampilkan harga</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={`touch-target flex min-h-14 cursor-pointer items-center gap-2 border px-3 py-2 text-sm ${
              value === option.value
                ? "border-caramel-700 bg-caramel-50 text-cocoa-950 ring-1 ring-caramel-600 dark:border-[#D1A686] dark:bg-[#3A2C25] dark:text-white"
                : "border-caramel-200 bg-white text-cocoa-700 hover:border-caramel-400 dark:border-white/15 dark:bg-[#2C2421] dark:text-stone-200"
            }`}
          >
            <input
              type="radio"
              name="product-price-mode"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="accent-[#A66B42]"
            />
            <span className="min-w-0">
              <span className="block font-semibold leading-tight">{option.label}</span>
              <span className="block text-xs font-normal opacity-70">{option.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
