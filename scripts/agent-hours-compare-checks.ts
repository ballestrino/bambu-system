import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { compareEmployeeHours, type CompareVisit } from "../lib/agent/hours-compare";
import { parseSheetTime, readHoursRows, resolveHoursColumns, type HoursRow } from "../lib/agent/hours-sheet";
import { findEmployeesByName } from "../lib/agent/hours-visits";
import { readWorkbook } from "../lib/agent/spreadsheet-read";
import { AGENT_TOOL_CATALOG } from "../lib/agent/tool-catalog";
import { generalSkill } from "../lib/agent/skills/general";
import { buildHoursWorkbook } from "./agent-sheet-read-checks";

// Feature 79: las filas de una hoja de horas y la comparación con las visitas.
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");

// --- Columnas por encabezado (con o sin tildes) o las que nombra el modelo.
assert.deepEqual(resolveHoursColumns(["Semana", "FECHA", "Día", "Lugar / cliente", "Entrada", "Salida", "Horas", "Extra"], {}), {
  date: 1, place: 3, start: 4, end: 5, hours: 6, extra: 7,
});
assert.equal(resolveHoursColumns(["Día trabajado", "Cliente", "Total"], { date: "día trabajado" }).date, 0);
assert.deepEqual(["9:30", "09.30", "9", "9 h", 0.375, "25:00", "hola"].map(parseSheetTime), ["09:30", "09:30", "09:00", "09:00", "09:00", null, null]);

// --- La empleada de cada hoja: los nombres del sistema son cortos.
const staff = ["Ana Leticia", "Andrea", "Lorena", "Mariana", "María José", "María Inés"].map((name, index) => ({ id: String(index), name }));
const who = (name: string) => findEmployeesByName(staff, name).map((employee) => employee.name);
assert.deepEqual(who("Ana Machado"), ["Ana Leticia"], "mismo primer nombre");
assert.deepEqual(who("Andrea Rozas"), ["Andrea"], "su nombre dentro del de la hoja");
assert.deepEqual(who("lorena"), ["Lorena"]);
assert.deepEqual(who("Ana"), ["Ana Leticia"]);
assert.deepEqual(who("María"), ["María José", "María Inés"], "dos: la tool pregunta");
assert.deepEqual(who("Rosa Pérez"), []);

// --- Filas: Extra vale si Horas está vacía; las horas de entrada y salida aparte.
const { rows } = readHoursRows(readWorkbook(buildHoursWorkbook()).sheets[0]);
assert.deepEqual(rows.map((row) => [row.line, row.date, row.place, row.start, row.end, row.hours, row.span]), [
  [3, "2026-11-02", "Oficinas", "09:00", "12:00", 3, 3],
  [5, "2026-11-02", "Edificio B. del Pino", "12:30", "15:30", 3, 3],
  [6, "2026-11-03", "Edificio Cronos", "09:00", "12:00", 3, 3],
]);

// --- La comparación, un caso por tipo de diferencia.
const row = (line: number, date: string, place: string, start: string | null, end: string | null, hours: number | null): HoursRow => ({
  line, date, place, start, end, hours,
  span: start && end ? (Number(end.slice(0, 2)) * 60 + Number(end.slice(3)) - Number(start.slice(0, 2)) * 60 - Number(start.slice(3))) / 60 : null,
});
const visit = (id: string, date: string, job: string, start: string, end: string, status = "DONE", actual: [string, string] | null = [start, end]): CompareVisit => ({
  id, date, job, place: job, status, start, end,
  actualStart: actual?.[0] ?? null, actualEnd: actual?.[1] ?? null,
  hours: status === "DONE" && actual ? (Number(actual[1].slice(0, 2)) * 60 + Number(actual[1].slice(3)) - Number(actual[0].slice(0, 2)) * 60 - Number(actual[0].slice(3))) / 60 : 0,
});
const result = compareEmployeeHours(
  [
    row(2, "2026-11-02", "Oficinas", "09:00", "12:00", 3), // igual
    row(3, "2026-11-02", "Edificio B. del Pino", "12:30", "15:30", 3), // realizada con 2 h
    row(4, "2026-11-03", "Cronos", "09:00", "12:00", 3), // programada, sin registrar
    row(5, "2026-11-04", "Particular (Gabi)", "09:00", "12:00", 3), // sin visita
    row(6, "2026-11-05", "Liber Arce", null, null, null), // sin horas, sin visita
    row(7, "2026-11-06", "Edificio Minas", "12:30", "14:30", 2.5), // mal sumada y cancelada
  ],
  [
    visit("v1", "2026-11-02", "Oficinas", "09:00", "12:00"),
    visit("v2", "2026-11-02", "Edificio Bulevar del Pino", "12:30", "15:30", "DONE", ["12:30", "14:30"]),
    visit("v3", "2026-11-03", "Edificio Cronos", "09:00", "12:00", "SCHEDULED", null),
    visit("v4", "2026-11-06", "Edificio Minas", "12:30", "14:30", "CANCELED", null),
    visit("v5", "2026-11-05", "Laboratorio", "14:00", "17:00"), // realizada, no está en la planilla
    visit("v6", "2026-11-05", "DJN", "18:00", "19:00", "SCHEDULED", null), // programada, no está
    visit("v7", "2026-11-28", "Oficinas", "09:00", "12:00", "SCHEDULED", null), // después de la última fila: no cuenta
  ],
  "2026-11-30"
);
const kinds = result.issues.map((issue) => [issue.kind, issue.line ?? issue.visit?.id]);
assert.deepEqual(kinds, [
  ["different_hours", 3],
  ["not_registered", 4],
  ["missing_in_system", 5],
  ["no_hours_in_sheet", 6],
  ["missing_in_sheet", "v5"],
  ["pending_not_in_sheet", "v6"],
  ["canceled_in_system", 7],
  ["sum_mismatch", 7],
]);
assert.equal(result.issues[0].visit?.id, "v2", "B. del Pino con Bulevar del Pino por horario y nombre");
assert.deepEqual([result.sheetHours, result.systemHours, result.difference, result.matched], [14.5, 8, 6.5, 4]);
// Solo el horario no alcanza: "Horacio" no se aparea con Punta Gorda.
assert.deepEqual(
  compareEmployeeHours([row(2, "2026-11-23", "Horacio", "13:00", "16:00", 3)], [visit("p", "2026-11-23", "Florencia Punta Gorda", "13:30", "16:30", "SCHEDULED", null)], "2026-11-30").issues.map((issue) => issue.kind),
  ["missing_in_system", "pending_not_in_sheet"]
);
// "DJN" con "Jan de Nul": otro nombre, pero entran a la misma hora.
assert.equal(compareEmployeeHours([row(2, "2026-11-03", "DJN", "14:00", "17:00", 3)], [visit("j", "2026-11-03", "Jan de Nul", "14:00", "17:00")], "2026-11-30").matched, 1);
// Una visita futura que no está en la hoja no es un problema.
assert.equal(compareEmployeeHours([row(2, "2026-11-02", "Oficinas", "09:00", "12:00", 3)], [visit("f", "2026-11-02", "Oficinas", "09:00", "12:00", "SCHEDULED", null), visit("g", "2026-12-10", "X", "09:00", "10:00", "SCHEDULED", null)], "2026-11-01").issues.length, 1);

// --- Fuente: la tool solo lee, está en General y en el catálogo, y la ruta
// valida el ZIP y descarga la planilla con su nombre.
const hours = read("lib/agent/tools/hours.ts");
assert.doesNotMatch(hours, /\bdb\.|propose|update|create\(/, "compareHoursSheet no escribe");
assert.match(hours, /getOwnedAttachment\(input\.attachmentId, ctx\.actorId\)/, "solo la planilla de quien pregunta");
assert.equal(AGENT_TOOL_CATALOG.compareHoursSheet.kind, "read");
assert.ok(generalSkill.tools.includes("compareHoursSheet"));
assert.match(generalSkill.instructions, /compareHoursSheet/);
const upload = read("app/api/agent/attachments/route.ts");
assert.match(upload, /hasZipSignature\(data\)[\s\S]*parseSpreadsheet\(data\)/);
assert.match(read("app/api/agent/attachments/[id]/route.ts"), /Content-Disposition/);
assert.match(read("lib/agent/turn.ts"), /mediaTypes: getAttachmentMediaTypes\(userMessage\.parts\)/);
