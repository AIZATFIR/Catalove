import assert from "node:assert/strict";
import {
  assignProductOrderPath,
  getEnabledOrderPaths,
  getProductOrderPath,
  toggleEnabledOrderPath,
} from "../src/lib/order-paths";
import type { BusinessSettings } from "../src/types/catalove";
import { INDUSTRY_PRESETS, INITIAL_SETTINGS } from "../src/lib/data/universal-presets";

const legacy = { ...INITIAL_SETTINGS, workflow_mode: "preorder_calendar" as const };
assert.deepEqual(getEnabledOrderPaths(legacy), ["preorder_calendar"]);
assert.equal(getProductOrderPath(legacy, "legacy-product"), "preorder_calendar");

const multi = {
  ...legacy,
  enabled_order_paths: ["whatsapp_direct", "preorder_calendar", "whatsapp_direct", "bad"] as unknown as BusinessSettings["enabled_order_paths"],
  product_order_paths: { cake: "whatsapp_direct" as const },
};
assert.deepEqual(getEnabledOrderPaths(multi), ["whatsapp_direct", "preorder_calendar"]);
assert.equal(getProductOrderPath(multi, "cake"), "whatsapp_direct");
assert.equal(getProductOrderPath(multi, "old-product"), "preorder_calendar");

const enabled = toggleEnabledOrderPath(legacy, "inquiry_only");
assert.deepEqual(getEnabledOrderPaths(enabled), ["preorder_calendar", "inquiry_only"]);
assert.equal(enabled.workflow_mode, "preorder_calendar", "legacy primary stays stable when adding an option");
const primaryRemoved = toggleEnabledOrderPath(enabled, "preorder_calendar");
assert.deepEqual(getEnabledOrderPaths(primaryRemoved), ["inquiry_only"]);
assert.equal(primaryRemoved.workflow_mode, "inquiry_only", "removing primary selects a remaining path");
assert.deepEqual(getEnabledOrderPaths(toggleEnabledOrderPath(primaryRemoved, "inquiry_only")), ["inquiry_only"], "the last path cannot be disabled");

const assigned = assignProductOrderPath(legacy, "made-to-order", "inquiry_only");
assert.equal(getProductOrderPath(assigned, "made-to-order"), "inquiry_only");
assert.deepEqual(getEnabledOrderPaths(assigned), ["preorder_calendar", "inquiry_only"]);
assert.equal(assigned.workflow_mode, "preorder_calendar");

for (const preset of Object.values(INDUSTRY_PRESETS)) {
  const suggestedPaths = preset.settings.enabled_order_paths ?? [];
  assert.ok(suggestedPaths?.includes("whatsapp_direct"), `${preset.preset} keeps WhatsApp as a supported buyer route`);
  assert.ok(suggestedPaths?.includes(preset.settings.workflow_mode!), `${preset.preset} includes its default path in suggested choices`);
  assert.equal(new Set(suggestedPaths).size, suggestedPaths.length, `${preset.preset} has no duplicate path choices`);
  assert.ok(suggestedPaths.length > 1, `${preset.preset} suggests multiple ways to continue an order`);
}

console.log("✅ Order path legacy, multi-select, and product assignment tests passed");
