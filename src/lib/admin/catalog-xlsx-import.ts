import { parseCatalogCsv, type CatalogCsvImportResult } from "@/lib/admin/catalog-csv-import";

const MAX_XLSX_BYTES = 200_000;
const MAX_XLSX_COLUMNS = 50;

function toCsvCell(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return "";
}

function quoteCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/** Parse a small seller workbook locally in the browser; nothing is uploaded here. */
export async function parseCatalogXlsx(data: ArrayBuffer): Promise<CatalogCsvImportResult> {
  if (data.byteLength > MAX_XLSX_BYTES) {
    return { rows: [], errors: ["File XLSX terlalu besar. Maksimal 200 KB."] };
  }

  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(data, {
      type: "array",
      sheetRows: 101,
      cellFormula: true,
      cellHTML: false,
      bookVBA: false,
    });
    const visibleIndex = workbook.Workbook?.Sheets?.findIndex((sheet) => !sheet.Hidden);
    if (visibleIndex === -1) return { rows: [], errors: ["Workbook tidak memiliki sheet produk yang terlihat."] };
    const sheetName = workbook.SheetNames[visibleIndex ?? 0];
    if (!sheetName) return { rows: [], errors: ["Workbook tidak memiliki sheet produk yang bisa dibaca."] };

    const sheet = workbook.Sheets[sheetName];
    const reference = sheet["!ref"];
    if (!reference) return { rows: [], errors: ["Sheet produk masih kosong."] };
    const range = XLSX.utils.decode_range(reference);
    if (range.e.c + 1 > MAX_XLSX_COLUMNS) {
      return { rows: [], errors: ["Sheet terlalu lebar. Maksimal 50 kolom."] };
    }

    const records = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: true,
      defval: "",
      blankrows: false,
      range: 0,
    });
    const safeRecords = records.slice(0, 101).map((row, rowIndex) =>
      row.slice(0, MAX_XLSX_COLUMNS).map((value, columnIndex) => {
        const address = XLSX.utils.encode_cell({ r: rowIndex, c: columnIndex });
        const cell = sheet[address];
        // Do not trust cached formula results as seller-entered product data.
        if (cell && typeof cell === "object" && "f" in cell && cell.f) return "";
        return toCsvCell(value);
      })
    );
    const csv = safeRecords.map((row) => row.map(quoteCsvCell).join(",")).join("\n");
    return parseCatalogCsv(csv);
  } catch {
    return { rows: [], errors: ["File XLSX belum bisa dibaca. Coba simpan ulang sebagai .xlsx tanpa kata sandi."] };
  }
}
