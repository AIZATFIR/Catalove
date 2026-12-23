import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const migrationFiles = readdirSync(join(root, "supabase/migrations")).filter((file) => file.endsWith(".sql")).sort();
assert.deepEqual(migrationFiles, [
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
]);
const migration = readFileSync(join(root, "supabase/migrations/202611260001_store_tenants.sql"), "utf8");
const demoMigration = readFileSync(join(root, "supabase/migrations/202611260002_seed_catalove_demo_catalog.sql"), "utf8");
const polishedDemoMigration = readFileSync(join(root, "supabase/migrations/202612060001_polish_catalove_demo_catalog.sql"), "utf8");
const externalCheckoutMigration = readFileSync(join(root, "supabase/migrations/202611280001_external_checkout_links.sql"), "utf8");
const productPriceModesMigration = readFileSync(join(root, "supabase/migrations/202612230001_product_price_modes.sql"), "utf8");
const productAvailabilityMigration = readFileSync(join(root, "supabase/migrations/202612230002_product_availability_modes.sql"), "utf8");
const showcaseGuardMigration = readFileSync(join(root, "supabase/migrations/202611290001_disable_showcase_orders.sql"), "utf8");
const previewOrderGuard = readFileSync(join(root, "supabase/migrations/202611290002_disable_orders_until_production.sql"), "utf8");
const sharedStorageCap = readFileSync(join(root, "supabase/migrations/202611290003_shared_image_storage_cap.sql"), "utf8");
const uploadRoute = readFileSync(join(root, "src/app/api/upload/route.ts"), "utf8");
const settingsRoute = readFileSync(join(root, "src/app/api/settings/route.ts"), "utf8");
const productRoute = readFileSync(join(root, "src/app/api/products/route.ts"), "utf8");

assert.match(migration, /create table if not exists public\.stores/i);
assert.match(migration, /insert into public\.stores[\s\S]*'catalove'/i, "the current catalog is backfilled into a stable first tenant");
assert.match(migration, /create table if not exists public\.store_memberships/i);
assert.match(migration, /create or replace function public\.is_store_member\(p_store_id uuid\)/i);
assert.match(migration, /create or replace function public\.bind_order_item_to_store\(\)/i);
assert.match(migration, /keranjang tidak boleh memuat produk dari toko berbeda/i);
for (const table of ["categories", "products", "product_variants", "product_images", "product_availability", "business_settings", "order_requests", "order_request_items"]) {
  assert.match(migration, new RegExp(`alter table public\\.${table}[\\s\\S]*?store_id uuid`, "i"), `${table} must be tenant-owned`);
}
assert.match(migration, /unique\s*\(store_id,\s*slug\)/i, "catalog slugs are unique per tenant, not globally");
assert.match(migration, /primary key\s*\(store_id\)/i, "business settings permit one row per store");
assert.match(migration, /create policy[\s\S]*is_store_member\(store_id\)/i, "seller access is membership-scoped");
assert.match(migration, /public reads active products in published stores[\s\S]*for select to anon, authenticated/i, "signed-in shoppers can still browse public catalogs");
assert.match(migration, /o\.name like 'stores\/' \|\| p_store_id::text \|\| '\/products\/%'/i, "storage usage is counted in store namespaces");
assert.match(migration, /create or replace function public\.reserve_store_image_upload/i, "image quota reservations are serialized per store");
assert.match(migration, /pg_advisory_xact_lock\(hashtextextended\(p_store_id::text, 0\)\)/i, "parallel uploads cannot overbook the storage quota");
assert.match(sharedStorageCap, /pg_advisory_xact_lock\(hashtextextended\('catalove:global-image-quota', 0\)\)/i, "parallel uploads across tenants cannot overbook shared storage");
assert.match(sharedStorageCap, /shared_stored_bytes \+ shared_reserved_bytes \+ p_byte_size > shared_max_bytes/i);
assert.match(migration, /pg_advisory_xact_lock\(hashtextextended\(new\.store_id::text \|\| ':' \|\| tg_table_name, 0\)\)/i, "parallel catalog inserts cannot exceed product or image count caps");
assert.match(migration, /grant execute on function public\.reserve_store_image_upload\(uuid, uuid, bigint\) to service_role/i);
assert.match(migration, /grant execute on function public\.release_store_image_upload\(uuid, uuid\) to service_role/i);
assert.doesNotMatch(migration, /create policy[^;]*on storage\.objects[\s\S]*?for (?:insert|update|delete|all) to authenticated/i, "authenticated clients cannot bypass server-enforced storage quotas");
assert.match(uploadRoute, /reserve_store_image_upload/);
assert.match(settingsRoute, /store\.plan === "free" \? "Powered by Catalove"/);
assert.match(uploadRoute, /release_store_image_upload/);
assert.match(uploadRoute, /session\.storeId[\s\S]*?session\.id[\s\S]*?bytes\.byteLength/);
assert.match(uploadRoute, /export async function DELETE/);
assert.match(productRoute, /ProductInputSchema\.safeParse/);
assert.match(productRoute, /deleteUnreferencedStoreImage/);
assert.match(externalCheckoutMigration, /add column external_checkout_url text/i);
assert.match(externalCheckoutMigration, /external_checkout_url ~\* '\^https:\/\//i);
assert.match(productPriceModesMigration, /price_mode in \('fixed', 'starting_at', 'quote'\)/i);
assert.match(productPriceModesMigration, /products_quote_has_no_numeric_checkout/i);
assert.match(productPriceModesMigration, /price_mode = next_product\.price_mode/i, "published products retain their selected price mode");
assert.match(productPriceModesMigration, /grant execute on function public\.publish_catalog_product\(uuid, text, timestamptz, jsonb\) to service_role/i);
assert.match(productAvailabilityMigration, /add column if not exists availability_mode text not null default 'ready'/i);
assert.match(productAvailabilityMigration, /availability_mode in \('ready', 'made_to_order', 'preorder', 'unavailable'\)/i);
assert.match(productAvailabilityMigration, /availability_mode = next_product\.availability_mode/i, "seller availability persists in the tenant-scoped publish RPC");
assert.match(productAvailabilityMigration, /create or replace function public\.reject_unavailable_product_order_item\(\)/i);
assert.match(productAvailabilityMigration, /before insert on public\.order_request_items[\s\S]*execute function public\.reject_unavailable_product_order_item\(\)/i);
assert.match(productAvailabilityMigration, /p\.availability_mode = 'unavailable'[\s\S]*Produk sedang tidak tersedia/i, "database rejects stale buyer order requests for unavailable items");
assert.match(productAvailabilityMigration, /settings\.content_config->'product_order_paths'->>product\.id/i, "legacy product preorder paths are retained during status backfill");
assert.match(productAvailabilityMigration, /revoke all on function public\.publish_catalog_product\(uuid, text, timestamptz, jsonb\) from public, anon, authenticated/i);
assert.match(productAvailabilityMigration, /grant execute on function public\.publish_catalog_product\(uuid, text, timestamptz, jsonb\) to service_role/i);
assert.match(showcaseGuardMigration, /product_store_id\s*=\s*'00000000-0000-4000-8000-000000000001'::uuid[\s\S]*Katalog contoh tidak menerima pesanan/i);
assert.doesNotMatch(migration, /for all to authenticated using \(public\.is_catalove_seller\(\)\)/i, "legacy global seller policy must not survive");
assert.match(migration, /for select to authenticated using \(public\.is_store_admin\(store_id\)\)/i, "order data is limited to store admins");
assert.match(demoMigration, /Sample 01 — Apparel/);
assert.match(demoMigration, /on conflict \(id\) do nothing/i, "demo seeding preserves existing merchant records");
assert.match(demoMigration, /images\.unsplash\.com/);
assert.match(polishedDemoMigration, /'Sample 01 — Apparel', 'Kemeja Linen'/);
assert.match(polishedDemoMigration, /'Sample 06 — Custom Brand', 'Paket Hampers'/);
assert.match(polishedDemoMigration, /product\.name = showcase\.legacy_name/i, "showcase copy migration does not overwrite operator edits");
assert.match(polishedDemoMigration, /compare_at_price = null[\s\S]*badge = null/i, "demo products do not imply fake discounts or template badges");

console.log("✅ Catalove tenant schema checks passed");
