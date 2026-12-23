import { formatBudgetMoney, formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { productLineTotal, readProductItems, readTransportItems } from "@/lib/budget-lines";
import { listTeamLines, type TeamLine, type TeamSource } from "@/lib/budget-team";

// Las líneas del presupuesto en una frase, para el detalle, los oficiales, los
// trabajos y los cambios de la edición. Puro.

const FREQUENCY: Record<string, [string, string]> = {
  week: ["vez por semana", "veces por semana"],
  month: ["vez al mes", "veces al mes"],
  days: ["día al mes", "días al mes"],
};

export const frequencyText = (visits: number, visitType: string) => {
  const [one, many] = FREQUENCY[visitType] ?? FREQUENCY.week;
  return `${formatBudgetNumber(visits)} ${visits === 1 ? one : many}`;
};

// "Vidriero · 1 persona · 2 hs · $ 450 la hora · 1 vez al mes"
export const teamLineText = (line: TeamLine) =>
  [
    line.role,
    `${line.people} ${line.people === 1 ? "persona" : "personas"}`,
    `${formatBudgetNumber(line.hoursPerVisit)} hs`,
    `${formatBudgetMoney(line.nominalHour)} la hora`,
    ...(line.hasOwnFrequency ? [frequencyText(line.visits, line.visitType)] : []),
  ].join(" · ");

// Solo las líneas sumadas; "" si está el equipo principal solo.
export const extraTeamText = (source: TeamSource) =>
  listTeamLines(source)
    .filter((line) => !line.isMain)
    .map(teamLineText)
    .join(", ");

// "Traslado de productos $ 1.800, Viáticos $ 200"; "" sin líneas.
export const transportLinesText = (value: unknown) =>
  (readTransportItems(value) ?? []).map((item) => `${item.name} ${formatBudgetMoney(item.amount)}`).join(", ");

// "2 × Lavandina 5 L $ 310, …"; "" sin líneas.
export const productLinesText = (value: unknown) =>
  (readProductItems(value) ?? [])
    .map((item) => `${formatBudgetNumber(item.quantity)} × ${[item.name, item.presentation].filter(Boolean).join(" ")} ${formatBudgetMoney(productLineTotal(item))}`)
    .join(", ");
