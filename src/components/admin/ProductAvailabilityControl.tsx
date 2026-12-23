"use client";

import {
  PRODUCT_AVAILABILITY_OPTIONS,
  type ProductAvailabilityMode,
} from "@/lib/admin/product-availability";

export function ProductAvailabilityControl({
  value,
  onChange,
}: {
  value: ProductAvailabilityMode;
  onChange: (value: ProductAvailabilityMode) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-cocoa-800 dark:text-stone-200">
        Ketersediaan produk
      </legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {PRODUCT_AVAILABILITY_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <label
              key={option.value}
              className={`flex min-h-16 cursor-pointer items-start gap-3 border px-3 py-3 transition-colors focus-within:ring-2 focus-within:ring-caramel-600 focus-within:ring-offset-2 dark:focus-within:ring-offset-[#211B19] ${
                selected
                  ? "border-cocoa-800 bg-vanilla-100 dark:border-stone-200 dark:bg-white/10"
                  : "border-caramel-200 bg-white hover:border-caramel-400 dark:border-white/15 dark:bg-[#2C2421]"
              }`}
            >
              <input
                type="radio"
                name="product-availability"
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="mt-1 h-4 w-4 accent-[#684638]"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-5 text-cocoa-950 dark:text-stone-100">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-xs leading-4 text-cocoa-600 dark:text-stone-400">
                  {option.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="text-xs leading-5 text-cocoa-600 dark:text-stone-400">
        Status ini tidak menghitung atau mengunci jumlah stok. Konfirmasi ketersediaan tetap dilakukan penjual.
      </p>
    </fieldset>
  );
}
