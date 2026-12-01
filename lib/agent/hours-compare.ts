import { minutesOf, normalizeText, type HoursRow } from "@/lib/agent/hours-sheet";

// Una hoja de horas contra las visitas de la empleada en el sistema (feature
// 79). Las horas del sistema son las de sueldos: visitas realizadas, con su
// horario real. Cada fila se aparea con una visita del mismo día por horario y
// por nombre; lo que no cierra se lista. Puro: lo prueba el check.
export type CompareVisit = {
  id: string;
  date: string;
  job: string;
  place: string;
  status: string;
  start: string;
  end: string;
  actualStart: string | null;
  actualEnd: string | null;
  // Horas que cuenta sueldos: realizada con horario real; si no, 0.
  hours: number;
};

export const HOURS_ISSUE_KINDS = [
  "missing_in_system",
  "not_registered",
  "canceled_in_system",
  "different_hours",
  "missing_in_sheet",
  "pending_not_in_sheet",
  "no_hours_in_sheet",
  "sum_mismatch",
] as const;

export type HoursIssueKind = (typeof HOURS_ISSUE_KINDS)[number];

export type HoursIssue = {
  kind: HoursIssueKind;
  date: string;
  line: number | null;
  place: string | null;
  sheet: { start: string | null; end: string | null; hours: number | null } | null;
  visit: { id: string; job: string; status: string; start: string; end: string; hours: number } | null;
};

const TOLERANCE_HOURS = 0.08;
const round = (value: number) => Math.round(value * 100) / 100;
const words = (text: string) => new Set(normalizeText(text).split(" ").filter((word) => word.length >= 3));

const nameScore = (place: string, visit: CompareVisit) => {
  const row = words(place);
  if (!row.size) return 0;
  const target = words(`${visit.job} ${visit.place}`);
  return [...row].filter((word) => target.has(word) || [...target].some((other) => other.startsWith(word))).length / row.size;
};

const windowOf = (visit: CompareVisit) =>
  visit.actualStart && visit.actualEnd ? [minutesOf(visit.actualStart), minutesOf(visit.actualEnd)] : [minutesOf(visit.start), minutesOf(visit.end)];

// Una fila y una visita van juntas si el nombre se parece o si entran a la
// misma hora (±15 min); que los horarios se pisen solo suma. Sin eso, "Horacio"
// de 13 a 16 no se aparea con una visita de Punta Gorda de 13:30 a 16:30.
const NEAR_START_MINUTES = 15;

const pairScore = (row: HoursRow, visit: CompareVisit) => {
  const [from, to] = windowOf(visit);
  const name = nameScore(row.place, visit);
  const near = row.start !== null && Math.abs(minutesOf(row.start) - from) <= NEAR_START_MINUTES;
  if (!name && !near) return 0;
  const overlap = row.start && row.end ? Math.max(0, Math.min(to, minutesOf(row.end)) - Math.max(from, minutesOf(row.start))) : 0;
  return 1 + name * 2 + (near ? 1 : 0) + overlap / 60;
};

export const sheetHoursOf = (row: HoursRow) => row.hours ?? row.span;

const visitInfo = (visit: CompareVisit) => ({
  id: visit.id, job: visit.job, status: visit.status,
  start: visit.actualStart ?? visit.start, end: visit.actualEnd ?? visit.end, hours: visit.hours,
});

// Las filas de un día con las visitas de ese día: los pares con mejor puntaje
// primero; una fila que no se parece a ninguna queda sola.
const pairDay = (rows: HoursRow[], visits: CompareVisit[]) => {
  const pairs = rows.flatMap((row) => visits.map((visit) => ({ row, visit, score: pairScore(row, visit) })));
  const matched = new Map<HoursRow, CompareVisit>();
  const used = new Set<string>();
  for (const pair of pairs.sort((a, b) => b.score - a.score)) {
    if (!pair.score || matched.has(pair.row) || used.has(pair.visit.id)) continue;
    matched.set(pair.row, pair.visit);
    used.add(pair.visit.id);
  }
  return { matched, unmatchedVisits: visits.filter((visit) => !used.has(visit.id)) };
};

const issueOf = (row: HoursRow, visit: CompareVisit | null): HoursIssueKind | null => {
  const hours = sheetHoursOf(row);
  if (!visit) return hours ? "missing_in_system" : "no_hours_in_sheet";
  if (hours === null) return visit.status === "DONE" ? "no_hours_in_sheet" : null;
  if (visit.status === "CANCELED" || visit.status === "SKIPPED") return hours > 0 ? "canceled_in_system" : null;
  if (visit.status !== "DONE") return hours > 0 ? "not_registered" : null;
  return Math.abs(hours - visit.hours) > TOLERANCE_HOURS ? "different_hours" : null;
};

// `today` (AAAA-MM-DD): una visita futura que no está en la hoja no es un problema.
export const compareEmployeeHours = (rows: HoursRow[], visits: CompareVisit[], today: string) => {
  const issues: HoursIssue[] = [];
  const lastSheetDay = rows.reduce((max, row) => (row.date && row.date > max ? row.date : max), "");
  const sheetRow = (row: HoursRow) => ({ start: row.start, end: row.end, hours: sheetHoursOf(row) });
  let matchedCount = 0;

  for (const date of [...new Set([...rows.map((row) => row.date!), ...visits.map((visit) => visit.date)])].sort()) {
    const dayRows = rows.filter((row) => row.date === date);
    const { matched, unmatchedVisits } = pairDay(dayRows, visits.filter((visit) => visit.date === date));
    matchedCount += matched.size;
    for (const row of dayRows) {
      const visit = matched.get(row) ?? null;
      const kind = issueOf(row, visit);
      if (kind) issues.push({ kind, date, line: row.line, place: row.place || null, sheet: sheetRow(row), visit: visit && visitInfo(visit) });
      if (row.hours !== null && row.span !== null && Math.abs(row.hours - row.span) > TOLERANCE_HOURS) {
        issues.push({ kind: "sum_mismatch", date, line: row.line, place: row.place || null, sheet: sheetRow(row), visit: null });
      }
    }
    for (const visit of unmatchedVisits) {
      if (date > lastSheetDay || date > today) continue;
      const kind = visit.status === "DONE" ? "missing_in_sheet" : visit.status === "SCHEDULED" ? "pending_not_in_sheet" : null;
      if (kind) issues.push({ kind, date, line: null, place: null, sheet: null, visit: visitInfo(visit) });
    }
  }

  const sheetHours = round(rows.reduce((sum, row) => sum + (sheetHoursOf(row) ?? 0), 0));
  const systemHours = round(visits.reduce((sum, visit) => sum + visit.hours, 0));
  const counts = Object.fromEntries(HOURS_ISSUE_KINDS.map((kind) => [kind, issues.filter((issue) => issue.kind === kind).length])) as Record<HoursIssueKind, number>;
  return { counts, difference: round(sheetHours - systemHours), issues, matched: matchedCount, rows: rows.length, sheetHours, systemHours };
};

export type EmployeeHoursComparison = ReturnType<typeof compareEmployeeHours>;
