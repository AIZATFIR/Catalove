import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const terms = read("src/app/(storefront)/terms/page.tsx");
const privacy = read("src/app/(storefront)/privacy/page.tsx");
const footer = read("src/components/storefront/Footer.tsx");
const pricing = read("src/components/storefront/PricingSection.tsx");

assert.match(terms, /Ketentuan Penggunaan/);
assert.match(terms, /preview/i);
assert.match(terms, /belum.*dibuka/i);
assert.match(terms, /(?:belum ada|tidak ada).*pembayaran/i);
assert.match(terms, /Rp47\.000 per bulan/);
assert.match(terms, /rincian tertulis/i);
assert.match(terms, /data pembeli sungguhan/i);
assert.match(terms, /hosting katalog produksi.*retensi.*belum ditetapkan/i);
assert.match(terms, /bukan.*perjanjian layanan berbayar/i);
assert.match(terms, /href="\/privacy"/);
assert.match(terms, /href="\/contact"/);
assert.match(footer, /href: "\/terms", label: "Ketentuan Preview"/);
assert.match(pricing, /href="\/terms"/);
assert.doesNotMatch(terms, /SLA|99\.9% uptime|dijamin aman/i);
assert.doesNotMatch(terms, /TODO|TBD|\[nama badan usaha\]/i);
assert.match(privacy, /deployment Vercel yang tersedia saat ini belum memiliki koneksi database atau autentikasi penjual/i);
assert.doesNotMatch(privacy, /project Supabase Catalove untuk preview berada di Singapura/i);
assert.match(privacy, /draft lokal bertahan/i);

console.log("✅ Public preview terms describe current limits and avoid unsupported paid-service promises");
