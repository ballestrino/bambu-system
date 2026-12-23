import type { BudgetTransportItem } from "@/schemas/budget-lines";

// Las líneas de transporte como las muestra el editor. Puro.

export const LOOSE_TRANSPORT_NAME = "Transporte";

type TransportValues = { transport_items?: BudgetTransportItem[] | null; transportation_cost?: unknown };

// Un presupuesto con un monto suelto (null) se ve como una línea, sin tocar el
// formulario: pasa a lista recién con el primer cambio.
export const shownTransportLines = ({ transport_items, transportation_cost }: TransportValues): BudgetTransportItem[] => {
  if (transport_items) return transport_items;
  const amount = Number(transportation_cost) || 0;
  return amount > 0 ? [{ name: LOOSE_TRANSPORT_NAME, amount }] : [];
};
