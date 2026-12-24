import assert from "node:assert/strict";
import {
  assignProductRequestFields,
  hasRequiredProductAnswers,
  sanitizeProductRequestFields,
  sanitizeProductRequestFieldsByProduct,
} from "../src/lib/product-request-fields";
import type { BusinessSettings, ProductRequestField } from "../src/types/catalove";
import { buildQuoteEstimateHandoffAnswers, estimateConfiguredQuote } from "../src/lib/quote-estimator";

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

const quoteFields = sanitizeProductRequestFields([
  {
    id: "material", type: "choice", label: "Bahan", required: true,
    options: ["Combed 24s", "Combed 30s"],
    option_surcharges: { "Combed 24s": 5000, "Combed 30s": 0, "Unknown": 900000000 },
  },
  {
    id: "qty", type: "quantity", label: "Jumlah", required: true,
    quantity_min: 24, quantity_max: 1000, quantity_unit: "pcs",
    quantity_price_tiers: [{ minimum_quantity: 100, price_per_unit: 65000 }, { minimum_quantity: 50, price_per_unit: 68000 }],
    deposit_percent: 50,
  },
]);
assert.deepEqual(quoteFields[0]?.option_surcharges, { "Combed 24s": 5000, "Combed 30s": 0 });
assert.deepEqual(quoteFields[1]?.quantity_price_tiers, [
  { minimum_quantity: 50, price_per_unit: 68000 },
  { minimum_quantity: 100, price_per_unit: 65000 },
]);
assert.equal(hasRequiredProductAnswers(quoteFields, { material: "Combed 24s", qty: "150" }), true);
assert.equal(hasRequiredProductAnswers(quoteFields, { material: "Combed 24s", qty: "1001" }), false);
assert.equal(hasRequiredProductAnswers(quoteFields, { material: "Combed 24s", qty: "1.5" }), false);

const quote = estimateConfiguredQuote(quoteFields, { material: "Combed 24s", qty: "150" }, 65000);
assert.deepEqual(quote, {
  configured: true,
  complete: true,
  quantity: 150,
  unitEstimate: 70000,
  totalEstimate: 10500000,
  depositEstimate: 5250000,
  selectedTierMinimum: 100,
  optionAddOns: [{ label: "Bahan: Combed 24s", amountPerUnit: 5000 }],
}, "seller rules calculate an explainable quantity x per-item estimate");
assert.deepEqual(
  buildQuoteEstimateHandoffAnswers(quote).map((answer) => ({ ...answer, value: answer.value.replace(/\s+/g, " ") })),
  [
    { label: "Rincian estimasi", value: "150 × Rp 70.000 = Rp 10.500.000" },
    { label: "Tambahan per item", value: "Bahan: Combed 24s (+Rp 5.000/item)" },
    { label: "Tier harga", value: "Harga jumlah besar mulai 100 item" },
  ],
  "WhatsApp handoff includes the same unit calculation, seller option add-on and selected tier shown to the buyer"
);
assert.equal(
  estimateConfiguredQuote(quoteFields, { material: "Combed 24s", qty: "" }, 65000).totalEstimate,
  null,
  "incomplete quote inputs do not show a made-up total"
);
assert.deepEqual(
  buildQuoteEstimateHandoffAnswers(estimateConfiguredQuote(quoteFields, { material: "Combed 24s", qty: "" }, 65000)),
  [],
  "incomplete quote inputs do not create a WhatsApp estimate breakdown"
);
assert.equal(
  estimateConfiguredQuote(quoteFields, { material: "Combed 30s", qty: "24" }, 65000).totalEstimate,
  1560000,
  "the base unit price applies below the first seller price tier"
);
const quoteSettings = assignProductRequestFields(base, "p-quote", quoteFields);
assert.equal(quoteSettings.product_quote_versions?.["p-quote"], 1, "first saved quote rules get a version");
assert.equal(
  assignProductRequestFields(quoteSettings, "p-quote", quoteFields).product_quote_versions?.["p-quote"],
  1,
  "saving unchanged rules does not bump the quote version"
);
assert.equal(
  assignProductRequestFields(quoteSettings, "p-quote", [...quoteFields, { id: "date2", type: "date", label: "Deadline", required: false }]).product_quote_versions?.["p-quote"],
  2,
  "a changed saved quote configuration advances its version"
);
const clearedQuoteSettings = assignProductRequestFields(quoteSettings, "p-quote", []);
assert.equal(clearedQuoteSettings.product_quote_versions?.["p-quote"], 2, "clearing rules preserves the previous version history");
assert.equal(
  assignProductRequestFields(clearedQuoteSettings, "p-quote", quoteFields).product_quote_versions?.["p-quote"],
  3,
  "re-adding rules never reuses an old version number"
);

console.log("✅ Product request field sanitization and required-answer checks passed");
