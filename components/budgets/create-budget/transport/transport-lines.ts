import type { BudgetTransportItem } from "@/schemas/budget-lines";

// Las líneas de transporte como las muestra y las cambia el editor. Puro.

export const LOOSE_TRANSPORT_NAME = "Transporte";
export const TICKETS_LINE_NAME = "Boletos";

type TransportValues = { transport_items?: BudgetTransportItem[] | null; transportation_cost?: unknown };

// Un presupuesto con un monto suelto (null) se ve como una línea, sin tocar el
// formulario: pasa a lista recién con el primer cambio.
export const shownTransportLines = ({ transport_items, transportation_cost }: TransportValues): BudgetTransportItem[] => {
  if (transport_items) return transport_items;
  const amount = Number(transportation_cost) || 0;
  return amount > 0 ? [{ name: LOOSE_TRANSPORT_NAME, amount }] : [];
};

export const isTicketsLine = (item: { name?: string }) =>
  (item.name ?? "").trim().toLowerCase() === TICKETS_LINE_NAME.toLowerCase();

// "Calcular boletos" toca solo su línea. Un monto suelto se reemplaza, como
// hacía el botón de antes: casi siempre ya eran los boletos y sumarlos los
// contaría dos veces.
export const withTicketsLine = (items: BudgetTransportItem[] | null | undefined, amount: number): BudgetTransportItem[] => {
  const tickets = { name: TICKETS_LINE_NAME, amount };
  if (!items) return [tickets];
  const index = items.findIndex(isTicketsLine);
  return index < 0 ? [...items, tickets] : items.map((item, position) => (position === index ? { ...item, amount } : item));
};
