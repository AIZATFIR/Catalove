import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const migrationDir = join(process.cwd(), "supabase/migrations");
const migrationFiles = readdirSync(migrationDir).filter((file) => file.endsWith(".sql")).sort();
assert.deepEqual(
  migrationFiles,
  [
    "202610290001_catalove_core.sql",
    "202611250001_catalog_image_limits.sql",
    "202611260001_store_tenants.sql",
    "202611260002_seed_catalove_demo_catalog.sql",
    "202611270001_unbranded_demo_fragrance.sql",
    "202611280001_external_checkout_links.sql",
    "202611290001_disable_showcase_orders.sql",
    "202611290002_disable_orders_until_production.sql",
    "202611290003_shared_image_storage_cap.sql",
    "202611290004_server_only_order_rpc.sql",
    "202612060001_polish_catalove_demo_catalog.sql",
    "202612060002_disable_unconfigured_vouchers.sql",
    "202612080001_cart_item_notes.sql",
    "202612080002_pro_billing.sql",
    "202612080003_pro_reconciliation.sql",
    "202612080004_pro_store_access.sql",
    "202612080005_atomic_product_publish.sql",
    "202612080006_catalog_settings_revision.sql",
    "202612080007_private_pro_media.sql",
    "202612080008_expired_pro_catalog_cleanup.sql",
    "202612080009_atomic_product_create.sql",
    "202612080010_preserve_catalog_variants.sql",
    "202612080011_pro_catalog_write_policies.sql",
    "202612230001_product_price_modes.sql",
    "202612230002_product_availability_modes.sql",
    "202612290001_api_rate_limits.sql",
  ],
  "a clean Catalove database runs only Catalove-owned migrations"
);

const migration = readFileSync(join(migrationDir, migrationFiles[0]), "utf8");
const dockerfile = readFileSync(join(process.cwd(), "Dockerfile"), "utf8");
const cloudBuild = readFileSync(join(process.cwd(), "cloudbuild.yaml"), "utf8");
const supabaseServer = readFileSync(join(process.cwd(), "src/lib/supabase/server.ts"), "utf8");
const uploadRoute = readFileSync(join(process.cwd(), "src/app/api/upload/route.ts"), "utf8");
const adminProducts = readFileSync(join(process.cwd(), "src/app/(admin)/admin/products/page.tsx"), "utf8");
const imageLimitsMigration = readFileSync(join(migrationDir, "202611250001_catalog_image_limits.sql"), "utf8");
const previewOrderGuard = readFileSync(join(migrationDir, "202611290002_disable_orders_until_production.sql"), "utf8");
const sharedStorageCap = readFileSync(join(migrationDir, "202611290003_shared_image_storage_cap.sql"), "utf8");
const availabilityService = readFileSync(join(process.cwd(), "src/lib/services/availability-service.ts"), "utf8");
const orderService = readFileSync(join(process.cwd(), "src/lib/services/order-service.ts"), "utf8");
const cartDrawer = readFileSync(join(process.cwd(), "src/components/storefront/CartDrawer.tsx"), "utf8");
assert.match(migration, /create table if not exists public\.seller_users/i);
assert.match(migration, /create or replace function public\.is_catalove_seller/i);
assert.match(migration, /create or replace function public\.submit_order_request/i);
assert.match(migration, /create or replace function public\.submit_cart_order/i);
assert.match(migration, /create or replace function public\.get_product_availability/i);
assert.match(previewOrderGuard, /control_key text primary key[\s\S]*enabled boolean not null default false/i);
assert.match(previewOrderGuard, /public_order_intake_enabled\(\)/i);
assert.match(previewOrderGuard, /if not public\.public_order_intake_enabled\(\) then[\s\S]*Katalog ini belum menerima pesanan online/i);
assert.match(previewOrderGuard, /revoke all on public\.catalove_platform_controls from public, anon, authenticated/i);
assert.match(previewOrderGuard, /grant select, insert, update, delete on public\.catalove_platform_controls to service_role/i);
assert.match(sharedStorageCap, /max_bytes bigint not null/i);
assert.match(sharedStorageCap, /786432000/, "shared preview storage starts below Supabase Free's 1 GB file quota");
assert.match(sharedStorageCap, /Kuota penyimpanan bersama Catalove tercapai/);
assert.match(sharedStorageCap, /revoke all on public\.catalove_platform_limits from public, anon, authenticated/i);
assert.match(sharedStorageCap, /global-image-quota/);
assert.doesNotMatch(
  migration,
  /create policy[^;]+for all[^;]+using\s*\(true\)/i,
  "anonymous users must not receive unconditional table write policies"
);
assert.match(migration, /create policy[^;]+for select to anon/i);
assert.match(migration, /create policy[^;]+for all to authenticated/i);
assert.match(migration, /catalove-product-images/);
assert.doesNotMatch(migration, /sofizcake|cake-images/i);
assert.match(dockerfile, /env -u NEXT_PUBLIC_SUPABASE_URL[\s\S]*?npm test/, "tests must not use build-time Supabase credentials");
assert.match(dockerfile, /NEXT_PUBLIC_CATALOVE_SUPABASE_PROJECT_REF="\$NEXT_PUBLIC_CATALOVE_SUPABASE_PROJECT_REF"[\s\\]*NEXT_PUBLIC_TURNSTILE_SITE_KEY="\$NEXT_PUBLIC_TURNSTILE_SITE_KEY"[\s\\]*NEXT_PUBLIC_CATALOVE_SIGNUP_ENABLED="\$NEXT_PUBLIC_CATALOVE_SIGNUP_ENABLED"[\s\\]*npm run build/);
assert.match(cloudBuild, /--update-env-vars=NEXT_PUBLIC_SUPABASE_URL=\$\{_SUPABASE_URL\}[^\n]+NEXT_PUBLIC_CATALOVE_SUPABASE_PROJECT_REF=\$\{_SUPABASE_PROJECT_REF\}/);
assert.match(cloudBuild, /--startup-probe=httpGet\.path=\/api\/health,httpGet\.port=8080/);
assert.match(supabaseServer, /import "server-only"/);
assert.doesNotMatch(supabaseServer, /SUPABASE_SERVICE_ROLE_KEY\s*\|\|/);
assert.match(uploadRoute, /catalove-product-images/);
assert.match(uploadRoute, /validateImageUpload/);
assert.match(uploadRoute, /Kapasitas foto bersama Catalove sedang penuh/);
assert.match(adminProducts, /img\.errorMsg \|\| "Foto gagal diunggah/);
assert.match(adminProducts, /if \(!res\.ok \|\| !data\.url\) throw new Error\(data\.error/);
assert.match(uploadRoute, /stores\/\$\{session\.storeId\}\/products/);
assert.doesNotMatch(uploadRoute, /local-base64-fallback|dataUrl|data:image\/|mode:\s*"local"/i);
assert.match(uploadRoute, /status: 503/);
assert.match(uploadRoute, /status: 502/);
assert.match(uploadRoute, /success: true[\s\S]*mode: "supabase-storage"/);
assert.match(imageLimitsMigration, /file_size_limit\s*=\s*2097152/i);
assert.doesNotMatch(uploadRoute, /cake-images/);
assert.match(availabilityService, /\.rpc\("get_product_availability"/);
assert.doesNotMatch(availabilityService, /\.from\("order_request_items"\)/);
assert.match(orderService, /\.rpc\("submit_cart_order_for_store"/);
assert.match(cartDrawer, /if \(orderRes\.error\)/);

console.log("✅ Catalove database isolation and policy checks passed!");
