import type { ParsedSheet, SheetCell } from "@/lib/agent/spreadsheet-read";

// Las filas de una hoja de horas (feature 79): fecha, lugar, entrada, salida
// y horas, con las columnas que nombró el modelo o las que se reconocen por
// el encabezado. Puro: lo prueba el check.
export type HoursColumns = {
  date: string | null;
  place: string | null;
  start: string | null;
  end: string | null;
  hours: string | null;
  extra: string | null;
};

export type HoursRow = {
  line: number;
  date: string | null;
  place: string;
  start: string | null;
  end: string | null;
  // Horas escritas (Horas o, si está vacía, Extra) y las que dan entrada y salida.
  hours: number | null;
  span: number | null;
};

export const normalizeText = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const GUESSES: Record<keyof HoursColumns, RegExp> = {
  date: /^(fecha|dia fecha|fecha dia)$/,
  place: /(lugar|cliente|trabajo|servicio|direccion)/,
  start: /^(entrada|inicio|desde|hora entrada|ingreso)$/,
  end: /^(salida|fin|hasta|hora salida|egreso)$/,
  hours: /^(horas?|total|total horas|hs)$/,
  extra: /^(extra|extras|horas extra)$/,
};

// El índice de cada columna: la que nombró el modelo o, si no, la primera
// cuyo encabezado se reconoce.
export const resolveHoursColumns = (header: string[], named: Partial<HoursColumns>) => {
  const normalized = header.map(normalizeText);
  const find = (key: keyof HoursColumns) => {
    const name = named[key];
    if (name) return normalized.indexOf(normalizeText(name));
    return normalized.findIndex((text) => GUESSES[key].test(text));
  };
  return { date: find("date"), place: find("place"), start: find("start"), end: find("end"), hours: find("hours"), extra: find("extra") };
};

const pad = (value: number) => String(value).padStart(2, "0");

// "2026-11-02", "2/11/2026" o "02-11-26".
export const parseSheetDate = (cell: SheetCell) => {
  if (typeof cell !== "string") return null;
  const iso = cell.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const local = cell.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (!local) return null;
  const year = local[3].length === 2 ? `20${local[3]}` : local[3];
  return `${year}-${pad(Number(local[2]))}-${pad(Number(local[1]))}`;
};

// "09:00", "9:30", "9.30", "9 h" o una fracción del día (Excel sin formato).
export const parseSheetTime = (cell: SheetCell) => {
  if (typeof cell === "number" && cell >= 0 && cell < 1) {
    const minutes = Math.round(cell * 24 * 60);
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  }
  if (typeof cell !== "string") return null;
  const match = cell.match(/(?:^|\s)(\d{1,2})(?:[:.h](\d{2}))?\s*(?:h|hs)?$/i);
  if (!match || Number(match[1]) > 23 || Number(match[2] ?? 0) > 59) return null;
  return `${pad(Number(match[1]))}:${match[2] ?? "00"}`;
};

export const parseSheetHours = (cell: SheetCell) => {
  if (typeof cell === "number") return cell >= 0 && cell <= 24 ? cell : null;
  if (typeof cell !== "string") return null;
  const value = Number(cell.replace(",", ".").replace(/\s*(h|hs|horas?)$/i, ""));
  return Number.isFinite(value) && value >= 0 && value <= 24 ? value : null;
};

export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const round = (value: number) => Math.round(value * 100) / 100;

export const readHoursRows = (sheet: ParsedSheet, named: Partial<HoursColumns> = {}) => {
  const columns = resolveHoursColumns(sheet.header, named);
  const at = (cells: SheetCell[], index: number) => (index === -1 ? null : cells[index] ?? null);
  const rows: HoursRow[] = sheet.rows.flatMap(({ cells, line }) => {
    const date = parseSheetDate(at(cells, columns.date));
    if (!date) return [];
    const start = parseSheetTime(at(cells, columns.start));
    const end = parseSheetTime(at(cells, columns.end));
    const span = start && end && minutesOf(end) > minutesOf(start) ? round((minutesOf(end) - minutesOf(start)) / 60) : null;
    const hours = parseSheetHours(at(cells, columns.hours)) ?? parseSheetHours(at(cells, columns.extra));
    const place = at(cells, columns.place);
    return [{ line, date, place: place === null ? "" : String(place), start, end, hours, span }];
  });
  return { columns, rows };
};
