import {
  calculateBudgetTotals,
  calculateEstimates,
  calculateRevenuePercentForHourlyTarget,
  calculateRevenuePercentForServiceTarget,
} from "@/lib/budget-calculations";
import { changedBudgetFields, syncLineCosts } from "@/lib/agent/budget-line-changes";
import { describeCalculationMargins } from "@/lib/agent/budget-margins";
import { roundProductsPrice } from "@/lib/agent/price-rounding";
import { markupForPriceMargin, readMarginMode } from "@/lib/budget-margin";
import { DEFAULT_MARGIN_THRESHOLDS, type MarginThresholds } from "@/lib/budget-margin-level";
import { hasExtraTeam, listTeamLines } from "@/lib/budget-team";
import { roundMoney } from "@/lib/agent/tool-result";
import { defaultBudgetValues, type BudgetFormValues } from "@/schemas/BudgetSchema";
import type { AgentBudgetChanges } from "@/schemas/agent-tools";

// Cálculos del agente sobre las funciones del formulario. Puro: nunca
// persiste, así "¿y si…?" no toca ningún presupuesto. Las opciones guardadas
// pasan al formulario en budget-form-values.ts.
export { budgetOptionToFormValues, withEffectiveIva, type BudgetOptionRow } from "@/lib/agent/budget-form-values";
export { describeBudgetInputs } from "@/lib/agent/budget-inputs";
export { CHANGEABLE_FIELDS } from "@/lib/agent/budget-line-changes";

// El precio por hora es una referencia: va redondeado a pesos (reglas de precio del agente).
const priceOption = (net: number, iva: number, final: number, hourlyNet: number) => ({
  net: roundMoney(net),
  iva: roundMoney(iva),
  final: roundMoney(final),
  hourlyNet: Math.round(hourlyNet),
});

// Las horas del mes y la mano de obra de cada línea del equipo, la principal
// primero. Sin líneas sumadas va vacío: ya lo dicen los totales.
const describeTeamCost = (values: BudgetFormValues, laborCost: number) => {
  if (!hasExtraTeam(values.team)) return [];
  const lines = listTeamLines(values);
  const nominal = lines.reduce((total, line) => total + line.monthlyHours * line.nominalHour, 0);
  return lines.map((line) => ({
    role: line.role,
    monthlyHours: Math.round(line.monthlyHours * 100) / 100,
    laborCost: nominal > 0 ? roundMoney((laborCost * line.monthlyHours * line.nominalHour) / nominal) : 0,
  }));
};

export type BudgetCalculation = ReturnType<typeof runBudgetCalculation>;

// thresholds: los cortes del aviso de margen bajo (Configuración → Presupuestos).
export const runBudgetCalculation = (values: BudgetFormValues, thresholds: MarginThresholds = DEFAULT_MARGIN_THRESHOLDS) => {
  const totals = calculateBudgetTotals(values);
  return {
    totalHours: Math.round(totals.totalHours * 100) / 100,
    laborCost: roundMoney(totals.laborCost),
    teamCost: describeTeamCost(values, totals.laborCost),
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

// Pedidos que no son un campo del presupuesto: los resuelven agent-pricing.ts
// y syncLineCosts.
const NOT_FIELDS = new Set(["roundPrice", "calculateBse", "calculateIrae", "ticket_price"]);

// Aplica cambios como el formulario, que recalcula solo el precio final. Un
// aporte habilitado con 0 % toma el default y el estimado de productos va en
// múltiplos de $ 500 (roundPrice es de agent-pricing.ts). changedFields
// compara con la base: un valor igual no cuenta y uno pisado queda a la vista.
export const applyBudgetChanges = (values: BudgetFormValues, changes: AgentBudgetChanges) => {
  const { estimateTransport, estimateProducts, price_margin: priceMargin, ...fields } = changes;
  let next: BudgetFormValues = { ...values };
  Object.entries(fields).forEach(([key, value]) => {
    if (NOT_FIELDS.has(key) || value === undefined || value === null) return;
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
  next = syncLineCosts(next, changes);
  next.price = Number(calculateBudgetTotals(next).totalFinalWithProducts.toFixed(2));

  // margin_mode lo mueve solo un porcentaje pedido: no es otro cambio (la
  // propuesta sí lo muestra, en describeChanges).
  const changedFields = changedBudgetFields(next, values).filter((field) => field !== "margin_mode");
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
