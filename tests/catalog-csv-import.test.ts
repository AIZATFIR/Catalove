import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { CATALOG_CSV_TEMPLATE, parseCatalogCsv, suggestCatalogImportMapping } from "../src/lib/admin/catalog-csv-import";
import { parseCatalogXlsx } from "../src/lib/admin/catalog-xlsx-import";

const template = parseCatalogCsv(CATALOG_CSV_TEMPLATE);
assert.equal(template.errors.length, 0);
assert.equal(template.rows.length, 2);
assert.equal(template.rows[0].name, "Buket Mawar");
assert.equal(template.rows[0].price, 250_000);
assert.equal(template.rows[0].leadTimeDays, 2);
assert.deepEqual(suggestCatalogImportMapping(["Nama Barang", "Nominal Jual", "Kelompok"]), {});
const manuallyMapped = parseCatalogCsv(
  "Nama Barang,Nominal Jual,Kelompok\nBuket Pagi,125000,Hampers",
  { name: "Nama Barang", price: "Nominal Jual", categoryName: "Kelompok" }
);
assert.equal(manuallyMapped.rows[0].name, "Buket Pagi");
assert.equal(manuallyMapped.rows[0].price, 125000);
assert.equal(manuallyMapped.rows[0].categoryName, "Hampers");
assert.deepEqual(manuallyMapped.headers, ["Nama Barang", "Nominal Jual", "Kelompok"]);
const duplicateSlugs = parseCatalogCsv("nama,harga\nBuket Mawar,125000\nBuket-Mawar,125000");
assert.equal(duplicateSlugs.rows.length, 1);
assert.equal(duplicateSlugs.invalidRows.length, 1, "duplicate rows remain available for seller correction or skipping");
assert.equal(duplicateSlugs.invalidRows[0].sourceRow, 3);
assert.match(duplicateSlugs.errors[0], /Baris 3.*slug yang sama dengan baris 2/);

const semicolon = parseCatalogCsv("Nama;Harga;Kategori;Deskripsi;Waktu Persiapan\n\"Paket, spesial\";Rp 1.250.000;Gift;Isi custom;4");
assert.equal(semicolon.errors.length, 0);
assert.equal(semicolon.rows[0].name, "Paket, spesial");
assert.equal(semicolon.rows[0].price, 1_250_000);
assert.equal(semicolon.rows[0].categoryName, "Gift");

const partial = parseCatalogCsv("name,price,lead_time_days\nRoti,500,0\nHampers,70000,31\nBuket,80000,2");
assert.equal(partial.rows.length, 1);
assert.equal(partial.rows[0].name, "Buket");
assert.deepEqual(partial.invalidRows.map(({ sourceRow }) => sourceRow), [2, 3]);
assert.equal(partial.invalidRows[0].price, "500");
assert.equal(partial.invalidRows[1].leadTimeDays, "31");
assert.deepEqual(partial.errors, [
  "Baris 2: Harga perlu angka minimal Rp1.000.",
  "Baris 3: Waktu persiapan harus 0–30 hari.",
]);

assert.match(parseCatalogCsv("nama,detail\nProduk,abc").errors[0], /Pilih kolom.*nama produk dan harga/);
assert.match(parseCatalogCsv('nama,harga\n"Buket,250000').errors[0], /tanda kutip/);
assert.match(parseCatalogCsv(`nama,harga\n${"A".repeat(200_001)},25000`).errors[0], /200 KB/);
assert.equal(parseCatalogCsv("nama,harga\nProduk,-25000").rows.length, 0, "negative prices must not become positive after stripping punctuation");

const tooMany = parseCatalogCsv(`nama,harga\n${Array.from({ length: 101 }, (_, index) => `Produk ${index + 1},25000`).join("\n")}`);
assert.equal(tooMany.rows.length, 100);
assert.equal(tooMany.errors.length, 1);
assert.match(tooMany.errors[0], /100 baris/);

const makeXlsx = (rows: unknown[][]) => {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Produk");
  return XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
};

async function testXlsxImport() {
  const workbook = await parseCatalogXlsx(makeXlsx([
    ["Nama", "Harga", "Kategori", "Deskripsi", "Waktu Persiapan"],
    ["Buket Mawar", 250000, "Buket", "12 tangkai", 2],
    ["Paket Spesial", "Rp 175.000", "Hampers", "Isi disesuaikan", 3],
  ]));
  assert.equal(workbook.errors.length, 0);
  assert.deepEqual(workbook.rows.map(({ name, price }) => ({ name, price })), [
    { name: "Buket Mawar", price: 250000 },
    { name: "Paket Spesial", price: 175000 },
  ]);
  const mappedWorkbook = await parseCatalogXlsx(makeXlsx([
    ["Item", "Nominal Jual"],
    ["Buket Pagi", 125000],
  ]), { name: "Item", price: "Nominal Jual" });
  assert.equal(mappedWorkbook.rows[0].name, "Buket Pagi");
  assert.equal(mappedWorkbook.rows[0].price, 125000);

  const formulaSheet = XLSX.utils.aoa_to_sheet([["Nama", "Harga"], ["Buket", 25000]]);
  formulaSheet.B2 = { t: "n", f: "10000+15000", v: 25000 };
  const formulaBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(formulaBook, formulaSheet, "Produk");
  const formulaResult = await parseCatalogXlsx(XLSX.write(formulaBook, { type: "array", bookType: "xlsx" }) as ArrayBuffer);
  assert.equal(formulaResult.rows.length, 0, "formula cells are not accepted as seller-entered product values");
  assert.equal(formulaResult.invalidRows.length, 1, "formula rows remain available to correct or skip");
  assert.match(formulaResult.errors[0], /harga perlu angka/i);

  const wideWorkbook = await parseCatalogXlsx(makeXlsx([["Nama", "Harga", ...Array.from({ length: 50 }, (_, index) => `Kolom ${index + 1}`)]]));
  assert.match(wideWorkbook.errors[0], /Maksimal 50 kolom/);
  assert.match((await parseCatalogXlsx(new Uint8Array(200_001).buffer)).errors[0], /200 KB/);

  const hiddenWorkbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(hiddenWorkbook, XLSX.utils.aoa_to_sheet([["Nama", "Harga"], ["Produk", 50000]]), "Produk");
  hiddenWorkbook.Workbook = { Sheets: [{ name: "Produk", Hidden: 2 }] };
  const hiddenResult = await parseCatalogXlsx(XLSX.write(hiddenWorkbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer);
  assert.match(hiddenResult.errors[0], /sheet produk yang terlihat/);
  console.log("✅ CSV/XLSX product import parsing, review limits, and formula rejection passed");
}

void testXlsxImport();
