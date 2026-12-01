import "dotenv/config";

import { readFileSync } from "node:fs";
import { basename } from "node:path";

import { PrismaClient } from "@prisma/client";

import { compareEmployeeHours } from "../lib/agent/hours-compare";
import { readHoursRows } from "../lib/agent/hours-sheet";
import { findEmployeesByName, localDayTime, toCompareVisit } from "../lib/agent/hours-visits";
import { getZonedMonthRange } from "../lib/agent/month";
import { parseSpreadsheet } from "../lib/agent/spreadsheet-read";
import { formatSpreadsheetForModel } from "../lib/agent/spreadsheet-text";

// Smoke de la 79, solo lectura: una planilla de horas real contra las visitas
// de la base de DATABASE_URL, como compareHoursSheet (una hoja por empleada,
// la empleada por el nombre de la hoja). Muestra lo que vería el modelo y la
// comparación; con un día, las filas, visitas y diferencias de ese día.
// Uso: pnpm exec tsx scripts/smoke-agent-hours.ts <archivo.xlsx> AAAA-MM [AAAA-MM-DD]
const db = new PrismaClient();

const main = async () => {
  const [path, month, day] = process.argv.slice(2);
  if (!path || !/^\d{4}-\d{2}$/.test(month ?? "")) throw new Error("Uso: smoke-agent-hours.ts <archivo.xlsx> AAAA-MM");
  console.log(`Base: ${new URL(process.env.DATABASE_URL ?? "postgres://sin-base").hostname} · solo lectura`);
  const workbook = await parseSpreadsheet(new Uint8Array(readFileSync(path)));
  const text = formatSpreadsheetForModel({ filename: basename(path), id: "smoke", workbook });
  console.log(`Texto para el modelo: ${text.length} caracteres\n${text.split("\n").slice(0, 4).join("\n")}\n…`);

  const range = getZonedMonthRange(month);
  const employees = await db.employee.findMany({ select: { id: true, name: true } });
  const today = localDayTime(new Date()).date;
  for (const sheet of workbook.sheets) {
    const found = findEmployeesByName(employees, sheet.name);
    if (found.length !== 1) {
      console.log(`\n${sheet.name}: ${found.length ? `ambigua (${found.map((employee) => employee.name).join(", ")})` : "no hay empleada"}`);
      continue;
    }
    const visits = await db.jobOccurrence.findMany({
      where: {
        archivedAt: null,
        employees: { some: { employeeId: found[0].id } },
        scheduledStartAt: { gte: range.start, lte: range.end },
        NOT: { job: { archivedAt: { not: null } }, status: "SCHEDULED" },
      },
      select: {
        id: true, status: true, scheduledStartAt: true, scheduledEndAt: true, actualStartAt: true, actualEndAt: true,
        job: { select: { name: true, scheduleName: true, serviceAddress: true, serviceLocation: true } },
      },
      orderBy: { scheduledStartAt: "asc" },
    });
    const rows = readHoursRows(sheet).rows.filter((row) => row.date?.startsWith(month));
    const result = compareEmployeeHours(rows, visits.map(toCompareVisit), today);
    console.log(`\n${sheet.name} → ${found[0].name}: planilla ${result.sheetHours} h · sistema ${result.systemHours} h · diferencia ${result.difference} h · ${result.rows} filas, ${visits.length} visitas, ${result.matched} apareadas`);
    console.log(Object.entries(result.counts).filter(([, count]) => count).map(([kind, count]) => `${kind} ${count}`).join(" · ") || "sin diferencias");
    if (day) {
      console.log(rows.filter((row) => row.date === day), visits.map(toCompareVisit).filter((visit) => visit.date === day));
    }
    for (const issue of result.issues.filter((item) => !day || item.date === day).slice(0, day ? 50 : 8)) {
      console.log(`  ${issue.date} ${issue.kind} · fila ${issue.line ?? "-"} ${issue.place ?? ""} ${issue.sheet ? JSON.stringify(issue.sheet) : ""} ${issue.visit ? `→ ${issue.visit.job} ${issue.visit.status} ${issue.visit.start}-${issue.visit.end} ${issue.visit.hours} h` : ""}`);
    }
  }
};

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
