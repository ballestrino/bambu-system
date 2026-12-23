import { isSameBudgetValue } from "@/lib/budget-extras";
import { productsCostOf, transportCostOf } from "@/lib/budget-lines";
import { ticketsCost, withTicketsLine } from "@/lib/budget-tickets";
import type { AgentBudgetChanges } from "@/schemas/agent-tools";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Las líneas en los cambios del agente (feature 88): cuándo manda la lista y
// cuándo el monto suelto, y qué campos cambiaron. Puro.

export const CHANGEABLE_FIELDS = [
  "visits", "visit_type", "hours_per_visit", "employees", "nominal_hour", "team", "revenue_percent",
  "products_price", "product_items", "products_revenue_percent", "transportation_cost", "transport_items",
  "extras", "bse_contribution", "irae_percent", "iva",
  "incidence_enabled", "company_enabled", "personal_enabled",
  "incidence_contribution", "company_contribution", "personal_contribution", "leave_contribution", "overhead_per_hour",
  "margin_mode",
] as const;

export type ChangeableField = (typeof CHANGEABLE_FIELDS)[number];

const isSet = (value: unknown) => value !== undefined && value !== null;

// Un monto suelto o un estimado pedido saca la lista: si no, la lista ganaría
// sin aviso sobre lo que se pidió. Una lista pedida gana sobre los dos. El
// monto suelto queda siempre igual a lo que cuenta el cálculo. Un precio de
// boleto cambia solo la línea Boletos, como "Calcular boletos" del generador.
export const syncLineCosts = (values: BudgetFormValues, changes: AgentBudgetChanges): BudgetFormValues => {
  const looseTransport =
    !changes.transport_items && (isSet(changes.transportation_cost) || changes.estimateTransport === true);
  const looseProducts = !changes.product_items && (isSet(changes.products_price) || changes.estimateProducts === true);
  const transportItems = looseTransport ? null : values.transport_items ?? null;
  const next = {
    ...values,
    transport_items: isSet(changes.ticket_price)
      ? withTicketsLine(transportItems, ticketsCost(values, Number(changes.ticket_price)))
      : transportItems,
    product_items: looseProducts ? null : values.product_items ?? null,
  };
  return { ...next, transportation_cost: transportCostOf(next), products_price: productsCostOf(next) };
};

// La frecuencia propia de una línea son dos datos: con uno solo no se sabe
// cuántas veces va.
export const teamFrequencyError = (team: AgentBudgetChanges["team"]) => {
  const line = team?.find((item) => (item.visits === null) !== (item.visit_type === null));
  return line
    ? `A la línea "${line.role}" le falta la mitad de su frecuencia: mandá visits y visit_type, o los dos en null si va las mismas veces que el servicio.`
    : null;
};

const LINE_COSTS = [
  { list: "transport_items", loose: "transportation_cost", costOf: transportCostOf },
  { list: "product_items", loose: "products_price", costOf: productsCostOf },
] as const;

// El transporte y los productos cuentan una vez: la lista si quedó una lista,
// el monto si quedó un monto (también cuando reemplazó a una lista).
export const changedBudgetFields = (after: BudgetFormValues, before: BudgetFormValues): ChangeableField[] =>
  CHANGEABLE_FIELDS.filter((field) => {
    const line = LINE_COSTS.find(({ list, loose }) => list === field || loose === field);
    if (!line) return !isSameBudgetValue(after[field], before[field]);
    const now = after[line.list] ?? null;
    if ((now !== null) !== (field === line.list)) return false;
    const was = before[line.list] ?? null;
    const sameCost = line.costOf(after) === line.costOf(before);
    return !sameCost || (now === null ? was !== null : !isSameBudgetValue(now, was));
  });
