import assert from "node:assert/strict";
import { shouldInitializeDemoCatalog, shouldUseLocalCatalogOverride } from "../src/lib/services/catalog-mode";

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
  shouldInitializeDemoCatalog(0),
  true,
  "the marketing demo should initialize its local sample catalog once"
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
