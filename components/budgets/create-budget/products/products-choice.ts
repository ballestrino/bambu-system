import { productsCostOf } from "@/lib/budget-lines";
import type { BudgetProductItem } from "@/schemas/budget-lines";

// Cómo se dice el costo de los productos: un monto suelto o una lista. Lo que no
// se está usando queda acá para no perderlo al cambiar de forma o al apagar. Puro.

export type ProductsWay = "amount" | "list";

export type ProductsChoice = {
  // null: todavía no se escribió ningún monto.
  amount: number | null;
  items: BudgetProductItem[];
  on: boolean;
  way: ProductsWay;
};

type ProductsValues = { product_items: BudgetProductItem[] | null; products_price: number };

// Mandan los valores del formulario, que también cambian al deshacer o al
// descartar. Sin productos en los valores, decide lo último que se eligió.
export const readProductsChoice = (
  values: { product_items?: BudgetProductItem[] | null; products_price?: unknown },
  kept?: ProductsChoice
): ProductsChoice => {
  const items = values.product_items ?? [];
  const price = Number(values.products_price) || 0;
  if (items.length) return { amount: kept?.amount ?? null, items, on: true, way: "list" };
  if (price > 0) return { amount: price, items: kept?.items ?? [], on: true, way: "amount" };
  if (!kept) return { amount: null, items: [], on: false, way: "list" };
  if (!kept.on) return kept;
  // Lo elegido tenía productos y el formulario ya no: se deshizo o se descartó.
  const undone = kept.way === "amount" ? (kept.amount ?? 0) !== price : kept.items.length > 0 && !values.product_items;
  if (undone) return { ...kept, on: false };
  return kept.way === "list" ? { ...kept, items } : kept;
};

// Una lista vacía va como null y $ 0: el presupuesto queda con el servicio solo,
// igual que con los productos apagados.
export const productsChoiceValues = ({ amount, items, on, way }: ProductsChoice): ProductsValues => {
  if (!on) return { product_items: null, products_price: 0 };
  if (way === "amount") return { product_items: null, products_price: amount ?? 0 };
  return items.length
    ? { product_items: items, products_price: productsCostOf({ product_items: items }) }
    : { product_items: null, products_price: 0 };
};

// La primera vez, el monto arranca con el total de la lista.
export const chooseProductsWay = (choice: ProductsChoice, way: ProductsWay): ProductsChoice => ({
  ...choice,
  amount: way === "amount" ? choice.amount ?? productsCostOf({ product_items: choice.items }) : choice.amount,
  on: true,
  way,
});
