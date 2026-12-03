import { calculateBudgetTotals, type BudgetCalculationValues } from "@/lib/budget-calculations";
import { IRAE_DEFAULT_PERCENT } from "@/schemas/BudgetSchema";

// IRAE: Bambú paga el 3 % de lo que factura sin IVA desde el régimen general.
// Se suma al precio (precio = (costo + ganancia) / 0,97) y la ganancia queda
// igual. Un presupuesto guardado antes lo tiene en null y su precio no lo
// incluye. Puro.

// "3%" para los textos de la pantalla.
export const IRAE_DEFAULT_LABEL = `${IRAE_DEFAULT_PERCENT.toLocaleString("es-UY")}%`;

export const hasIrae = (value: unknown) => value !== null && value !== undefined && value !== "";

export type IraeKeepingPrice<T> =
  | {
      ok: true;
      values: T;
      // El IRAE del servicio, que sale de su ganancia.
      iraeAmount: number;
      // Lo que sube el precio con productos cuando su ganancia no cubre su
      // IRAE (la ganancia de productos no baja de 0). 0 si no sube.
      productsPriceIncrease: number;
      revenuePercentFrom: number;
      revenuePercentTo: number;
    }
  | { ok: false; reason: "already_set" | "no_cost" | "not_enough_profit"; iraeAmount: number; profit: number };

// La ganancia que da el mismo precio con el IRAE adentro, en %.
const marginKeepingPrice = (price: number, cost: number, keptShare: number) =>
  Math.max(0, ((price * keptShare) / cost - 1) * 100);

// "Calcular IRAE" de un presupuesto anterior al IRAE: pone el 3 % y baja la
// ganancia del servicio para que su precio sin IVA quede igual al centavo. La
// de productos baja igual, sin pasar de 0. El margen va sin redondear.
export const applyIraeKeepingPrice = <T extends BudgetCalculationValues>(values: T): IraeKeepingPrice<T> => {
  const before = calculateBudgetTotals(values);
  const rate = IRAE_DEFAULT_PERCENT / 100;
  const iraeAmount = before.priceNoTaxService * rate;
  const profit = before.revenueAmountService;

  if (hasIrae(values.irae_percent)) return { ok: false, reason: "already_set", iraeAmount, profit };
  if (before.costBasisNoProducts <= 0) return { ok: false, reason: "no_cost", iraeAmount, profit };
  if (iraeAmount > profit) return { ok: false, reason: "not_enough_profit", iraeAmount, profit };

  const keptShare = 1 - rate;
  const revenuePercent = marginKeepingPrice(before.priceNoTaxService, before.costBasisNoProducts, keptShare);
  const productsRevenuePercent =
    before.products > 0
      ? marginKeepingPrice(before.priceNoTaxProducts, before.products, keptShare)
      : Number(values.products_revenue_percent) || 0;
  const next = {
    ...values,
    irae_percent: IRAE_DEFAULT_PERCENT,
    revenue_percent: revenuePercent,
    products_revenue_percent: productsRevenuePercent,
  };
  const after = calculateBudgetTotals(next);
  const increase = after.priceNoTaxProducts - before.priceNoTaxProducts;

  return {
    ok: true,
    values: next,
    iraeAmount,
    productsPriceIncrease: increase >= 0.005 ? increase : 0,
    revenuePercentFrom: Number(values.revenue_percent) || 0,
    revenuePercentTo: revenuePercent,
  };
};

export const IRAE_KEEP_PRICE_ERRORS: Record<"already_set" | "no_cost" | "not_enough_profit", string> = {
  already_set: "Este presupuesto ya tiene el IRAE calculado.",
  no_cost: "Sin horas ni costo no hay IRAE para calcular.",
  not_enough_profit: "La ganancia no alcanza para cubrir el IRAE sin subir el precio.",
};
