import assert from "node:assert/strict";
import { isPublicOrderIntakeEnabled } from "../src/lib/services/public-order-intake";

async function main() {
  const enabled = await isPublicOrderIntakeEnabled({
    rpc: async (name) => ({ data: name === "public_order_intake_enabled", error: null }),
  });
  assert.equal(enabled, true, "only an explicit enabled flag should open order intake");

  const disabled = await isPublicOrderIntakeEnabled({
    rpc: async () => ({ data: false, error: null }),
  });
  assert.equal(disabled, false, "preview mode must remain closed");

  const malformed = await isPublicOrderIntakeEnabled({
    rpc: async () => ({ data: "true", error: null }),
  });
  assert.equal(malformed, false, "non-boolean responses must fail closed");

  const failed = await isPublicOrderIntakeEnabled({
    rpc: async () => ({ data: true, error: new Error("database unavailable") }),
  });
  assert.equal(failed, false, "RPC errors must fail closed");

  assert.equal(await isPublicOrderIntakeEnabled(null), false, "missing database configuration must fail closed");
  console.log("✅ Public order intake status fails closed until explicitly enabled");
}

void main();
