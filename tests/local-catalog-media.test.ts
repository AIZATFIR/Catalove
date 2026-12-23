import assert from "node:assert/strict";
import { isLocalCatalogMediaReference } from "../src/lib/admin/local-catalog-media";

assert.equal(
  isLocalCatalogMediaReference("catalove-local-media://de305d54-75b4-431b-adb2-eb6b9e546014"),
  true,
  "valid local media reference is accepted"
);
assert.equal(isLocalCatalogMediaReference("catalove-local-media://../../other-store"), false);
assert.equal(isLocalCatalogMediaReference("https://example.com/photo.webp"), false);
assert.equal(isLocalCatalogMediaReference("catalove-local-media://"), false);
console.log("✅ Local catalog media reference checks passed");
