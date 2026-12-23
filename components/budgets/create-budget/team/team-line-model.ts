import type { BudgetTeamLine } from "@/schemas/budget-lines";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

type VisitType = BudgetFormValues["visit_type"];

export const FREQUENCIES: { label: string; value: VisitType }[] = [
  { label: "Por día", value: "days" },
  { label: "Semanal", value: "week" },
  { label: "Mensual", value: "month" },
];

export const VISIT_SUFFIX: Record<VisitType, string> = {
  days: "días al mes",
  month: "por mes",
  week: "por semana",
};

export const ROLE_SUGGESTIONS = ["Limpieza", "Vidriero", "Supervisora", "Jardinero"];

const numberOrZero = (value: unknown) => Number(value) || 0;

// Una línea nueva copia las horas y la hora nominal del servicio y va las
// mismas veces.
export const newTeamLine = (service: Pick<BudgetFormValues, "hours_per_visit" | "nominal_hour">): BudgetTeamLine => ({
  role: "",
  employees: 1,
  hours_per_visit: numberOrZero(service.hours_per_visit),
  nominal_hour: numberOrZero(service.nominal_hour),
  visits: null,
  visit_type: null,
});

// visits y visit_type cambian juntos: el schema rechaza uno sin el otro.
export const withOwnFrequency = (line: BudgetTeamLine, own: boolean): BudgetTeamLine => ({
  ...line,
  visits: own ? 1 : null,
  visit_type: own ? "month" : null,
});

// Un número borrado queda NaN y Zod lo rechaza con un mensaje en inglés.
export const teamNumberError = (error: { message?: string; type?: unknown } | undefined) => {
  if (!error) return undefined;
  if (error.type === "invalid_type") return "Completá este número";
  if (error.type === "too_small") return "No puede ser negativo";
  return error.message;
};
