import "server-only";

import { tool } from "ai";

import { getAgentOccurrences } from "@/data/agent/occurrences";
import { getEmployees } from "@/data/ops/employees";
import { getOwnedAttachment } from "@/lib/agent/attachment-store";
import { compareEmployeeHours } from "@/lib/agent/hours-compare";
import { normalizeText, readHoursRows } from "@/lib/agent/hours-sheet";
import { findEmployeesByName, localDayTime, toCompareVisit } from "@/lib/agent/hours-visits";
import { formatMonthLabel, getCurrentMonthKey, getZonedMonthRange } from "@/lib/agent/month";
import { parseSpreadsheet } from "@/lib/agent/spreadsheet-read";
import { isAgentSpreadsheetMediaType } from "@/lib/agent/spreadsheet-rules";
import type { AgentToolContext } from "@/lib/agent/tools/context";
import { runTool, toolError, toolOk } from "@/lib/agent/tool-result";
import { compareHoursSheetInputSchema } from "@/schemas/agent-hours-tools";

// Lista que va al modelo y a la tarjeta, por empleada.
const MAX_ISSUES = 60;

// Planilla de horas contra el sistema (docs/agent.md, "Planillas de horas").
// Solo lee: corregir se propone con las tarjetas de visitas.
export const createHoursTools = (ctx: AgentToolContext) => ({
  compareHoursSheet: tool({
    description:
      "Compara una planilla de horas adjunta (una hoja por empleada) con las visitas de cada empleada en el mes: horas de la planilla contra horas del sistema (visitas realizadas con horario real, lo que paga sueldos) y la lista de lo que no cierra: filas sin visita, visitas sin registrar, canceladas, horas distintas, visitas realizadas que no están en la planilla y filas sin horas o mal sumadas. No guarda nada.",
    inputSchema: compareHoursSheetInputSchema,
    execute: (input) =>
      runTool("compareHoursSheet", async () => {
        const file = await getOwnedAttachment(input.attachmentId, ctx.actorId);
        if (!file || !isAgentSpreadsheetMediaType(file.mediaType)) {
          return toolError("not_found", "No encuentro esa planilla: pedile al usuario que la adjunte de nuevo.");
        }
        const workbook = await parseSpreadsheet(file.data);
        const month = input.month ?? getCurrentMonthKey();
        const range = getZonedMonthRange(month);
        const staff = await getEmployees({ includeArchived: true });
        if ("error" in staff) return toolError("read_failed", "No se pudieron leer las empleadas.");
        const today = localDayTime(new Date()).date;
        const named = { date: input.dateColumn, place: input.placeColumn, start: input.startColumn, end: input.endColumn, hours: input.hoursColumn, extra: input.extraColumn };

        const employees = await Promise.all(
          input.sheets.map(async (entry) => {
            const sheet = workbook.sheets.find((item) => normalizeText(item.name) === normalizeText(entry.sheet));
            if (!sheet) return { sheet: entry.sheet, error: `No hay una hoja «${entry.sheet}» en la planilla.` };
            const found = findEmployeesByName(staff.employees, entry.employee);
            if (found.length !== 1) {
              const names = found.map((employee) => employee.name).join(", ");
              return { sheet: entry.sheet, error: found.length ? `«${entry.employee}» puede ser ${names}: preguntá cuál.` : `No hay una empleada «${entry.employee}».` };
            }
            const { columns, rows } = readHoursRows(sheet, named);
            if (columns.date === -1) return { sheet: entry.sheet, error: "No encuentro la columna de la fecha: decime cuál es." };
            const visits = await getAgentOccurrences({ start: range.start, end: range.end, employeeId: found[0].id });
            const comparison = compareEmployeeHours(rows.filter((row) => row.date?.startsWith(month)), visits.map(toCompareVisit), today);
            return {
              sheet: sheet.name,
              employee: { id: found[0].id, name: found[0].name },
              ...comparison,
              issues: comparison.issues.slice(0, MAX_ISSUES),
              truncated: comparison.issues.length > MAX_ISSUES,
            };
          })
        );
        return toolOk({ card: "hours-comparison" as const, month, monthLabel: formatMonthLabel(month), file: file.filename, employees });
      }),
  }),
});
