import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const cart = readFileSync(join(process.cwd(), "src/components/storefront/CartDrawer.tsx"), "utf8");
const orderService = readFileSync(join(process.cwd(), "src/lib/services/order-service.ts"), "utf8");
const ordersRoute = readFileSync(join(process.cwd(), "src/app/api/orders/route.ts"), "utf8");
const cartWhatsAppRoute = readFileSync(join(process.cwd(), "src/app/api/orders/cart-whatsapp/route.ts"), "utf8");
const cartContext = readFileSync(join(process.cwd(), "src/context/CartContext.tsx"), "utf8");
const productCard = readFileSync(join(process.cwd(), "src/components/storefront/ProductCard.tsx"), "utf8");
const migrations = readdirSync(join(process.cwd(), "supabase/migrations")).filter((file) => file.endsWith(".sql"));
assert.doesNotMatch(cart, /UMKMBERKAH|CATALOVE20|HEMAT15|HEMAT10|DISKON20/);
assert.doesNotMatch(cart, /bonus kemasan|prioritas proses|Voucher \/ Kode Promo Engine/i);
assert.match(cart, /formatPrice\(totalAmount, currency\)/);
assert.match(orderService, /p_voucher_code:\s*null/);
assert.doesNotMatch(orderService, /voucherCode\?:/);
assert.match(ordersRoute, /voucherCode[\s\S]*?Voucher belum tersedia di katalog ini/);
assert.ok(migrations.includes("202612060002_disable_unconfigured_vouchers.sql"));
const latestVoucherMigration = readFileSync(
  join(process.cwd(), "supabase/migrations/202612060002_disable_unconfigured_vouchers.sql"),
  "utf8"
);
assert.match(latestVoucherMigration, /p_voucher_code[\s\S]*?Voucher belum tersedia/i);
assert.match(latestVoucherMigration, /revoke all on function public\.submit_cart_order_for_store[\s\S]*?service_role/i);
assert.match(cartWhatsAppRoute, /availability_mode === "unavailable"/, "server refuses handoff for products the seller marked unavailable");
assert.match(cartContext, /product\.availability_mode === "unavailable"/, "client cart refuses unavailable products");
assert.match(productCard, /isUnavailable \? \(/, "catalog card replaces cart action with an unavailable state");

console.log("✅ Cart totals do not invent discounts or rewards without merchant-configured offers");
