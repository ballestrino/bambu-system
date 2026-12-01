import type { CellValue, Workbook } from "exceljs";

import {
  SPREADSHEET_MAX_COLUMNS,
  SPREADSHEET_MAX_ROWS,
  SPREADSHEET_MAX_SHEETS,
} from "@/lib/agent/spreadsheet-rules";

// Lee un .xlsx (feature 79) a celdas simples: texto, número, booleano o null.
// Una fecha sale "AAAA-MM-DD", una hora sola "HH:MM" (Excel la guarda como un
// día del 30/12/1899) y una fórmula, su resultado. Lo usan la ruta (para ver
// que se lee), el historial del modelo y compareHoursSheet.
export type SheetCell = string | number | boolean | null;

export type ParsedSheet = {
  name: string;
  header: string[];
  // Sin el encabezado ni las filas vacías; cada una con su número de fila de Excel.
  rows: { line: number; cells: SheetCell[] }[];
  rowCount: number;
  truncated: boolean;
};

export type ParsedWorkbook = { sheetCount: number; sheets: ParsedSheet[] };

const pad = (value: number) => String(value).padStart(2, "0");

// Excel guarda las fechas como números: la conversión deja milisegundos de
// más o de menos, así que se redondea al minuto.
export const formatExcelDate = (value: Date) => {
  const date = new Date(Math.round(value.getTime() / 60_000) * 60_000);
  const time = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
  if (date.getUTCFullYear() < 1900) return time;
  const day = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  return time === "00:00" ? day : `${day} ${time}`;
};

export const toSheetCell = (value: CellValue | undefined): SheetCell => {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return formatExcelDate(value);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") return value.trim() || null;
  if ("result" in value) return toSheetCell(value.result as CellValue);
  if ("richText" in value) return value.richText.map((part) => part.text).join("").trim() || null;
  if ("text" in value) return String(value.text).trim() || null;
  if ("error" in value) return String(value.error);
  return null;
};

const isEmpty = (cells: SheetCell[]) => cells.every((cell) => cell === null);

// El encabezado es la primera fila (de las 10 primeras) con dos o más textos.
const findHeader = (rows: { line: number; cells: SheetCell[] }[]) =>
  rows.slice(0, 10).findIndex((row) => row.cells.filter((cell) => typeof cell === "string").length >= 2);

const columnName = (index: number) => String.fromCharCode(65 + (index % 26)).repeat(Math.floor(index / 26) + 1);

export const readWorkbook = (workbook: Workbook): ParsedWorkbook => ({
  sheetCount: workbook.worksheets.length,
  sheets: workbook.worksheets.slice(0, SPREADSHEET_MAX_SHEETS).map((sheet) => {
    const all: { line: number; cells: SheetCell[] }[] = [];
    sheet.eachRow({ includeEmpty: false }, (row, line) => {
      const cells = Array.from({ length: SPREADSHEET_MAX_COLUMNS }, (_, index) => toSheetCell(row.getCell(index + 1).value));
      if (!isEmpty(cells)) all.push({ line, cells });
    });
    const headerIndex = findHeader(all);
    const body = headerIndex === -1 ? all : all.slice(headerIndex + 1);
    const width = Math.max(
      0,
      ...[headerIndex === -1 ? [] : all[headerIndex].cells, ...body.map((row) => row.cells)].map(
        (cells) => cells.findLastIndex((cell) => cell !== null) + 1
      )
    );
    const header = Array.from({ length: width }, (_, index) => {
      const cell = headerIndex === -1 ? null : all[headerIndex].cells[index];
      return cell === null ? columnName(index) : String(cell);
    });
    return {
      name: sheet.name,
      header,
      rows: body.slice(0, SPREADSHEET_MAX_ROWS).map((row) => ({ line: row.line, cells: row.cells.slice(0, width) })),
      rowCount: body.length,
      truncated: body.length > SPREADSHEET_MAX_ROWS,
    };
  }),
});

// Los bytes de un .xlsx. Tira si no es una planilla que exceljs pueda abrir.
export const parseSpreadsheet = async (data: Uint8Array): Promise<ParsedWorkbook> => {
  const excel = (await import("exceljs")) as typeof import("exceljs") & { default?: typeof import("exceljs") };
  const workbook = new (excel.default?.Workbook ?? excel.Workbook)();
  await workbook.xlsx.load(Buffer.from(data) as unknown as ArrayBuffer);
  return readWorkbook(workbook);
};
