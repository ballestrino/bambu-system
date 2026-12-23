import { teamMonthlyTrips, type TeamSource } from "@/lib/budget-team";
import type { BudgetTransportItem } from "@/schemas/budget-lines";

// Los boletos del equipo, como línea de transporte. Puro: lo usan el editor,
// los estimados de un presupuesto nuevo y Panda.

// El de siempre: con el que arranca un presupuesto nuevo y lo que se propone
// la primera vez que se pide el precio.
export const DEFAULT_TICKET_PRICE = 52;
export const TICKETS_LINE_NAME = "Boletos";

// Un boleto por persona y por visita.
export const ticketsCost = (source: TeamSource, price: number = DEFAULT_TICKET_PRICE) =>
  Number((teamMonthlyTrips(source) * price).toFixed(2));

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
