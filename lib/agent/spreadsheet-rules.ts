// Planillas Excel del composer (feature 79): se suben como las imágenes, una
// por pedido, y el modelo las recibe como una tabla de texto. Puro: lo usan
// el navegador, la ruta, el historial del modelo y el check.

export const AGENT_SPREADSHEET_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Lo que acepta el selector de archivos. Solo .xlsx: exceljs no lee el .xls
// viejo; desde Excel o Google Sheets se guarda como .xlsx.
export const AGENT_SPREADSHEET_ACCEPT = `.xlsx,${AGENT_SPREADSHEET_MEDIA_TYPE}`;

export const AGENT_MAX_SPREADSHEETS = 2;

// Como una imagen: cada una en su pedido, lejos del corte de 4,5 MB de
// Vercel. Una planilla de horas de un mes pesa unos 10 KB.
export const AGENT_SPREADSHEET_MAX_BYTES = 3 * 1024 * 1024;

// Lo que ve el modelo de una planilla. Las horas de un mes de una empleada son
// unas 40 filas; 300 por hoja y 60.000 caracteres (unos 20.000 tokens) dejan
// margen sin mandar una base de datos entera en cada turno.
export const SPREADSHEET_MAX_SHEETS = 20;
export const SPREADSHEET_MAX_ROWS = 300;
export const SPREADSHEET_MAX_COLUMNS = 20;
export const SPREADSHEET_MAX_CHARS = 60_000;

// Las planillas del historial que el modelo ve enteras: las dos más nuevas.
export const MAX_HISTORY_SPREADSHEETS = 2;

export const isAgentSpreadsheetMediaType = (value: string) => value === AGENT_SPREADSHEET_MEDIA_TYPE;

export const isSpreadsheetFileName = (name: string) => /\.xlsx$/i.test(name.trim());

// Un .xlsx es un ZIP: empieza con "PK\x03\x04".
export const hasZipSignature = (data: Uint8Array) =>
  data.length > 4 && data[0] === 0x50 && data[1] === 0x4b && data[2] === 0x03 && data[3] === 0x04;

export const SPREADSHEET_TOO_LARGE_MESSAGE = "La planilla pesa más de 3 MB.";
export const SPREADSHEET_FORMAT_MESSAGE = "Solo se pueden subir planillas de Excel (.xlsx).";
export const SPREADSHEET_UNREADABLE_MESSAGE = "No se pudo leer la planilla: guardala de nuevo como .xlsx y probá otra vez.";
export const TOO_MANY_SPREADSHEETS_MESSAGE = `Podés adjuntar hasta ${AGENT_MAX_SPREADSHEETS} planillas por mensaje.`;
