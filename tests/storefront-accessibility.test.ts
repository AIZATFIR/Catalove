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

assert.match(
  productDetail,
  /if \(loading\) \{[\s\S]*?<h1 className="sr-only">Memuat detail produk<\/h1>/,
  "the async product detail skeleton should announce its page heading",
);
assert.match(lookbook, /tabIndex=\{-1\}[\s\S]*?aria-hidden="true"/);
assert.match(lookbook, /<ul className="sr-only" aria-label="Pilihan produk unggulan">[\s\S]*?Lihat detail \{card\.title\}/);

console.log("✅ Storefront loading and Lookbook links have accessible headings and alternatives");
