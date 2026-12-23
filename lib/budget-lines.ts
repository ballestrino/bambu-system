import {
  BudgetProductItemSchema,
  BudgetTransportItemSchema,
  type BudgetProductItem,
  type BudgetTransportItem,
} from "@/schemas/budget-lines";

// El transporte y los productos de un presupuesto, por líneas. null: sin líneas,
// el costo es el número suelto (transportation_cost, products_price), como en
// los presupuestos de antes. Con una lista, el costo es su suma, y [] es $ 0.
// Al guardar, el número suelto queda igual a la suma. Puro.

const readLines = <T>(value: unknown, parse: (item: unknown) => T | null): T[] | null =>
  Array.isArray(value)
    ? value.flatMap((item) => {
        const line = parse(item);
        return line ? [line] : [];
      })
    : null;

export const readTransportItems = (value: unknown): BudgetTransportItem[] | null =>
  readLines(value, (item) => BudgetTransportItemSchema.safeParse(item).data ?? null);

export const readProductItems = (value: unknown): BudgetProductItem[] | null =>
  readLines(value, (item) => BudgetProductItemSchema.safeParse(item).data ?? null);

const positive = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

export const productLineTotal = (item: { quantity?: unknown; unit_price?: unknown } | null | undefined) =>
  positive(item?.quantity) * positive(item?.unit_price);

const cents = (value: number) => Math.round(value * 100) / 100;

// El costo del mes. Suma cualquier monto válido aunque la línea todavía no
// tenga nombre: el resumen acompaña lo que se va escribiendo.
export const transportCostOf = (values: { transport_items?: unknown; transportation_cost?: unknown }) =>
  Array.isArray(values.transport_items)
    ? cents(values.transport_items.reduce<number>((total, item) => total + positive(item?.amount), 0))
    : Number(values.transportation_cost) || 0;

export const productsCostOf = (values: { product_items?: unknown; products_price?: unknown }) =>
  Array.isArray(values.product_items)
    ? cents(values.product_items.reduce<number>((total, item) => total + productLineTotal(item), 0))
    : Number(values.products_price) || 0;
