import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const productDetail = readFileSync(
  join(root, "src/app/(storefront)/product/[slug]/page.tsx"),
  "utf8",
);
const lookbook = readFileSync(
  join(root, "src/components/ui/skiper-ui/skiper17.tsx"),
  "utf8",
);
const hero = readFileSync(join(root, "src/components/storefront/Hero.tsx"), "utf8");
const customizer = readFileSync(join(root, "src/components/storefront/LiveCustomizerDock.tsx"), "utf8");

assert.match(
  productDetail,
  /if \(loading\) \{[\s\S]*?<h1 className="sr-only">Memuat detail produk<\/h1>/,
  "the async product detail skeleton should announce its page heading",
);
assert.match(lookbook, /tabIndex=\{-1\}[\s\S]*?aria-hidden="true"/);
assert.match(lookbook, /<ul className="sr-only" aria-label="Pilihan produk unggulan">[\s\S]*?Lihat detail \{card\.title\}/);
assert.match(hero, /<textarea rows=\{3\} value=\{subtitle\}[\s\S]*?aria-label="Edit subjudul Hero"/, "inline Hero subtitle editing should show multi-line copy on a phone");
assert.equal((hero.match(/aria-label="Edit subjudul Hero"/g) || []).length, 3, "all inline Hero layouts should expose the multiline subtitle editor");
assert.match(customizer, /<textarea\s+rows=\{3\}[\s\S]*?hero_subtitle: e\.target\.value/, "the style inspector should expose a multiline Hero subtitle editor");

console.log("✅ Storefront loading and Lookbook links have accessible headings and alternatives");
