import assert from "node:assert/strict";
import { formatProductPrice, formatProductVariantPrice } from "../src/lib/utils/product-price";

assert.equal(formatProductPrice(undefined, 25000), "Rp 25.000", "legacy products retain their numeric price display");
assert.equal(formatProductPrice("fixed", 25000), "Rp 25.000");
assert.equal(formatProductPrice("starting_at", 25000), "Mulai dari Rp 25.000");
assert.equal(formatProductPrice("fixed", 25000, "Rp", true), "Mulai dari Rp 25.000", "products with variants explain that the shown amount is a starting price");
assert.equal(formatProductPrice("quote", 0), "Minta penawaran", "quote mode never renders a fake numeric amount");
assert.equal(formatProductVariantPrice("quote", 0), "Harga dibahas dengan penjual");
assert.equal(formatProductVariantPrice("fixed", 30000), "Rp 30.000");

console.log("✅ Product price modes render honest fixed, starting, and quote wording");
