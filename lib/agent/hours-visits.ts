import type { CompareVisit } from "@/lib/agent/hours-compare";
import { normalizeText } from "@/lib/agent/hours-sheet";
import { DEFAULT_OPS_TIMEZONE, getLocalDateTime } from "@/lib/ops/timezone";

// Las visitas y las empleadas como las compara compareHoursSheet (feature 79):
// día y horas en Montevideo, y horas del sistema como sueldos (realizada con
// horario real). Sin base: lo usan la tool y el smoke.
const pad = (value: number) => String(value).padStart(2, "0");

export const localDayTime = (date: Date) => {
  const local = getLocalDateTime(date, DEFAULT_OPS_TIMEZONE);
  return { date: `${local.year}-${pad(local.month)}-${pad(local.day)}`, time: `${pad(local.hour % 24)}:${pad(local.minute)}` };
};

export type VisitSource = {
  id: string;
  status: string;
  scheduledStartAt: Date;
  scheduledEndAt: Date;
  actualStartAt: Date | null;
  actualEndAt: Date | null;
  job: { name: string; scheduleName: string | null; serviceAddress: string | null; serviceLocation: string | null };
};

export const toCompareVisit = (visit: VisitSource): CompareVisit => {
  const start = localDayTime(visit.scheduledStartAt);
  const { actualStartAt, actualEndAt } = visit;
  const worked = visit.status === "DONE" && actualStartAt && actualEndAt ? (actualEndAt.getTime() - actualStartAt.getTime()) / 3_600_000 : 0;
  return {
    id: visit.id,
    date: start.date,
    job: visit.job.scheduleName || visit.job.name,
    place: [visit.job.name, visit.job.serviceAddress, visit.job.serviceLocation].filter(Boolean).join(" "),
    status: visit.status,
    start: start.time,
    end: localDayTime(visit.scheduledEndAt).time,
    actualStart: actualStartAt ? localDayTime(actualStartAt).time : null,
    actualEnd: actualEndAt ? localDayTime(actualEndAt).time : null,
    hours: Math.max(0, Math.round(worked * 100) / 100),
  };
};

// La empleada por nombre, del criterio más estricto al más flojo: igual;
// todas las palabras del pedido en su nombre ("Ana" → "Ana Leticia"); todo su
// nombre en el pedido ("Andrea Rozas" → "Andrea"); o el mismo primer nombre
// ("Ana Machado" → "Ana Leticia"). El primero que encuentra algo gana; con más
// de una, la tool pregunta.
export const findEmployeesByName = <E extends { id: string; name: string }>(employees: E[], name: string) => {
  const wanted = normalizeText(name).split(" ").filter(Boolean);
  const named = employees.map((employee) => ({ employee, words: normalizeText(employee.name).split(" ").filter(Boolean) }));
  const tests = [
    (words: string[]) => words.join(" ") === wanted.join(" "),
    (words: string[]) => wanted.every((word) => words.includes(word)),
    (words: string[]) => words.length > 0 && words.every((word) => wanted.includes(word)),
    (words: string[]) => words[0] !== undefined && words[0] === wanted[0],
  ];
  for (const test of tests) {
    const found = named.filter((item) => test(item.words)).map((item) => item.employee);
    if (found.length) return found;
  }
  return [];
};
