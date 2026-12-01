import { ClipboardCheck } from "lucide-react";

import { AgentCard, CardNote } from "@/components/agent/cards/agent-card";
import { formatHours } from "@/components/agent/format";
import type { HoursCardData } from "@/components/agent/types";
import type { HoursIssue, HoursIssueKind } from "@/lib/agent/hours-compare";
import { cn } from "@/lib/utils";

const ISSUE_LABELS: Record<HoursIssueKind, string> = {
  missing_in_system: "No está en el sistema",
  not_registered: "Sin registrar en el sistema",
  canceled_in_system: "Cancelada en el sistema",
  different_hours: "Horas distintas",
  missing_in_sheet: "Realizada, falta en la planilla",
  pending_not_in_sheet: "Programada, no está en la planilla",
  no_hours_in_sheet: "Fila sin horas",
  sum_mismatch: "Horas mal sumadas en la planilla",
};

// Las columnas de horas: sin cortar "106,5 h" y con aire entre una y otra.
const number = "whitespace-nowrap py-0.5 pl-2 text-right align-top font-normal";

const day = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;
const range = (start: string | null, end: string | null) => (start && end ? `${start}–${end}` : null);

const IssueLine = ({ issue }: { issue: HoursIssue }) => {
  const sheet = issue.sheet && [range(issue.sheet.start, issue.sheet.end), issue.sheet.hours === null ? null : formatHours(issue.sheet.hours)].filter(Boolean).join(" · ");
  const visit = issue.visit && `${issue.visit.job} · ${range(issue.visit.start, issue.visit.end)} · ${formatHours(issue.visit.hours)}`;
  return (
    <li className="space-y-0.5 py-1">
      <p>
        <span className="font-medium tabular-nums">{day(issue.date)}</span> · {ISSUE_LABELS[issue.kind]}
        {issue.line ? <span className="text-muted-foreground"> · fila {issue.line}</span> : null}
      </p>
      {issue.sheet ? <p className="text-muted-foreground">Planilla: {[issue.place, sheet].filter(Boolean).join(" · ") || "sin datos"}</p> : null}
      {visit ? <p className="text-muted-foreground">Sistema: {visit}</p> : null}
    </li>
  );
};

// Una planilla de horas contra las visitas del mes (feature 79): por empleada,
// las horas de la planilla, las del sistema (realizadas, como sueldos) y lo
// que no cierra. Corregir se propone aparte, con las tarjetas de visitas.
export function AgentHoursCard({ data }: { data: HoursCardData }) {
  return (
    <AgentCard icon={ClipboardCheck} title={`Horas de ${data.monthLabel}`} subtitle={data.file ? `Planilla ${data.file}` : "Planilla adjunta"}>
      <div className="overflow-x-auto">
        <table className="w-full text-xs tabular-nums">
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-1 text-left font-normal">Empleada</th>
              <th className={number}>Planilla</th>
              <th className={number}>Sistema</th>
              <th className={number}>Dif.</th>
            </tr>
          </thead>
          <tbody>
            {data.employees.map((row) =>
              "error" in row ? (
                <tr key={row.sheet}>
                  <td className="max-w-32 truncate py-0.5">{row.sheet}</td>
                  <td colSpan={3} className="py-0.5 text-right text-amber-700 dark:text-amber-300">{row.error}</td>
                </tr>
              ) : (
                <tr key={row.sheet}>
                  <td className="max-w-28 py-0.5">
                    <span className="block truncate">{row.employee.name}</span>
                    {row.employee.name !== row.sheet ? <span className="block truncate text-muted-foreground">hoja {row.sheet}</span> : null}
                  </td>
                  <td className={number}>{formatHours(row.sheetHours)}</td>
                  <td className={number}>{formatHours(row.systemHours)}</td>
                  <td className={cn(number, Math.abs(row.difference) > 0.08 && "font-semibold text-amber-700 dark:text-amber-300")}>
                    {row.difference > 0 ? "+" : ""}
                    {formatHours(row.difference)}
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
      {data.employees.map((row) =>
        "error" in row || !row.issues.length ? null : (
          <details key={row.sheet} className="rounded-[10px] bg-muted/40 px-2.5 py-1.5 text-xs">
            <summary className="cursor-pointer font-medium">
              {row.employee.name}: {row.issues.length}{row.truncated ? "+" : ""} para revisar
            </summary>
            <ul className="divide-y divide-border/60">
              {row.issues.map((issue, index) => <IssueLine issue={issue} key={`${issue.kind}-${issue.date}-${issue.line ?? issue.visit?.id ?? index}`} />)}
            </ul>
          </details>
        )
      )}
      <CardNote>Sistema: visitas realizadas con su horario real, lo que paga sueldos. Nada se cambió: las correcciones se confirman en sus tarjetas.</CardNote>
    </AgentCard>
  );
}
