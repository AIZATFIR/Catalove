export interface ImportedCatalogRow {
  name: string;
  price: number;
  categoryName: string;
  description: string;
  leadTimeDays: number;
  sourceRow: number;
}

export interface CatalogCsvImportResult {
  rows: ImportedCatalogRow[];
  errors: string[];
}

const MAX_CSV_BYTES = 200_000;
const MAX_IMPORTED_ROWS = 100;

const HEADER_ALIASES: Record<string, keyof Omit<ImportedCatalogRow, "sourceRow">> = {
  nama: "name",
  name: "name",
  produk: "name",
  product: "name",
  harga: "price",
  price: "price",
  kategori: "categoryName",
  category: "categoryName",
  deskripsi: "description",
  description: "description",
  persiapan: "leadTimeDays",
  waktu_persiapan: "leadTimeDays",
  lead_time: "leadTimeDays",
  lead_time_days: "leadTimeDays",
};

function parseRecords(source: string, delimiter: "," | ";" | "\t"): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '"') {
      if (quoted && next === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && char === delimiter) {
      record.push(field.trim());
      field = "";
    } else if (!quoted && (char === "\n" || char === "\r")) {
      if (char === "\r" && next === "\n") index += 1;
      record.push(field.trim());
      if (record.some((value) => value.length > 0)) records.push(record);
      record = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) throw new Error("Ada tanda kutip yang belum ditutup di file CSV.");
  record.push(field.trim());
  if (record.some((value) => value.length > 0)) records.push(record);
  return records;
}

function normalizeHeader(value: string): string {
  return value.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function parseRupiah(value: string): number | null {
  if (/[\-−]/.test(value)) return null;
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return null;
  const amount = Number(digits);
  return Number.isSafeInteger(amount) && amount >= 1_000 && amount <= 999_999_999_999 ? amount : null;
}

export function parseCatalogCsv(source: string): CatalogCsvImportResult {
  if (new TextEncoder().encode(source).byteLength > MAX_CSV_BYTES) {
    return { rows: [], errors: ["File CSV terlalu besar. Maksimal 200 KB."] };
  }

  const firstLine = source.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const delimiter = ([",", ";", "\t"] as const).reduce((best, candidate) => {
    const count = firstLine.split(candidate).length - 1;
    const bestCount = firstLine.split(best).length - 1;
    return count > bestCount ? candidate : best;
  }, ",");

  let records: string[][];
  try {
    records = parseRecords(source, delimiter);
  } catch (error) {
    return { rows: [], errors: [error instanceof Error ? error.message : "File CSV tidak terbaca."] };
  }
  if (records.length < 2) return { rows: [], errors: ["CSV perlu baris judul kolom dan minimal satu produk."] };

  const columns = new Map<string, number>();
  records[0].forEach((header, index) => {
    const field = HEADER_ALIASES[normalizeHeader(header)];
    if (field && !columns.has(field)) columns.set(field, index);
  });
  if (!columns.has("name") || !columns.has("price")) {
    return { rows: [], errors: ["Kolom wajib belum ada. Gunakan judul Nama dan Harga."] };
  }

  const errors: string[] = [];
  const rows: ImportedCatalogRow[] = [];
  const dataRecords = records.slice(1);
  if (dataRecords.length > MAX_IMPORTED_ROWS) {
    errors.push("Maksimal 100 baris per impor. Pisahkan daftar menjadi beberapa file.");
  }
  for (let index = 0; index < Math.min(dataRecords.length, MAX_IMPORTED_ROWS); index += 1) {
    const values = dataRecords[index];
    const get = (field: keyof Omit<ImportedCatalogRow, "sourceRow">) =>
      values[columns.get(field) ?? -1]?.trim() ?? "";
    const name = get("name");
    const price = parseRupiah(get("price"));
    const sourceRow = index + 2;
    if (!name && !get("price")) continue;
    if (name.length < 3 || name.length > 100) {
      errors.push(`Baris ${sourceRow}: nama produk perlu 3–100 karakter.`);
      continue;
    }
    if (price === null) {
      errors.push(`Baris ${sourceRow}: harga perlu angka minimal Rp1.000.`);
      continue;
    }
    const leadTimeRaw = get("leadTimeDays");
    const leadTimeDays = leadTimeRaw ? Number(leadTimeRaw) : 0;
    if (!Number.isInteger(leadTimeDays) || leadTimeDays < 0 || leadTimeDays > 30) {
      errors.push(`Baris ${sourceRow}: waktu persiapan harus 0–30 hari.`);
      continue;
    }
    rows.push({
      name,
      price,
      categoryName: get("categoryName").slice(0, 80),
      description: get("description").slice(0, 4_000),
      leadTimeDays,
      sourceRow,
    });
  }

  return { rows, errors };
}

export const CATALOG_CSV_TEMPLATE = [
  "Nama,Harga,Kategori,Deskripsi,Waktu Persiapan",
  'Buket Mawar,250000,Buket,"12 tangkai mawar merah",2',
  'Hampers Lebaran,175000,Hampers,"Isi bisa disesuaikan",3',
].join("\n");
