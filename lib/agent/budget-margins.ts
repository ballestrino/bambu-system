import { marginsFromTotals, type MarginPair } from "@/lib/budget-margin";
import { DEFAULT_MARGIN_THRESHOLDS, marginWarning, type MarginThresholds, type MarginWarning } from "@/lib/budget-margin-level";
import { roundMoney } from "@/lib/agent/tool-result";

// Los dos porcentajes de ganancia de un cálculo del agente, con su nombre, y el
// aviso de margen bajo (cortes de Configuración). Es lo que el modelo informa:
// nunca "margen" a secas. Puro.
export type AgentOptionMargins = {
  profit: number;
  // Ganancia ÷ precio sin IVA, en %.
  priceMarginPercent: number | null;
  // Ganancia ÷ costo, en % (revenue_percent sin productos).
  costMarkupPercent: number | null;
  warning: MarginWarning | null;
};

export type AgentCalculationMargins = {
  withoutProducts: AgentOptionMargins;
  withProducts: AgentOptionMargins | null;
};

const round2 = (value: number | null) => (value === null ? null : Math.round(value * 100) / 100);

const describe = (pair: MarginPair, thresholds: MarginThresholds): AgentOptionMargins => ({
  profit: roundMoney(pair.profit),
  priceMarginPercent: round2(pair.priceMargin),
  costMarkupPercent: round2(pair.costMarkup),
  warning: marginWarning(pair.priceMargin, thresholds),
});

type Totals = Parameters<typeof marginsFromTotals>[0];

export const describeCalculationMargins = (
  totals: Totals,
  thresholds: MarginThresholds = DEFAULT_MARGIN_THRESHOLDS
): AgentCalculationMargins => {
  const margins = marginsFromTotals(totals);
  return {
    withoutProducts: describe(margins.service, thresholds),
    withProducts: margins.withProducts ? describe(margins.withProducts, thresholds) : null,
  };
};

// Un cálculo guardado antes de la feature 82 (tarjeta o propuesta vieja) no
// trae margins: salen de sus importes redondeados, con los cortes por defecto.
type StoredCalculation = {
  serviceCost: number;
  products: number;
  serviceRevenue: number;
  productsRevenue: number;
  withoutProducts: { net: number };
  withProducts: { net: number } | null;
  margins?: AgentCalculationMargins;
};

export const calculationMargins = (calculation: StoredCalculation): AgentCalculationMargins =>
  calculation.margins ??
  describeCalculationMargins({
    costBasisNoProducts: calculation.serviceCost,
    products: calculation.withProducts ? calculation.products : 0,
    revenueAmountService: calculation.serviceRevenue,
    revenueAmountProducts: calculation.productsRevenue,
    priceNoTaxService: calculation.withoutProducts.net,
    totalPreTaxWithProducts: calculation.withProducts?.net ?? calculation.withoutProducts.net,
  });
