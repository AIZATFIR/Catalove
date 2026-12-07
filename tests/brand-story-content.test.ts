import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(process.cwd(), "src/components/storefront/BrandStory.tsx"), "utf8");
const ctaConfig = {
  title: "Cerita brand pilihan",
  subtitle: "Dibuat dengan teliti.",
};
const settings = {
  store_name: "Toko Mawar",
  story_title: "Judul sebelumnya",
  story_p1: "Isi sebelumnya",
};

function evaluateCopyInitializer(name: "titleText" | "bodyText") {
  const expression = source.match(new RegExp(`const ${name}\\s*=\\s*([\\s\\S]*?);`))?.[1];
  assert.ok(expression, `Expected ${name} initializer in BrandStory`);
  return new Function("ctaConfig", "settings", "isTenantStore", `return (${expression});`)(
    ctaConfig,
    settings,
    true
  );
}

assert.deepEqual(
  [evaluateCopyInitializer("titleText"), evaluateCopyInitializer("bodyText")],
  ["Cerita brand pilihan", "Dibuat dengan teliti."]
);

console.log("✅ Brand story keeps edited copy ahead of tenant defaults");
