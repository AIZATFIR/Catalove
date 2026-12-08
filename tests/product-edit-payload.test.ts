import assert from "node:assert/strict";
import {
  buildProductEditPayload,
  PRODUCT_ORDER_PATH_OPTIONS,
  validateProductFormInput,
} from "../src/lib/admin/product-edit";

const payload = buildProductEditPayload({
  name: "Hampers Lebaran",
  tagline: "Isi pilihan yang bisa disesuaikan",
  badge: "Preorder",
  description: "Hampers untuk keluarga dan rekan kerja.",
  basePrice: 125000,
  compareAtPrice: 150000,
  specs: [
    { label: "Isi", value: "Kue kering 3 toples" },
    { label: "Kemasan", value: "Kotak anyaman" },
  ],
});

assert.equal(payload.tagline, "Isi pilihan yang bisa disesuaikan");
assert.equal(payload.badge, "Preorder");
assert.equal(payload.compare_at_price, 150000);
assert.deepEqual(payload.specs, [
  { label: "Isi", value: "Kue kering 3 toples" },
  { label: "Kemasan", value: "Kotak anyaman" },
]);

const cleared = buildProductEditPayload({
  name: "Hampers Lebaran",
  tagline: "   ",
  badge: "",
  description: "Hampers untuk keluarga dan rekan kerja.",
  basePrice: 125000,
  compareAtPrice: "",
  specs: [{ label: "", value: "" }],
});

assert.equal(cleared.tagline, null, "clearing a tagline must clear the saved value");
assert.equal(cleared.badge, null, "clearing a badge must clear the saved value");
assert.equal(cleared.compare_at_price, null, "clearing a comparison price must clear the saved value");
assert.deepEqual(cleared.specs, [], "empty spec rows must not be persisted");

assert.equal(PRODUCT_ORDER_PATH_OPTIONS.length, 4, "all 4 canonical order paths are exposed to create and edit forms");
assert.deepEqual(
  validateProductFormInput({ name: "   ", basePrice: 25000, imageCount: 1 }),
  { valid: false, error: "Nama produk wajib diisi." }
);
assert.deepEqual(
  validateProductFormInput({ name: "A", basePrice: 25000, imageCount: 1 }),
  { valid: false, error: "Nama produk minimal 3 karakter." }
);
assert.deepEqual(
  validateProductFormInput({ name: "Paket Hampers", basePrice: 500, imageCount: 1 }),
  { valid: false, error: "Harga dasar minimal Rp1.000." }
);
assert.deepEqual(
  validateProductFormInput({ name: "Paket Hampers", basePrice: 50000, imageCount: 0 }),
  { valid: false, error: "Minimal harus ada 1 foto produk." }
);
assert.deepEqual(
  validateProductFormInput({ name: "Paket Hampers", basePrice: 50000, imageCount: 1 }),
  { valid: true }
);

console.log("✅ Product edit payload preserves and clears optional catalog fields correctly");
