import { readProductItems, readTransportItems } from "@/lib/budget-lines";
import { readBudgetTeam, type TeamSource } from "@/lib/budget-team";
import type { BudgetProductItem, BudgetTeamLine, BudgetTransportItem } from "@/schemas/budget-lines";

// Las líneas de una versión oficial. No tienen columna: van en
// calculationMetadata, con los nombres de la foto del trabajo. Una versión
// publicada antes no las trae: equipo principal solo y montos sueltos. Puro.

export type OfficialLines = {
  team: BudgetTeamLine[];
  transportItems: BudgetTransportItem[] | null;
  productItems: BudgetProductItem[] | null;
};

export const officialLinesMetadata = (option: {
  team?: unknown;
  transport_items?: unknown;
  product_items?: unknown;
}): OfficialLines => ({
  team: readBudgetTeam(option.team),
  transportItems: readTransportItems(option.transport_items),
  productItems: readProductItems(option.product_items),
});

export const readOfficialLines = (metadata: unknown): OfficialLines => {
  const value = (metadata ?? {}) as Partial<Record<keyof OfficialLines, unknown>>;
  return officialLinesMetadata({
    team: value.team,
    transport_items: value.transportItems,
    product_items: value.productItems,
  });
};

// La opción oficial como la espera lib/budget-team.ts.
export const officialTeamSource = (option: {
  visits: number;
  visitType: "days" | "week" | "month";
  hoursPerVisit: number;
  employees: number;
  nominalHour?: number;
  team?: BudgetTeamLine[];
}) =>
  ({
    visits: option.visits,
    visit_type: option.visitType,
    hours_per_visit: option.hoursPerVisit,
    employees: option.employees,
    nominal_hour: option.nominalHour,
    team: option.team ?? [],
  }) satisfies TeamSource;
