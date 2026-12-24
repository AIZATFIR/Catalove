export interface ImportedCatalogRow {
  name: string;
  price: number;
  categoryName: string;
  description: string;
  leadTimeDays: number;
  sourceRow: number;
}

export interface InvalidCatalogImportRow {
  name: string;
  price: string;
  categoryName: string;
  description: string;
  leadTimeDays: string;
  sourceRow: number;
  issues: string[];
}

export type CatalogImportField = "name" | "price" | "categoryName" | "description" | "leadTimeDays";
export type CatalogImportMapping = Partial<Record<CatalogImportField, string>>;
export const CATALOG_IMPORT_FIELDS: ReadonlyArray<{ field: CatalogImportField; label: string; required?: boolean }> = [
  { field: "name", label: "Nama produk", required: true },
  { field: "price", label: "Harga", required: true },
  { field: "categoryName", label: "Kategori" },
  { field: "description", label: "Deskripsi" },
  { field: "leadTimeDays", label: "Waktu persiapan" },
];

export interface CatalogCsvImportResult {
  rows: ImportedCatalogRow[];
  invalidRows: InvalidCatalogImportRow[];
  errors: string[];
  headers: string[];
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

export function suggestCatalogImportMapping(headers: readonly string[]): CatalogImportMapping {
  const mapping: CatalogImportMapping = {};
  for (const header of headers) {
    const field = HEADER_ALIASES[normalizeHeader(header)];
    if (field && !mapping[field]) mapping[field] = header;
  }
  return mapping;
}

function parseRupiah(value: string): number | null {
  if (/[\-−]/.test(value)) return null;
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return null;
  const amount = Number(digits);
  return Number.isSafeInteger(amount) && amount >= 1_000 && amount <= 999_999_999_999 ? amount : null;
}

export function parseCatalogCsv(source: string, mapping: CatalogImportMapping = {}): CatalogCsvImportResult {
  if (new TextEncoder().encode(source).byteLength > MAX_CSV_BYTES) {
    return { rows: [], invalidRows: [], errors: ["File CSV terlalu besar. Maksimal 200 KB."], headers: [] };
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
    return { rows: [], invalidRows: [], errors: [error instanceof Error ? error.message : "File CSV tidak terbaca."], headers: [] };
  }
  if (records.length < 2) return { rows: [], invalidRows: [], errors: ["CSV perlu baris judul kolom dan minimal satu produk."], headers: records[0] ?? [] };

  const headers = records[0].map((header) => header.replace(/^\uFEFF/, "").trim());
  const columns = new Map<string, number>();
  headers.forEach((header, index) => {
    const field = HEADER_ALIASES[normalizeHeader(header)];
    if (field && !columns.has(field)) columns.set(field, index);
  });
  for (const { field } of CATALOG_IMPORT_FIELDS) {
    if (Object.hasOwn(mapping, field)) {
      const selectedHeader = mapping[field];
      if (!selectedHeader) {
        columns.delete(field);
        continue;
      }
      const index = headers.indexOf(selectedHeader);
      if (index >= 0) columns.set(field, index);
    }
  }
  if (!columns.has("name") || !columns.has("price")) {
    return { rows: [], invalidRows: [], errors: ["Pilih kolom untuk nama produk dan harga sebelum melanjutkan."], headers };
  }

  const errors: string[] = [];
  const rows: ImportedCatalogRow[] = [];
  const invalidRows: InvalidCatalogImportRow[] = [];
  const slugRows = new Map<string, number>();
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
    const rowIssues: string[] = [];
    if (name.length < 3 || name.length > 100) rowIssues.push("Nama produk perlu 3–100 karakter.");
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const previousRow = slugRows.get(slug);
    if (slug && previousRow !== undefined) {
      rowIssues.push(`Nama menghasilkan slug yang sama dengan baris ${previousRow}; ubah salah satu nama.`);
    } else if (slug) {
      slugRows.set(slug, sourceRow);
    }
    if (price === null) rowIssues.push("Harga perlu angka minimal Rp1.000.");
    const leadTimeRaw = get("leadTimeDays");
    const leadTimeDays = leadTimeRaw ? Number(leadTimeRaw) : 0;
    if (!Number.isInteger(leadTimeDays) || leadTimeDays < 0 || leadTimeDays > 30) rowIssues.push("Waktu persiapan harus 0–30 hari.");
    if (rowIssues.length) {
      errors.push(...rowIssues.map((issue) => `Baris ${sourceRow}: ${issue}`));
      invalidRows.push({ name, price: get("price"), categoryName: get("categoryName").slice(0, 80), description: get("description").slice(0, 4_000), leadTimeDays: leadTimeRaw, sourceRow, issues: rowIssues });
      continue;
    }
    rows.push({
      name,
      price: price!,
      categoryName: get("categoryName").slice(0, 80),
      description: get("description").slice(0, 4_000),
      leadTimeDays,
      sourceRow,
    });
  }

  return { rows, invalidRows, errors, headers };
}

export const CATALOG_CSV_TEMPLATE = [
  "Nama,Harga,Kategori,Deskripsi,Waktu Persiapan",
  'Buket Mawar,250000,Buket,"12 tangkai mawar merah",2',
  'Hampers Lebaran,175000,Hampers,"Isi bisa disesuaikan",3',
].join("\n");
