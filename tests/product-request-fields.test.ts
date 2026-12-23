import assert from "node:assert/strict";
import {
  assignProductRequestFields,
  hasRequiredProductAnswers,
  sanitizeProductRequestFields,
  sanitizeProductRequestFieldsByProduct,
} from "../src/lib/product-request-fields";
import type { BusinessSettings, ProductRequestField } from "../src/types/catalove";

const fields: ProductRequestField[] = [
  { id: "size", type: "choice", label: "Ukuran", required: true, options: ["S", "M"] },
  { id: "date", type: "date", label: "Tanggal acara", required: true },
  { id: "note", type: "note", label: "Tulisan kartu", required: false },
];

assert.deepEqual(sanitizeProductRequestFields(fields), fields);
assert.deepEqual(
  sanitizeProductRequestFields([
    { id: "bad", type: "script", label: "<b>Ukuran</b>", required: true },
    { id: "ok", type: "choice", label: " Warna ", required: true, options: [" Merah ", "", "Biru"] },
  ]),
  [{ id: "ok", type: "choice", label: "Warna", required: true, options: ["Merah", "Biru"] }],
  "unsupported fields are discarded and choice options are trimmed"
);
assert.deepEqual(
  sanitizeProductRequestFieldsByProduct({
    p1: fields,
    "": fields,
    p2: [{ id: "bad", type: "unsupported", label: "Invalid", required: true }],
  }),
  { p1: fields },
  "tenant settings keep valid product maps and drop invalid or empty entries"
);
assert.equal(
  sanitizeProductRequestFields(Array.from({ length: 12 }, (_, index) => ({
    id: `q${index}`, type: "text", label: `Pertanyaan ${index}`, required: false,
  }))).length,
  8,
  "each product is limited to eight prompts"
);

const base = {
  workflow_mode: "whatsapp_direct",
  product_order_paths: { p1: "preorder_calendar" },
  product_request_fields: { p2: [{ id: "old", type: "text", label: "Ukuran lama", required: false }] },
} as unknown as BusinessSettings;
assert.deepEqual(
  assignProductRequestFields(base, "p1", fields).product_request_fields,
  { p1: fields, p2: base.product_request_fields?.p2 },
  "request fields are stored independently per product without changing other settings"
);
assert.deepEqual(
  assignProductRequestFields(base, "p1", []).product_request_fields,
  base.product_request_fields,
  "clearing one product's questions does not remove other products' questions"
);

assert.equal(hasRequiredProductAnswers(fields, { size: "M", date: "2027-01-12" }), true);
assert.equal(hasRequiredProductAnswers(fields, { size: "", date: "2027-01-12" }), false);
assert.equal(hasRequiredProductAnswers(fields, { size: "XL", date: "2027-01-12" }), false);
assert.equal(hasRequiredProductAnswers(fields, { size: "M", date: "" }), false);
assert.equal(hasRequiredProductAnswers(fields, { size: "M", date: "2027-02-30" }), false);

console.log("✅ Product request field sanitization and required-answer checks passed");
