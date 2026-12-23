import { getStoredOptionAmounts } from "@/lib/agent/budget-calculation";
import { isSameTeam } from "@/lib/agent/budget-line-diff";
import { describeAddedTeam } from "@/lib/agent/budget-line-texts";
import { getStoredPrices } from "@/lib/agent/proposal-summary";
import { productsCostOf } from "@/lib/budget-lines";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Presupuestos guardados con el mismo servicio: lo que busca
// findMatchingBudgets y el aviso de la propuesta de crear. Puro: la lectura
// está en data/agent/budgets.ts.
export const MATCHING_BUDGETS_LIMIT = 10;

export type MatchingService = {
  visit_type: "days" | "week" | "month";
  visits: number;
  hours_per_visit: number;
  employees: number;
  withProducts: boolean;
};

// La entrada de la tool, con los nombres de searchOfficialBudgets: sin
// empleadas es 1, y solo hasProducts true pide la opción con productos.
export const serviceFromInput = (input: {
  frequency: MatchingService["visit_type"];
  visits: number;
  hoursPerVisit: number;
  employees: number | null;
  hasProducts: boolean | null;
}): MatchingService => ({
  visit_type: input.frequency,
  visits: input.visits,
  hours_per_visit: input.hoursPerVisit,
  employees: input.employees ?? 1,
  withProducts: input.hasProducts === true,
});

// El servicio de lo que una propuesta de crear va a guardar.
export const serviceFromValues = (values: BudgetFormValues): MatchingService => ({
  visit_type: values.visit_type,
  visits: values.visits,
  hours_per_visit: values.hours_per_visit,
  employees: values.employees,
  withProducts: productsCostOf(values) > 0,
});

type MatchingBudgetRow = {
  id: string;
  slug: string;
  name: string;
  updatedAt: Date;
  budgetOptions: { has_products: boolean; price: number; iva: number; team?: unknown }[];
  officialBudget: { status: string; currentVersion: number } | null;
};

// La lectura trae uno de más para saber si hay más. Los precios guardados de
// los que se muestran se pueden citar: las opciones guardadas son la fuente.
// La búsqueda es por el equipo principal: uno que suma otras líneas (un
// vidriero) no es el mismo servicio, va después y lo dice en team.
export const toMatchingBudgets = (found: MatchingBudgetRow[]) => {
  const shown = found
    .slice(0, MATCHING_BUDGETS_LIMIT)
    .map((budget) => ({ ...budget, team: describeAddedTeam(budget.budgetOptions[0]?.team) }));
  const budgets = [...shown.filter((budget) => !budget.team.length), ...shown.filter((budget) => budget.team.length)];
  return {
    total: budgets.length,
    truncated: found.length > budgets.length,
    rows: budgets.map((budget) => ({
      id: budget.id,
      slug: budget.slug,
      name: budget.name,
      team: budget.team,
      official: budget.officialBudget
        ? { status: budget.officialBudget.status, version: budget.officialBudget.currentVersion }
        : null,
      updatedAt: budget.updatedAt.toISOString(),
      prices: getStoredPrices(budget),
    })),
    grounding: { amounts: budgets.flatMap((budget) => getStoredOptionAmounts(budget.budgetOptions)) },
  };
};

// Crear uno nuevo cuando ya hay guardados con el mismo servicio: puede ser un
// duplicado. Si la lectura trajo el de más, hay más de los que se cuentan. Uno
// con otras líneas de equipo que el nuevo no es el mismo servicio.
export const sameServiceWarning = (
  budgets: { name: string; budgetOptions?: MatchingBudgetRow["budgetOptions"] }[],
  team: unknown = []
) => {
  const found = budgets.filter((budget) => isSameTeam(budget.budgetOptions?.[0]?.team, team));
  if (!found.length) return null;
  const listed = found.slice(0, MATCHING_BUDGETS_LIMIT);
  const shown = listed.slice(0, 3).map(({ name }) => `“${name}”`).join(", ");
  const rest = listed.length - 3;
  const more = found.length > listed.length ? " y más" : rest > 0 ? ` y ${rest} más` : "";
  return `Ya hay presupuestos guardados con el mismo servicio: ${shown}${more}. Revisá que no sea un duplicado.`;
};
