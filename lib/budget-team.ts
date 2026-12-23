import { calculateEffectiveVisits } from "@/lib/budget-visits";
import { BudgetTeamLineSchema, type BudgetTeamLine } from "@/schemas/budget-lines";

// El equipo de un presupuesto: la línea principal (los campos de siempre) y las
// que se sumaron con su rol y su tarifa. Puro. Todo el que necesite horas del
// mes, personas o mano de obra lo pide acá: visitas × horas × empleados deja
// afuera a las líneas sumadas.

export const MAIN_TEAM_ROLE = "Equipo principal";

export type TeamSource = {
  visits?: unknown;
  visit_type?: string | null;
  hours_per_visit?: unknown;
  employees?: unknown;
  nominal_hour?: unknown;
  team?: unknown;
};

export type TeamLine = {
  role: string;
  isMain: boolean;
  people: number;
  hoursPerVisit: number;
  nominalHour: number;
  visits: number;
  visitType: string;
  // false: va las mismas veces que el servicio.
  hasOwnFrequency: boolean;
  effectiveVisits: number;
  monthlyHours: number;
};

// El JSON guardado, leído sin confiar en su forma: lo que no sirve se ignora.
export const readBudgetTeam = (value: unknown): BudgetTeamLine[] =>
  (Array.isArray(value) ? value : []).flatMap((item) => {
    const parsed = BudgetTeamLineSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });

const amount = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

// La línea principal primero. Acepta el formulario a medio escribir: un rol
// vacío igual suma sus horas.
export const listTeamLines = (source: TeamSource): TeamLine[] => {
  const serviceVisits = Number(source.visits) || 0;
  const serviceType = source.visit_type || "days";
  const line = (
    data: { role: string; isMain: boolean; people: number; hoursPerVisit: number; nominalHour: number },
    visits: number,
    visitType: string,
    hasOwnFrequency: boolean
  ): TeamLine => {
    const effectiveVisits = calculateEffectiveVisits(visits, visitType);
    return { ...data, visits, visitType, hasOwnFrequency, effectiveVisits, monthlyHours: effectiveVisits * data.hoursPerVisit * data.people };
  };

  const main = line(
    {
      role: MAIN_TEAM_ROLE,
      isMain: true,
      people: Number(source.employees) || 1,
      hoursPerVisit: Number(source.hours_per_visit) || 0,
      nominalHour: Number(source.nominal_hour) || 0,
    },
    serviceVisits,
    serviceType,
    false
  );
  const added = (Array.isArray(source.team) ? source.team : []).map((item) => {
    const value = (item ?? {}) as Partial<Record<keyof BudgetTeamLine, unknown>>;
    const ownType = typeof value.visit_type === "string" ? value.visit_type : null;
    return line(
      {
        role: typeof value.role === "string" && value.role.trim() ? value.role.trim() : "Sin rol",
        isMain: false,
        people: Math.max(1, amount(value.employees)),
        hoursPerVisit: amount(value.hours_per_visit),
        nominalHour: amount(value.nominal_hour),
      },
      ownType ? amount(value.visits) : serviceVisits,
      ownType ?? serviceType,
      ownType !== null
    );
  });
  return [main, ...added];
};

export const teamMonthlyHours = (source: TeamSource) =>
  listTeamLines(source).reduce((total, line) => total + line.monthlyHours, 0);

export const teamPeople = (source: TeamSource) =>
  listTeamLines(source).reduce((total, line) => total + line.people, 0);

// Viajes del mes: visitas × personas de cada línea.
export const teamMonthlyTrips = (source: TeamSource) =>
  listTeamLines(source).reduce((total, line) => total + line.effectiveVisits * line.people, 0);

export const hasExtraTeam = (value: unknown) => Array.isArray(value) && value.length > 0;
