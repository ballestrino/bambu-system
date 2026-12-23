import { budgetOptionToFormValues, type BudgetOptionRow } from "@/lib/agent/budget-form-values";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { marginPair, storedMargins, type MarginPair } from "@/lib/budget-margin";
import { readIraeRate } from "@/lib/budget-price-targets";

// Los dos porcentajes de una opción guardada, con su precio guardado (final,
// con IVA) y el costo que dan sus insumos:
//   ganancia = precio sin IVA − IRAE − costo (con productos, también ellos)
// Si el precio es el calculado, da lo mismo que el cálculo; si se escribió a
// mano, es la ganancia de ese precio. Sin IRAE (null) no se descuenta. Puro.
export const storedOptionMargins = (option: BudgetOptionRow): MarginPair => {
  const values = budgetOptionToFormValues({ name: "", description: null, budgetOptions: [option] });
  const totals = calculateBudgetTotals(values);
  const iva = Number(values.iva) || 22;
  const net = Number(option.price) / (1 + iva / 100);
  const cost = totals.costBasisNoProducts + (option.has_products ? totals.products : 0);
  const profit = net * (1 - readIraeRate(option.irae_percent)) - cost;
  return marginPair(profit, net, cost);
};

// Las columnas price_margin y cost_markup de una opción a guardar.
export const storedOptionMarginColumns = (option: BudgetOptionRow) => storedMargins(storedOptionMargins(option));
