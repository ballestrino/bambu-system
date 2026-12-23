import { readIraeRate } from "@/lib/budget-price-targets";

// Los dos porcentajes de ganancia de un presupuesto. Puro.
//   ganancia = precio sin IVA − costo − IRAE
//   recargo sobre costo = ganancia ÷ costo   (revenue_percent, lo que se
//     llamaba "margen")
//   margen sobre precio = ganancia ÷ precio sin IVA
// El precio sale siempre del recargo: con un margen M el recargo es
// M ÷ (1 − M − IRAE), así precio = costo ÷ (1 − M − IRAE).

export const BUDGET_MARGIN_MODES = ["price_margin", "cost_markup"] as const;
export type BudgetMarginMode = (typeof BUDGET_MARGIN_MODES)[number];

// Los presupuestos nuevos calculan por margen; los de antes, por recargo.
export const DEFAULT_MARGIN_MODE: BudgetMarginMode = "price_margin";
export const LEGACY_MARGIN_MODE: BudgetMarginMode = "cost_markup";

export const MARGIN_MODE_LABELS: Record<BudgetMarginMode, string> = {
  price_margin: "Margen sobre precio",
  cost_markup: "Recargo sobre costo",
};

export const readMarginMode = (value: unknown): BudgetMarginMode =>
  value === "price_margin" || value === "cost_markup" ? value : LEGACY_MARGIN_MODE;

// Con el IRAE, el margen sobre precio no llega a 100 %: arriba de este tope el
// precio sería infinito o negativo.
export const maxPriceMargin = (iraePercent: unknown) => (1 - readIraeRate(iraePercent)) * 100 - 0.01;

// El recargo (en %) que da un margen sobre precio (en %).
export const markupForPriceMargin = (marginPercent: number, iraePercent: unknown) => {
  const margin = Math.min(Math.max(Number(marginPercent) || 0, 0), maxPriceMargin(iraePercent)) / 100;
  const markup = margin / (1 - margin - readIraeRate(iraePercent));
  return Math.round(markup * 100 * 1e6) / 1e6;
};

// El margen sobre precio (en %) que da un recargo (en %), sin productos.
export const priceMarginForMarkup = (markupPercent: number, iraePercent: unknown) => {
  const markup = Math.max(Number(markupPercent) || 0, 0) / 100;
  return ((markup * (1 - readIraeRate(iraePercent))) / (1 + markup)) * 100;
};

export type MarginPair = {
  profit: number;
  // null cuando no hay precio o no hay costo para dividir.
  priceMargin: number | null;
  costMarkup: number | null;
};

export const marginPair = (profit: number, netPrice: number, cost: number): MarginPair => ({
  profit,
  priceMargin: netPrice > 0 ? (profit / netPrice) * 100 : null,
  costMarkup: cost > 0 ? (profit / cost) * 100 : null,
});

type MarginTotals = {
  costBasisNoProducts: number;
  products: number;
  revenueAmountService: number;
  revenueAmountProducts: number;
  priceNoTaxService: number;
  totalPreTaxWithProducts: number;
};

// Las dos opciones de un cálculo. Con productos, el precio y el costo los
// incluyen; la ganancia es la del servicio más la de los productos (0 cuando
// van a costo, como los presupuestos nuevos).
export const marginsFromTotals = (totals: MarginTotals) => ({
  service: marginPair(totals.revenueAmountService, totals.priceNoTaxService, totals.costBasisNoProducts),
  withProducts:
    totals.products > 0
      ? marginPair(
          totals.revenueAmountService + totals.revenueAmountProducts,
          totals.totalPreTaxWithProducts,
          totals.costBasisNoProducts + totals.products
        )
      : null,
});

// Lo que se guarda en la opción, redondeado a 4 decimales.
export const storedMargins = (pair: MarginPair) => ({
  price_margin: pair.priceMargin === null ? null : Math.round(pair.priceMargin * 1e4) / 1e4,
  cost_markup: pair.costMarkup === null ? null : Math.round(pair.costMarkup * 1e4) / 1e4,
});
