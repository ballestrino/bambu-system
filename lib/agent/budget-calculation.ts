import {
  calculateBudgetTotals,
  calculateEstimates,
  calculateRevenuePercentForHourlyTarget,
  calculateRevenuePercentForServiceTarget,
} from "@/lib/budget-calculations";
import { describeCalculationMargins } from "@/lib/agent/budget-margins";
import { roundProductsPrice } from "@/lib/agent/price-rounding";
import { markupForPriceMargin, priceMarginForMarkup, readMarginMode } from "@/lib/budget-margin";
import { DEFAULT_MARGIN_THRESHOLDS, type MarginThresholds } from "@/lib/budget-margin-level";
import { roundMoney } from "@/lib/agent/tool-result";
import { defaultBudgetValues, type BudgetFormValues } from "@/schemas/BudgetSchema";
import { isSameBudgetValue } from "@/lib/budget-extras";
import type { AgentBudgetChanges } from "@/schemas/agent-tools";

// Cálculos del agente sobre las funciones del formulario. Puro: nunca
// persiste, así "¿y si…?" no toca ningún presupuesto. Las opciones guardadas
// pasan al formulario en budget-form-values.ts.
export { budgetOptionToFormValues, withEffectiveIva, type BudgetOptionRow } from "@/lib/agent/budget-form-values";

// El precio por hora es una referencia: va redondeado a pesos (reglas de precio del agente).
const priceOption = (net: number, iva: number, final: number, hourlyNet: number) => ({
  net: roundMoney(net),
  iva: roundMoney(iva),
  final: roundMoney(final),
  hourlyNet: Math.round(hourlyNet),
});

export type BudgetCalculation = ReturnType<typeof runBudgetCalculation>;

// thresholds: los cortes del aviso de margen bajo (Configuración → Presupuestos).
export const runBudgetCalculation = (values: BudgetFormValues, thresholds: MarginThresholds = DEFAULT_MARGIN_THRESHOLDS) => {
  const totals = calculateBudgetTotals(values);
  return {
    totalHours: Math.round(totals.totalHours * 100) / 100,
    laborCost: roundMoney(totals.laborCost),
    contributions: roundMoney(totals.totalContribsExtra),
    transport: roundMoney(totals.transport),
    extras: roundMoney(totals.extrasCost),
    // Dentro de contributions y de serviceCost; aparte para poder explicarlo.
    bse: roundMoney(totals.bseVal),
    leave: roundMoney(totals.leaveVal),
    overhead: roundMoney(totals.overheadCost), // gastos generales, dentro de serviceCost
    // Va arriba del costo y la ganancia, dentro del precio sin IVA (sin productos).
    irae: roundMoney(totals.iraeAmountService),
    products: roundMoney(totals.products),
    serviceCost: roundMoney(totals.costBasisNoProducts),
    serviceRevenue: roundMoney(totals.revenueAmountService),
    productsRevenue: roundMoney(totals.revenueAmountProducts),
    // Recargo sobre costo del servicio (revenue_percent). No es el margen.
    revenuePercent: Number(values.revenue_percent) || 0,
    // Con qué se pidió el precio, y los dos porcentajes de cada opción.
    marginMode: readMarginMode(values.margin_mode),
    margins: describeCalculationMargins(totals, thresholds),
    ivaPercent: Number(values.iva) || 22,
    withoutProducts: priceOption(
      totals.priceNoTaxService,
      totals.ivaAmountService,
      totals.finalPriceService,
      totals.hourlyPriceNoTaxService
    ),
    withProducts:
      totals.products > 0
        ? priceOption(
            totals.totalPreTaxWithProducts,
            totals.totalIvaWithProducts,
            totals.totalFinalWithProducts,
            totals.hourlyPriceNoTaxWithProducts
          )
        : null,
  };
};

// Los importes citables viven en budget-amounts.ts.
export { getCalculationAmounts, getStoredOptionAmounts } from "@/lib/agent/budget-amounts";

const CONTRIBUTIONS = [
  ["incidence_enabled", "incidence_contribution"],
  ["company_enabled", "company_contribution"],
  ["personal_enabled", "personal_contribution"],
] as const;

// Los insumos que ven el modelo y la UI, aportes incluidos: un campo que no se
// muestra es un campo que el modelo termina adivinando.
export const describeBudgetInputs = (values: BudgetFormValues) => ({
  visits: values.visits,
  visitType: values.visit_type,
  hoursPerVisit: values.hours_per_visit,
  employees: values.employees,
  nominalHour: values.nominal_hour,
  // revenuePercent es el recargo sobre costo; priceMarginPercent, el margen
  // sobre precio del servicio; marginMode, con cuál se pidió.
  revenuePercent: values.revenue_percent,
  priceMarginPercent: Math.round(priceMarginForMarkup(Number(values.revenue_percent) || 0, values.irae_percent) * 100) / 100,
  marginMode: readMarginMode(values.margin_mode),
  productsPrice: values.products_price,
  productsRevenuePercent: values.products_revenue_percent,
  transportationCost: values.transportation_cost,
  extras: values.extras,
  // null: presupuesto anterior al BSE, sin calcular (se calcula con calculateBse).
  bsePercent: values.bse_contribution ?? null,
  // null: anterior al IRAE, su precio no lo incluye (se calcula con calculateIrae).
  iraePercent: values.irae_percent ?? null,
  leavePercent: values.leave_contribution ?? null, // null: anterior, su precio no los incluye
  overheadPerHour: values.overhead_per_hour ?? null,
  ivaPercent: values.iva,
  contributions: {
    incidence: values.incidence_enabled ? values.incidence_contribution : 0,
    company: values.company_enabled ? values.company_contribution : 0,
    personal: values.personal_enabled ? values.personal_contribution : 0,
  },
});

export const CHANGEABLE_FIELDS = [
  "visits", "visit_type", "hours_per_visit", "employees", "nominal_hour", "revenue_percent",
  "products_price", "products_revenue_percent", "transportation_cost", "extras", "bse_contribution", "irae_percent", "iva",
  "incidence_enabled", "company_enabled", "personal_enabled",
  "incidence_contribution", "company_contribution", "personal_contribution", "leave_contribution", "overhead_per_hour",
  "margin_mode",
] as const;

// Aplica cambios como el formulario, que recalcula solo el precio final. Un
// aporte habilitado con 0 % toma el default y el estimado de productos va en
// múltiplos de $ 500 (roundPrice es de agent-pricing.ts). changedFields
// compara con la base: un valor igual no cuenta y uno pisado queda a la vista.
export const applyBudgetChanges = (values: BudgetFormValues, changes: AgentBudgetChanges) => {
  const { estimateTransport, estimateProducts, price_margin: priceMargin, ...fields } = changes;
  const next: BudgetFormValues = { ...values };
  Object.entries(fields).forEach(([key, value]) => {
    if (key === "roundPrice" || key === "calculateBse" || key === "calculateIrae" || value === undefined || value === null) return;
    (next as Record<string, unknown>)[key] = value;
  });
  CONTRIBUTIONS.forEach(([enabledKey, percentKey]) => {
    if (next[enabledKey] && !(Number(next[percentKey]) > 0)) next[percentKey] = defaultBudgetValues[percentKey];
  });
  // Un margen sobre precio pedido da el recargo con el IRAE ya aplicado. Un
  // recargo pedido por el usuario lo marca applyAgentChanges: el redondeo y
  // el precio objetivo también mueven revenue_percent y no cambian el modo.
  if (priceMargin !== undefined && priceMargin !== null) {
    next.revenue_percent = markupForPriceMargin(priceMargin, next.irae_percent);
    next.margin_mode = "price_margin";
  }
  const estimates = calculateEstimates(next);
  if (estimateTransport) next.transportation_cost = estimates.transportation_cost;
  if (estimateProducts) next.products_price = roundProductsPrice(estimates.products_price);
  next.price = Number(calculateBudgetTotals(next).totalFinalWithProducts.toFixed(2));

  // margin_mode lo mueve solo un porcentaje pedido: no es otro cambio (la
  // propuesta sí lo muestra, en describeChanges).
  const changedFields = CHANGEABLE_FIELDS.filter(
    (key) => key !== "margin_mode" && !isSameBudgetValue(next[key], values[key])
  );
  return { values: next, changedFields };
};

// El margen de servicio que da un precio objetivo sin IVA y sin productos.
// Si el objetivo no cubre el costo, el margen queda en 0 y wasClamped avisa.
export const solveTargetPrice = (
  values: BudgetFormValues,
  target: { kind: "hourly" | "service"; amount: number }
) => {
  const totals = calculateBudgetTotals(values);
  const solve =
    target.kind === "hourly" ? calculateRevenuePercentForHourlyTarget : calculateRevenuePercentForServiceTarget;
  const result = solve(target.amount, totals.totalHours, totals.costBasisNoProducts, values.irae_percent);
  if (!result.canCalculate) return null;

  const solved = applyBudgetChanges(values, { revenue_percent: result.revenuePercent });
  return {
    revenuePercent: result.revenuePercent,
    wasClamped: result.wasClamped,
    minimumHourlyPrice: roundMoney(result.minimumHourlyPrice),
    minimumServicePrice: roundMoney(result.minimumServicePrice),
    values: solved.values,
  };
};
