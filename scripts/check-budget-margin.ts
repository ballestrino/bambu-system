// Margen sobre precio y recargo sobre costo (feature 82), con los números de
// "Oficinas Maldonado 2 veces por semana 3 horas (enero 2027)".
import assert from "node:assert/strict";

import { buildBudgetOptionRows } from "../lib/budget-option-rows";
import { calculateBudgetTotals } from "../lib/budget-calculations";
import {
  markupForPriceMargin,
  marginsFromTotals,
  priceMarginForMarkup,
  readMarginMode,
} from "../lib/budget-margin";
import { marginLevel, marginLevelRange, marginWarning, DEFAULT_MARGIN_THRESHOLDS } from "../lib/budget-margin-level";
import { storedOptionMargins } from "../lib/budget-option-margins";
import { budgetOptionToFormValues, runBudgetCalculation } from "../lib/agent/budget-calculation";
import { applyAgentChanges } from "../lib/agent/agent-pricing";
import { calculationMargins } from "../lib/agent/budget-margins";
import { formatBusinessProfile } from "../lib/agent/business-profile";
import { BudgetCostSettingsSchema, BudgetSchema, DEFAULT_BUDGET_COST_SETTINGS, defaultBudgetValues } from "../schemas/BudgetSchema";

const near = (actual: number | null, expected: number, tolerance: number, label: string) => {
  assert.ok(actual !== null && Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected}`);
};

// El presupuesto oficial de producción, tal cual está guardado.
const maldonado = {
  visits: 2, visit_type: "week" as const, hours_per_visit: 3, nominal_hour: 293.08, nominal_salary: 0, employees: 1,
  incidence_contribution: 13.415, company_contribution: 12.625, personal_contribution: 18.1,
  bse_contribution: 5.2, irae_percent: 3, leave_contribution: 7, overhead_per_hour: 40,
  transportation_cost: 535.68, products_iva: 0, extras: [], products_revenue_percent: 0,
  revenue_percent: 26.129836, iva: 22,
};
const serviceRow = { ...maldonado, has_products: false, products_price: 0, price: 19154.00001055605 };
const productsRow = { ...maldonado, has_products: true, products_price: 1041, price: 20463.3 };

// 1. Los números del pedido.
const totals = calculateBudgetTotals(budgetOptionToFormValues({ name: "", description: null, budgetOptions: [productsRow] }));
near(totals.costBasisNoProducts, 12074, 0.5, "costo base");
near(totals.priceNoTaxService, 15700, 0.01, "precio");
near(totals.iraeAmountService, 471, 0.01, "IRAE");
near(totals.revenueAmountService, 3155, 0.5, "ganancia");
const margins = marginsFromTotals(totals);
near(margins.service.costMarkup, 26.13, 0.005, "recargo");
near(margins.service.priceMargin, 20.1, 0.005, "margen sobre precio");
assert.ok(margins.withProducts);
near(margins.withProducts.profit, 3155, 0.5, "ganancia con productos");
near(totals.totalPreTaxWithProducts, 16773.2, 0.01, "precio con productos");
near(margins.withProducts.priceMargin, 18.81, 0.005, "margen con productos");

// Las opciones guardadas dan lo mismo con su precio guardado.
near(storedOptionMargins(serviceRow).priceMargin, 20.1, 0.005, "guardada sin productos");
near(storedOptionMargins(productsRow).priceMargin, 18.81, 0.005, "guardada con productos");

// 2. La inversa: con M = 20,10 % el precio vuelve a ≈ $ 15.700.
const markup = markupForPriceMargin(20.1, 3);
near(12074 * (1 + markup / 100) / 0.97, 15700, 1, "precio por margen");
near(12074 / (1 - 0.201 - 0.03), 15700, 1, "fórmula directa");
near(priceMarginForMarkup(markup, 3), 20.1, 1e-6, "ida y vuelta");
near(priceMarginForMarkup(26.13, 3), 20.1, 0.005, "recargo → margen");
// Sin IRAE (presupuesto viejo): M = R / (1 + R).
near(priceMarginForMarkup(25, null), 20, 1e-9, "sin IRAE");
near(markupForPriceMargin(20, null), 25, 1e-6, "sin IRAE, inversa");
// El margen no llega a 100 % − IRAE: un valor absurdo no da un precio infinito.
assert.ok(Number.isFinite(markupForPriceMargin(99, 3)));

// 3. El aviso.
assert.equal(marginLevel(margins.service.priceMargin), "ok");
assert.equal(marginLevel(margins.withProducts.priceMargin), "low");
const cases: Array<[number, string]> = [
  [20, "ok"], [19.99, "low"], [15, "low"], [14.99, "very_low"], [10, "very_low"], [9.99, "critical"], [-5, "critical"],
];
cases.forEach(([value, level]) => assert.equal(marginLevel(value), level, `${value} %`));
assert.equal(marginLevel(null), "ok");
assert.equal(marginWarning(18.4)?.text, "Margen sobre precio 18,4% · por debajo del 20%");
assert.equal(marginWarning(19.99)?.text, "Margen sobre precio 19,99% · por debajo del 20%");
assert.equal(marginWarning(12)?.label, "Margen muy bajo");
assert.equal(marginWarning(5)?.label, "Margen crítico");
assert.equal(marginWarning(20.1), null);
// Los cortes vienen de Configuración.
const custom = { ...DEFAULT_MARGIN_THRESHOLDS, marginLowPercent: 25 };
assert.equal(marginLevel(20.1, custom), "low");
const range = marginLevelRange("very_low", DEFAULT_MARGIN_THRESHOLDS);
near(range.gte ?? null, 9.995, 1e-9, "desde");
near(range.lt, 14.995, 1e-9, "hasta");
// El rango y el nivel dicen lo mismo en los bordes.
[19.996, 19.994, 15, 14.996, 10, 9.994].forEach((value) => {
  const level = marginLevel(value);
  const inLow = value >= marginLevelRange("low", DEFAULT_MARGIN_THRESHOLDS).gte! && value < marginLevelRange("low", DEFAULT_MARGIN_THRESHOLDS).lt;
  assert.equal(level === "low", inLow, `borde ${value}`);
});
const ordered = BudgetCostSettingsSchema.safeParse({ ...DEFAULT_BUDGET_COST_SETTINGS, marginVeryLowPercent: 25 });
assert.equal(ordered.success, false);
assert.equal(BudgetCostSettingsSchema.safeParse(DEFAULT_BUDGET_COST_SETTINGS).success, true);

// 4. Datos: un presupuesto nuevo es por margen; uno guardado antes, por recargo.
assert.equal(defaultBudgetValues.margin_mode, "price_margin");
assert.equal(BudgetSchema.parse({ ...defaultBudgetValues, name: "x", margin_mode: undefined }).margin_mode, "price_margin");
assert.equal(readMarginMode(undefined), "cost_markup");
assert.equal(budgetOptionToFormValues({ name: "", description: null, budgetOptions: [serviceRow] }).margin_mode, "cost_markup");
const rows = buildBudgetOptionRows({
  ...budgetOptionToFormValues({ name: "x", description: null, budgetOptions: [productsRow] }),
  margin_mode: "price_margin",
});
assert.equal(rows.length, 2);
rows.forEach((row) => assert.equal(row.margin_mode, "price_margin"));
near(rows[0].price_margin, 18.81, 0.005, "fila con productos");
near(rows[1].price_margin, 20.1, 0.005, "fila sin productos");
near(rows[1].cost_markup, 26.13, 0.005, "recargo de la fila");
// Guardar no mueve el precio: es el mismo que da el recargo guardado.
near(rows[1].price, 19154, 0.01, "precio guardado");

// 5. El agente: pide margen sobre precio, informa los dos y avisa.
const stored = budgetOptionToFormValues({ name: "Maldonado", description: null, budgetOptions: [productsRow] });
const asked = applyAgentChanges({ source: "budget", values: stored }, { price_margin: 20.1 });
assert.equal(asked.values.margin_mode, "price_margin");
near(asked.values.revenue_percent, 26.13, 0.01, "recargo del margen pedido");
assert.equal(asked.rounding, null, "un porcentaje pedido no se redondea");
assert.ok(!asked.changedFields.includes("margin_mode"));
const agentCalc = runBudgetCalculation(asked.values, DEFAULT_BUDGET_COST_SETTINGS);
near(agentCalc.margins.withoutProducts.priceMarginPercent, 20.1, 0.01, "agente sin productos");
near(agentCalc.margins.withoutProducts.costMarkupPercent, 26.13, 0.02, "agente recargo");
assert.equal(agentCalc.margins.withoutProducts.warning, null);
assert.equal(agentCalc.margins.withProducts?.warning?.level, "low");
// Con cortes de Configuración más altos, avisa también sin productos.
assert.equal(runBudgetCalculation(asked.values, { ...DEFAULT_BUDGET_COST_SETTINGS, marginLowPercent: 25 }).margins.withoutProducts.warning?.level, "low");
// Un recargo pedido queda como recargo; uno igual al que tenía no cambia nada.
assert.equal(applyAgentChanges({ source: "budget", values: asked.values }, { revenue_percent: 30 }).values.margin_mode, "cost_markup");
assert.equal(applyAgentChanges({ source: "budget", values: asked.values }, { revenue_percent: asked.values.revenue_percent }).values.margin_mode, "price_margin");
// Una tarjeta vieja sin margins los arma con sus importes.
const { margins: _drop, ...oldCalc } = agentCalc;
void _drop;
near(calculationMargins(oldCalc).withoutProducts.priceMarginPercent, 20.1, 0.02, "tarjeta vieja");
// El prompt: "margen" a secas es margen sobre precio, los dos con nombre y los cortes.
const profile = formatBusinessProfile(DEFAULT_BUDGET_COST_SETTINGS);
assert.match(profile, /"Margen" a secas, o sin aclarar, es margen sobre precio/);
assert.match(profile, /nunca "margen" a secas/);
assert.ok(profile.includes("menos de 20 % es margen bajo (amarillo), menos de 15 % muy bajo (naranja) y menos de 10 % crítico (rojo)"));
assert.ok(profile.includes("margen sobre precio 30,1 % (recargo sobre costo 45 %)"));

console.log("check:budget-margin OK");
