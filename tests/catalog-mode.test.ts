import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getProductCreatePath, shouldInitializeDemoCatalog, shouldUseLocalCatalogOverride } from "../src/lib/services/catalog-mode";
import { INDUSTRY_PRESETS } from "../src/lib/data/universal-presets";
const storefrontHome = fs.readFileSync(path.join(process.cwd(), "src/app/(storefront)/page.tsx"), "utf8");

assert.equal(
  shouldUseLocalCatalogOverride(true, null),
  false,
  "a configured Catalove database should be the default source of truth"
);
assert.equal(
  shouldUseLocalCatalogOverride(true, "1"),
  true,
  "an explicit local override should keep edits on this browser"
);
assert.equal(
  shouldUseLocalCatalogOverride(false, null),
  true,
  "offline/demo mode should use the local catalog"
);
assert.equal(
  shouldUseLocalCatalogOverride(true, null, true),
  true,
  "canvas sandbox must use browser-local sample data even when production Supabase is configured"
);
assert.equal(
  shouldInitializeDemoCatalog(0),
  true,
  "the marketing demo should initialize its local sample catalog once"
);
assert.ok(
  storefrontHome.includes('pathname === "/" || isCanvasSandbox ? INDUSTRY_PRESETS.general.products : []'),
  "the marketing page should paint its sample catalog before local preview hydration completes"
);
assert.equal(
  shouldInitializeDemoCatalog(3),
  false,
  "the marketing demo should preserve saved local products"
);
assert.equal(
  shouldInitializeDemoCatalog(0),
  true,
  "the Catalove marketing homepage must restore its sample catalog even after a prior empty local preview"
);
assert.equal(getProductCreatePath("/"), "/canvas/products/new", "homepage preview sends product attempts to the private-preview Pro gate");
assert.equal(getProductCreatePath("/canvas"), "/canvas/products/new", "canvas preview sends product attempts to the private-preview Pro gate");
assert.equal(getProductCreatePath("/canvas/products/new"), "/canvas/products/new", "nested canvas preview stays inside the private-preview Pro gate");
assert.equal(getProductCreatePath("/s/toko-a"), "/admin/products/new", "tenant product creation stays on the authenticated admin path");

console.log("✅ Catalog persistence mode tests passed!");

async function verifyMarketingSeedAndEmptyTenant() {
  const memory = new Map<string, string>();
  const originalWindow = globalThis.window;
  const fakeWindow = {
    location: { pathname: "/", origin: "http://localhost" },
    localStorage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, value),
      removeItem: (key: string) => memory.delete(key),
    },
    dispatchEvent: () => true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  } as unknown as Window;
  Object.defineProperty(globalThis, "window", { configurable: true, value: fakeWindow });

  try {
    const { CakeService } = await import("../src/lib/services/cake-service");
    const { getStoreScopedStorageKey } = await import("../src/lib/store-routing");
    const service = new CakeService();
    const productsKey = getStoreScopedStorageKey("catalove-products-v3");
    const categoriesKey = getStoreScopedStorageKey("catalove-categories-v3");
    const localModeKey = getStoreScopedStorageKey("catalove-local-catalog-mode-v3");

    memory.set(productsKey, "[]");
    memory.set(categoriesKey, "[]");
    memory.set(localModeKey, "1");
    const marketingCatalog = await service.ensureMarketingDemoCatalog();
    assert.ok(marketingCatalog.products.length > 0, "marketing homepage restores sample products");

    memory.set(
      productsKey,
      JSON.stringify([
        {
          id: "stale-inactive",
          name: "Stale Draft",
          slug: "stale-draft",
          description: "Old inactive demo entry",
          base_price: 50000,
          minimum_lead_time_days: 0,
          flavor_notes: [],
          is_active: false,
          is_featured: false,
          display_order: 1,
          variants: [],
          images: [],
          created_at: new Date().toISOString(),
        },
      ])
    );
    const restoredFromInactive = await service.ensureMarketingDemoCatalog();
    assert.ok(
      restoredFromInactive.products.some((p) => p.is_active),
      "marketing homepage restores active sample products when only inactive items exist locally"
    );

    // Every default marketing sample image exists locally under /demo-assets/
    for (const sample of INDUSTRY_PRESETS.general.products) {
      for (const img of sample.images) {
        assert.ok(
          img.storage_path.startsWith("/demo-assets/"),
          `Default sample ${sample.slug} image must use calm local /demo-assets path`
        );
        const diskPath = path.join(process.cwd(), "public", img.storage_path.slice(1));
        assert.equal(fs.existsSync(diskPath), true, `Missing demo asset on disk: ${diskPath}`);
      }
    }

    // Legacy Unsplash prod-gen-1 in localStorage migrates cleanly to calm SVG without wiping custom items
    memory.set(
      productsKey,
      JSON.stringify([
        {
          id: "prod-gen-1",
          name: "Kemeja Linen",
          slug: "sample-01-apparel",
          description: "Contoh",
          base_price: 249000,
          minimum_lead_time_days: 0,
          flavor_notes: [],
          is_active: true,
          is_featured: true,
          display_order: 1,
          variants: [],
          images: [
            {
              id: "old",
              product_id: "prod-gen-1",
              storage_path: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b",
              alt_text: "old",
              display_order: 1,
              is_primary: true,
            },
          ],
          created_at: new Date().toISOString(),
        },
        {
          id: "custom-sandbox-item",
          name: "Produk Demo Sandbox",
          slug: "custom-sandbox",
          description: "Buatan pengunjung",
          base_price: 100000,
          minimum_lead_time_days: 0,
          flavor_notes: [],
          is_active: true,
          is_featured: false,
          display_order: 2,
          variants: [],
          images: [],
          created_at: new Date().toISOString(),
        },
      ])
    );
    const migratedCatalog = await service.ensureMarketingDemoCatalog();
    const migratedSample = migratedCatalog.products.find((p) => p.id === "prod-gen-1");
    assert.equal(
      migratedSample?.images[0]?.storage_path,
      "/demo-assets/apparel-sample.svg",
      "legacy Unsplash default sample images upgrade to calm /demo-assets SVG"
    );
    assert.ok(
      migratedCatalog.products.some((p) => p.id === "custom-sandbox-item"),
      "user-added sandbox items are preserved during default image migration"
    );

    fakeWindow.location.pathname = "/s/merchant";
    const tenantProductsKey = getStoreScopedStorageKey("catalove-products-v3", "merchant");
    const tenantCategoriesKey = getStoreScopedStorageKey("catalove-categories-v3", "merchant");
    const tenantLocalModeKey = getStoreScopedStorageKey("catalove-local-catalog-mode-v3", "merchant");
    memory.set(tenantProductsKey, "[]");
    memory.set(tenantCategoriesKey, "[]");
    memory.set(tenantLocalModeKey, "1");
    const emptyTenantProducts = await service.getProducts(undefined, "merchant-id");
    assert.deepEqual(emptyTenantProducts, [], "tenant's intentionally empty catalog stays empty");

    memory.set(
      tenantProductsKey,
      JSON.stringify([
        {
          id: "merchant-inactive",
          name: "Hidden Item",
          slug: "hidden-item",
          description: "Tenant paused item",
          base_price: 50000,
          minimum_lead_time_days: 0,
          flavor_notes: [],
          is_active: false,
          is_featured: false,
          display_order: 1,
          variants: [],
          images: [],
          created_at: new Date().toISOString(),
        },
      ])
    );
    const inactiveTenantProducts = await service.getProducts({ includeInactive: false }, "merchant-id");
    assert.deepEqual(
      inactiveTenantProducts,
      [],
      "tenant catalog with only inactive products stays empty for public buyers"
    );
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, "window", { configurable: true, value: originalWindow });
    else delete (globalThis as { window?: Window }).window;
  }
}

verifyMarketingSeedAndEmptyTenant().catch((err) => {
  console.error(err);
  process.exit(1);
});
