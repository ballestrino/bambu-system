import { applyBudgetChanges } from "@/lib/agent/budget-calculation";
import { changedBudgetFields, teamFrequencyError, type ChangeableField } from "@/lib/agent/budget-line-changes";
import { BUSINESS_PROFILE } from "@/lib/agent/business-profile";
import { applyBseKeepingPrice, BSE_KEEP_PRICE_ERRORS } from "@/lib/budget-bse";
import { isSameBudgetValue } from "@/lib/budget-extras";
import { applyIraeKeepingPrice, IRAE_KEEP_PRICE_ERRORS } from "@/lib/budget-irae";
import { roundUpToPriceStep } from "@/lib/agent/price-rounding";
import { priceMarginForMarkup } from "@/lib/budget-margin";
import { roundMoney } from "@/lib/agent/tool-result";
import {
  calculateBudgetTotals,
  calculateRevenuePercentForServiceTarget,
} from "@/lib/budget-calculations";
import type { AgentBudgetChanges } from "@/schemas/agent-tools";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Las reglas de precio del agente sobre applyBudgetChanges. Las
// aplica el cálculo y no el modelo: draftEmail solo acepta importes que
// salieron de una tool. calculateBudget y las propuestas de crear y guardar
// pasan por acá, así lo que se guarda es lo que se calculó. Puro.
export type PriceRounding = {
  from: number;
  to: number;
  // Recargo sobre costo (revenue_percent) antes y después.
  revenuePercentFrom: number;
  revenuePercentTo: number;
  // Margen sobre precio del servicio antes y después (salidas nuevas).
  priceMarginFrom?: number;
  priceMarginTo?: number;
};

const serviceNet = (values: BudgetFormValues) =>
  roundMoney(calculateBudgetTotals(values).priceNoTaxService);

// El precio lindo: el total mensual del servicio sin IVA sube al próximo
// múltiplo de $ 100 subiendo el margen, con la cuenta del precio objetivo. Si
// ya es múltiplo, o no hay horas ni costo, queda igual. El margen va con 6
// decimales: con costos de más de $ 1.000.000 por mes el precio puede no caer
// en la centena, y entonces tampoco se toca.
export const applyNicePrice = (values: BudgetFormValues) => {
  const totals = calculateBudgetTotals(values);
  const from = roundMoney(totals.priceNoTaxService);
  const target = roundUpToPriceStep(from);
  if (target === from) return { values, rounding: null };
  const solved = calculateRevenuePercentForServiceTarget(
    target,
    totals.totalHours,
    totals.costBasisNoProducts,
    values.irae_percent
  );
  if (!solved.canCalculate) return { values, rounding: null };

  const next = applyBudgetChanges(values, { revenue_percent: solved.revenuePercent }).values;
  if (serviceNet(next) !== target) return { values, rounding: null };
  const rounding: PriceRounding = {
    from,
    to: target,
    revenuePercentFrom: Number(values.revenue_percent) || 0,
    revenuePercentTo: next.revenue_percent,
    priceMarginFrom: Math.round(priceMarginForMarkup(Number(values.revenue_percent) || 0, values.irae_percent) * 100) / 100,
    priceMarginTo: Math.round(priceMarginForMarkup(next.revenue_percent, next.irae_percent) * 100) / 100,
  };
  return { values: next, rounding };
};

// Los valores por defecto son de 1 visita semanal de 4 horas: un presupuesto
// nuevo estima transporte y productos con sus propias horas, salvo que vengan
// los montos o las líneas, o se pida no estimarlos.
const withNewBudgetEstimates = (changes: AgentBudgetChanges): AgentBudgetChanges => ({
  ...changes,
  estimateTransport:
    changes.estimateTransport ??
    (changes.transportation_cost == null && changes.transport_items == null && changes.ticket_price == null),
  estimateProducts: changes.estimateProducts ?? (changes.products_price == null && changes.product_items == null),
});

// Se redondea cuando el presupuesto es nuevo o cambia su precio sin IVA (el
// IVA y los productos no lo mueven). Un margen pedido se respeta salvo
// roundPrice true, y roundPrice false deja el precio exacto.
const shouldRoundPrice = (
  changes: AgentBudgetChanges,
  isNew: boolean,
  before: BudgetFormValues,
  after: BudgetFormValues
) => {
  if (changes.roundPrice != null) return changes.roundPrice;
  if (changes.revenue_percent != null || changes.price_margin != null) return false;
  return isNew || serviceNet(after) !== serviceNet(before);
};

type ChangedFields = ChangeableField[];

// calculateBse o calculateIrae que no se pudo aplicar, o una línea de equipo
// con la frecuencia a medias: la tool lo devuelve como error, con su código.
export type KeepPriceError = {
  code: "cannot_calculate_bse" | "cannot_calculate_irae" | "invalid_team_frequency";
  message: string;
};

export type AgentChangesResult = {
  values: BudgetFormValues;
  changedFields: ChangedFields;
  rounding: PriceRounding | null;
  keepPriceError: KeepPriceError | null;
};

type Applied = { values: BudgetFormValues; changedFields: ChangedFields; keepPriceError: KeepPriceError | null };

const KEEP_PRICE = {
  bse: { apply: applyBseKeepingPrice, code: "cannot_calculate_bse", errors: BSE_KEEP_PRICE_ERRORS },
  irae: { apply: applyIraeKeepingPrice, code: "cannot_calculate_irae", errors: IRAE_KEEP_PRICE_ERRORS },
} as const;

// calculateBse y calculateIrae después de los demás cambios: el BSE o el IRAE
// sale del margen y el precio sin IVA queda igual, así que no se redondea.
const keepingPrice = (applied: Applied, kind: keyof typeof KEEP_PRICE): Applied => {
  const rule = KEEP_PRICE[kind];
  const result = rule.apply(applied.values);
  if (!result.ok) return { ...applied, keepPriceError: { code: rule.code, message: rule.errors[result.reason] } };
  const values = {
    ...result.values,
    price: Number(calculateBudgetTotals(result.values).totalFinalWithProducts.toFixed(2)),
  };
  const moved = changedBudgetFields(values, applied.values);
  return { values, changedFields: [...new Set([...applied.changedFields, ...moved])], keepPriceError: null };
};

// Lo que se tipeó en el editor de la 43 ("edited") se guarda como en el
// generador: sin cambios, estimados ni redondeo, y un aporte habilitado en 0
// queda en 0. Solo se recalcula el precio final, como hace el formulario.
const asEdited = (values: BudgetFormValues) => {
  const changedFields: ChangedFields = [];
  const price = Number(calculateBudgetTotals(values).totalFinalWithProducts.toFixed(2));
  return { values: { ...values, price }, changedFields, rounding: null };
};

// changedFields es lo que se pidió (y lo que estima un presupuesto nuevo): el
// margen del redondeo va aparte, en rounding.
export const applyAgentChanges = (
  base: { source: string; values: BudgetFormValues },
  changes: AgentBudgetChanges
): AgentChangesResult => {
  if (base.source === "edited") return { ...asEdited(base.values), keepPriceError: null };
  const frequencyError = teamFrequencyError(changes.team);
  if (frequencyError) {
    return { values: base.values, changedFields: [], rounding: null, keepPriceError: { code: "invalid_team_frequency", message: frequencyError } };
  }
  const isNew = base.source === "defaults";
  let step: Applied = {
    ...applyBudgetChanges(base.values, isNew ? withNewBudgetEstimates(changes) : changes),
    keepPriceError: null,
  };
  // Un recargo sobre costo pedido (y distinto del que tenía) queda guardado
  // como tal; repetir el mismo no cambia nada.
  if (
    changes.revenue_percent != null &&
    changes.price_margin == null &&
    !isSameBudgetValue(changes.revenue_percent, base.values.revenue_percent)
  ) {
    step = { ...step, values: { ...step.values, margin_mode: "cost_markup" } };
  }
  if (changes.calculateBse) step = keepingPrice(step, "bse");
  if (changes.calculateIrae && !step.keepPriceError) step = keepingPrice(step, "irae");
  if (step.keepPriceError) return { values: base.values, changedFields: [], rounding: null, keepPriceError: step.keepPriceError };
  const applied = { values: step.values, changedFields: step.changedFields };
  if (!shouldRoundPrice(changes, isNew, base.values, applied.values)) return { ...applied, rounding: null, keepPriceError: null };
  const nice = applyNicePrice(applied.values);
  return { values: nice.values, changedFields: applied.changedFields, rounding: nice.rounding, keepPriceError: null };
};

const money = new Intl.NumberFormat("es-UY", {
  style: "currency",
  currency: "UYU",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percent = new Intl.NumberFormat("es-UY", { maximumFractionDigits: 2 });

// El aviso de la tarjeta de una propuesta que redondeó el precio, con los dos
// porcentajes.
const marginMove = (rounding: PriceRounding) =>
  rounding.priceMarginFrom !== undefined && rounding.priceMarginTo !== undefined
    ? `el margen sobre precio pasa de ${percent.format(rounding.priceMarginFrom)} % a ${percent.format(rounding.priceMarginTo)} % y el recargo sobre costo`
    : "el recargo sobre costo";

export const describeRounding = (rounding: PriceRounding | null) =>
  rounding
    ? `El precio sin IVA sube de ${money.format(rounding.from)} a ${money.format(rounding.to)} (próximo múltiplo de $ ${BUSINESS_PROFILE.priceStep}): ${marginMove(rounding)} pasa de ${percent.format(rounding.revenuePercentFrom)} % a ${percent.format(rounding.revenuePercentTo)} %.`
    : null;
