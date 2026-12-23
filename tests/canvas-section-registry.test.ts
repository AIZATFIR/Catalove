import assert from "node:assert/strict";
import {
  ALL_CANVAS_SECTIONS,
  CANVAS_SECTION_IDS,
  CANVAS_SECTION_REGISTRY,
} from "../src/lib/canvas-section-registry";
import { getAllowedStorefrontSections } from "../src/lib/storefront-sections";

assert.equal(ALL_CANVAS_SECTIONS.length, CANVAS_SECTION_IDS.length);
assert.deepEqual(
  ALL_CANVAS_SECTIONS.map((section) => section.id).sort(),
  [...CANVAS_SECTION_IDS].sort(),
  "the editor add list and document validator share one section ID registry"
);
assert.equal(CANVAS_SECTION_REGISTRY.pricing.tenantAllowed, false);
assert.deepEqual(
  getAllowedStorefrontSections("/s/contoh", ALL_CANVAS_SECTIONS).map((section) => section.id),
  ALL_CANVAS_SECTIONS.filter((section) => section.tenantAllowed).map((section) => section.id),
  "seller catalogs cannot accidentally offer Catalove-only pricing sections"
);
assert.equal(
  getAllowedStorefrontSections("/", ALL_CANVAS_SECTIONS).length,
  ALL_CANVAS_SECTIONS.length,
  "platform pages can use all registered sections"
);

console.log("✅ Canvas registry keeps document IDs, add choices, and tenant rules aligned");
