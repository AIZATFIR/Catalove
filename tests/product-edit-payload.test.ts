import assert from "node:assert/strict";
import {
  buildProductEditPayload,
  getProductFormFieldErrors,
  getProductImageCapacity,
  getProductOrderPathOptions,
  MAX_PRODUCT_IMAGES,
  parseProductLabels,
  PRODUCT_ORDER_PATH_OPTIONS,
  safeProductImageUrl,
  validateProductFormInput,
} from "../src/lib/admin/product-edit";
import {
  applyProductAvailabilityMode,
  getProductAvailabilityMode,
} from "../src/lib/admin/product-availability";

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
assert.equal(cleared.description, "Hampers untuk keluarga dan rekan kerja.");
const emptyOptionalFields = buildProductEditPayload({
  name: "Buket Bunga",
  tagline: "",
  badge: "",
  description: "   ",
  basePrice: 85000,
  compareAtPrice: "",
  specs: [],
});
assert.equal(emptyOptionalFields.description, "", "an empty description must stay empty instead of inventing product copy");
assert.deepEqual(parseProductLabels(""), [], "empty product labels must not create promotional claims");
assert.deepEqual(parseProductLabels(" Handmade, Custom, "), ["Handmade", "Custom"]);

assert.equal(PRODUCT_ORDER_PATH_OPTIONS.length, 4, "all 4 canonical order paths are exposed to create and edit forms");
assert.deepEqual(
  getProductOrderPathOptions(["whatsapp_direct", "cart_checkout"]).map((option) => option.value),
  ["whatsapp_direct", "cart_checkout"],
  "product form only offers the store's enabled order paths"
);
assert.deepEqual(
  getProductOrderPathOptions(["whatsapp_direct"], "quote").map((option) => option.value),
  ["whatsapp_direct", "inquiry_only"],
  "quote pricing adds its required inquiry handoff while preserving enabled store paths"
);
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
  { valid: false, error: "Harga minimal Rp1.000." }
);
assert.deepEqual(
  validateProductFormInput({ name: "Paket Hampers", basePrice: 50000, imageCount: 0 }),
  { valid: false, error: "Pilih minimal satu foto produk." }
);
assert.deepEqual(getProductImageCapacity(8, 4), { accepted: 2, rejected: 2, remaining: 2 });
assert.deepEqual(getProductImageCapacity(10, 1), { accepted: 0, rejected: 1, remaining: 0 });
assert.equal(safeProductImageUrl("https://images.example/item.jpg"), "https://images.example/item.jpg");
assert.equal(safeProductImageUrl("http://images.example/item.jpg"), null);
assert.equal(safeProductImageUrl("javascript:alert(1)"), null);
assert.deepEqual(
  validateProductFormInput({ name: "Paket Hampers", basePrice: 50000, imageCount: MAX_PRODUCT_IMAGES + 1 }),
  { valid: false, error: `Maksimal ${MAX_PRODUCT_IMAGES} foto per produk.` }
);
assert.deepEqual(
  validateProductFormInput({ name: "Paket Hampers", basePrice: 50000, imageCount: 1 }),
  { valid: true }
);
assert.deepEqual(
  getProductFormFieldErrors({ name: "  ", basePrice: 0, imageCount: 0 }),
  {
    name: "Nama produk wajib diisi.",
    price: "Harga minimal Rp1.000.",
    images: "Pilih minimal satu foto produk.",
  },
  "create and edit forms can associate common validation failures with their fields"
);

assert.equal(getProductAvailabilityMode(undefined, 0, "whatsapp_direct"), "ready");
const madeToOrder = applyProductAvailabilityMode({ leadTimeDays: 0, orderPath: "whatsapp_direct" }, "made_to_order");
assert.deepEqual(madeToOrder, { mode: "made_to_order", leadTimeDays: 1, orderPath: "whatsapp_direct" });
const preorder = applyProductAvailabilityMode(madeToOrder, "preorder");
assert.deepEqual(preorder, { mode: "preorder", leadTimeDays: 1, orderPath: "preorder_calendar" });
assert.equal(getProductAvailabilityMode(undefined, preorder.leadTimeDays, preorder.orderPath), "preorder");
assert.deepEqual(applyProductAvailabilityMode(preorder, "ready"), { mode: "ready", leadTimeDays: 0, orderPath: "whatsapp_direct" });
assert.deepEqual(applyProductAvailabilityMode(madeToOrder, "unavailable"), { ...madeToOrder, mode: "unavailable" });
assert.equal(getProductAvailabilityMode("unavailable", 1, "whatsapp_direct"), "unavailable", "manual unavailable status is distinct from hidden is_active state");

console.log("✅ Product edit payload preserves and clears optional catalog fields correctly");
