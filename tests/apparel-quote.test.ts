import assert from "node:assert/strict";
import { calculateApparelEstimate, formatAud } from "../src/lib/demo/apparel-quote";

const thirtyTees = calculateApparelEstimate({
  productId: "everyday-tee",
  quantities: { S: 6, M: 10, L: 9, XL: 5 },
  method: "screen",
  placement: "left-chest",
  rush: false,
});
assert.equal(thirtyTees.valid, true);
assert.equal(thirtyTees.rulesVersion, "threadset-demo-v1");
assert.equal(thirtyTees.quantity, 30);
assert.equal(thirtyTees.discountPercent, 5);
assert.equal(thirtyTees.subtotalCents, 104300);
assert.equal(thirtyTees.discountCents, 4740);
assert.equal(thirtyTees.totalCents, 99560, "setup is explicit and not included in the volume-discount base");

const tenRushTotes = calculateApparelEstimate({
  productId: "carry-tote",
  singleQuantity: 10,
  quantities: {},
  method: "dtf",
  placement: "full-front",
  rush: true,
});
assert.equal(tenRushTotes.valid, true);
assert.equal(tenRushTotes.quantity, 10);
assert.equal(tenRushTotes.rushCents, 6100);
assert.equal(tenRushTotes.totalCents, 38800);

const belowScreenMinimum = calculateApparelEstimate({
  productId: "everyday-tee",
  quantities: { S: 4, M: 8, L: 8, XL: 4 },
  method: "screen",
  placement: "left-chest",
  rush: false,
});
assert.equal(belowScreenMinimum.valid, false);
assert.equal(belowScreenMinimum.totalCents, 0, "invalid configuration never renders a misleading estimate");
assert.match(belowScreenMinimum.message || "", /starts at 30 items/);

const fractionalQuantity = calculateApparelEstimate({
  productId: "everyday-tee",
  quantities: { M: 2.5 },
  method: "dtg",
  placement: "left-chest",
  rush: false,
});
assert.equal(fractionalQuantity.valid, false);
assert.equal(formatAud(99560), "$995.60");
console.log("✅ Apparel estimate validates quantity, method minimum, setup, volume discount, rush and AUD rounding");
