import assert from "node:assert/strict";
import { CATALOG_CSV_TEMPLATE, parseCatalogCsv } from "../src/lib/admin/catalog-csv-import";

const template = parseCatalogCsv(CATALOG_CSV_TEMPLATE);
assert.equal(template.errors.length, 0);
assert.equal(template.rows.length, 2);
assert.equal(template.rows[0].name, "Buket Mawar");
assert.equal(template.rows[0].price, 250_000);
assert.equal(template.rows[0].leadTimeDays, 2);

const semicolon = parseCatalogCsv("Nama;Harga;Kategori;Deskripsi;Waktu Persiapan\n\"Paket, spesial\";Rp 1.250.000;Gift;Isi custom;4");
assert.equal(semicolon.errors.length, 0);
assert.equal(semicolon.rows[0].name, "Paket, spesial");
assert.equal(semicolon.rows[0].price, 1_250_000);
assert.equal(semicolon.rows[0].categoryName, "Gift");

const partial = parseCatalogCsv("name,price,lead_time_days\nRoti,500,0\nHampers,70000,31\nBuket,80000,2");
assert.equal(partial.rows.length, 1);
assert.equal(partial.rows[0].name, "Buket");
assert.deepEqual(partial.errors, [
  "Baris 2: harga perlu angka minimal Rp1.000.",
  "Baris 3: waktu persiapan harus 0–30 hari.",
]);

assert.match(parseCatalogCsv("nama,detail\nProduk,abc").errors[0], /Kolom wajib.*Nama dan Harga/);
assert.match(parseCatalogCsv('nama,harga\n"Buket,250000').errors[0], /tanda kutip/);
assert.match(parseCatalogCsv(`nama,harga\n${"A".repeat(200_001)},25000`).errors[0], /200 KB/);

const tooMany = parseCatalogCsv(`nama,harga\n${Array.from({ length: 101 }, (_, index) => `Produk ${index + 1},25000`).join("\n")}`);
assert.equal(tooMany.rows.length, 100);
assert.equal(tooMany.errors.length, 1);
assert.match(tooMany.errors[0], /100 baris/);

console.log("✅ CSV product import parsing, limits, and validation passed");
