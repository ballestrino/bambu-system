import assert from "node:assert/strict";

import { buildBudgetSummary } from "../components/budgets/create-budget/budget-summary-model";
import { buildOfficialDetailOption } from "../components/official-budgets/official-budget-model";
import type { OfficialBudgetOptionDto } from "../components/official-budgets/types";
import { applyAgentChanges } from "../lib/agent/agent-pricing";
import { budgetOptionToFormValues, describeBudgetInputs, runBudgetCalculation } from "../lib/agent/budget-calculation";
import { valuesFromInputs } from "../lib/agent/budget-draft";
import { officialOptionProfit, storedOptionProfit } from "../lib/agent/budget-profit";
import { describeChanges } from "../lib/agent/proposal-summary";
import { applyBseKeepingPrice } from "../lib/budget-bse";
import { calculateBudgetTotals, calculateRevenuePercentForServiceTarget } from "../lib/budget-calculations";
import { applyIraeKeepingPrice } from "../lib/budget-irae";
import { buildBudgetOptionRows } from "../lib/budget-option-rows";
import { formatBudgetForAI } from "../lib/format-budget";
import { createOfficialBudgetSnapshot } from "../lib/official-budgets/snapshot";
import { budgetChangesSchema } from "../schemas/agent-tools";
import { BudgetSchema, defaultBudgetValues, IRAE_DEFAULT_PERCENT, type BudgetFormValues } from "../schemas/BudgetSchema";

// IRAE (feature 80): 3 % de lo facturado sin IVA, sumado al precio. null en
// los presupuestos de antes, que no cambian de precio.
const near = (actual: number, expected: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≈ ${expected}`);
const finalPrice = (values: BudgetFormValues) => Number(calculateBudgetTotals(values).totalFinalWithProducts.toFixed(2));
const old: BudgetFormValues = { ...defaultBudgetValues, name: "Viejo", irae_percent: null, products_price: 1500, products_revenue_percent: 15 };
const current: BudgetFormValues = { ...old, irae_percent: IRAE_DEFAULT_PERCENT };

// --- Defaults and schema: new budgets carry 3%; null and a missing field stay null.
assert.equal(IRAE_DEFAULT_PERCENT, 3);
assert.equal(defaultBudgetValues.irae_percent, 3);
assert.equal(BudgetSchema.parse(old).irae_percent, null);
const withoutField: Partial<BudgetFormValues> = { ...old };
delete withoutField.irae_percent;
assert.equal(BudgetSchema.parse(withoutField).irae_percent, null);
assert.equal(BudgetSchema.safeParse({ ...old, irae_percent: 60 }).success, false);

// --- Without IRAE the price is cost + margin, as always.
const before = calculateBudgetTotals(old);
assert.equal(before.totalIraeWithProducts, 0);
near(before.priceNoTaxService, before.costBasisNoProducts + before.revenueAmountService);
near(before.priceNoTaxProducts, before.products + before.revenueAmountProducts);

// --- With 3% the margin stays and the price grows to cover it: price × 0.97 = cost + margin.
const after = calculateBudgetTotals(current);
assert.equal(after.iraePercent, 3);
near(after.costBasisNoProducts, before.costBasisNoProducts);
near(after.revenueAmountService, before.revenueAmountService);
near(after.priceNoTaxService, before.priceNoTaxService / 0.97);
near(after.priceNoTaxProducts, before.priceNoTaxProducts / 0.97);
near(after.iraeAmountService, after.priceNoTaxService * 0.03);
near(after.totalIraeWithProducts, after.totalPreTaxWithProducts * 0.03);
near(after.totalIvaWithProducts, after.totalPreTaxWithProducts * 0.22);
// The saved profit is the margin: price without IVA − cost − IRAE.
const rows = buildBudgetOptionRows({ ...current, price: finalPrice(current) });
assert.deepEqual(rows.map((row) => [row.has_products, row.irae_percent]), [[true, 3], [false, 3]]);
near(rows[0].profit, after.totalPreTaxWithProducts - after.costBasisNoProducts - after.products - after.totalIraeWithProducts);
near(rows[1].profit, after.priceNoTaxService - after.costBasisNoProducts - after.iraeAmountService);
assert.equal(buildBudgetOptionRows({ ...old, price: finalPrice(old) })[1].irae_percent, null);

// --- The summary shows the IRAE row and the bar adds up to the price.
for (const withProducts of [false, true]) {
  const summary = buildBudgetSummary(current, withProducts);
  assert.ok(summary.rows.some((row) => row.key === "irae"), `irae row ${withProducts}`);
  near(summary.segments.reduce((sum, segment) => sum + segment.amount, 0), summary.price, 1e-6);
  assert.ok(!buildBudgetSummary(old, withProducts).rows.some((row) => row.key === "irae"));
}

// --- Price targets include the IRAE: the floor is cost / 0.97 and the target is met.
const target = calculateRevenuePercentForServiceTarget(30_000, after.totalHours, after.costBasisNoProducts, 3);
near(target.minimumServicePrice, after.costBasisNoProducts / 0.97);
near(calculateBudgetTotals({ ...current, revenue_percent: target.revenuePercent }).priceNoTaxService, 30_000, 0.001);
assert.equal(calculateRevenuePercentForServiceTarget(1, after.totalHours, after.costBasisNoProducts, 3).wasClamped, true);

// --- Calcular IRAE: sets 3% and keeps the service price to the cent, lowering only the margins.
for (const sample of [
  old,
  { ...old, products_price: 0, revenue_percent: 37.5, hours_per_visit: 3.5, visits: 3, employees: 2 },
  { ...old, visit_type: "days" as const, visits: 7, nominal_hour: 243.17, revenue_percent: 61.123456 },
  { ...old, extras: [{ name: "Camión", amount: 2500 }], personal_enabled: false, revenue_percent: 30, bse_contribution: null },
]) {
  const result = applyIraeKeepingPrice(sample);
  assert.ok(result.ok);
  assert.equal(result.values.irae_percent, IRAE_DEFAULT_PERCENT);
  assert.ok(result.revenuePercentTo < result.revenuePercentFrom);
  assert.equal(result.productsPriceIncrease, 0);
  assert.equal(finalPrice(result.values), finalPrice(sample));
  const kept = calculateBudgetTotals(result.values);
  const was = calculateBudgetTotals(sample);
  near(kept.priceNoTaxService, was.priceNoTaxService);
  near(was.revenueAmountService - kept.revenueAmountService, kept.iraeAmountService);
}
// Products without margin cannot pay their IRAE: the service price stays, products go up.
const noProductMargin = applyIraeKeepingPrice({ ...old, products_revenue_percent: 0 });
assert.ok(noProductMargin.ok);
assert.equal(noProductMargin.values.products_revenue_percent, 0);
near(noProductMargin.productsPriceIncrease, 1500 / 0.97 - 1500, 0.01);
near(calculateBudgetTotals(noProductMargin.values).priceNoTaxService, before.priceNoTaxService);
assert.deepEqual(
  [
    applyIraeKeepingPrice(current),
    applyIraeKeepingPrice({ ...old, hours_per_visit: 0, transportation_cost: 0 }),
    applyIraeKeepingPrice({ ...old, revenue_percent: 2 }),
  ].map((result) => (result.ok ? "ok" : result.reason)),
  ["already_set", "no_cost", "not_enough_profit"]
);

// --- Calcular BSE keeps the price of a budget that already has the IRAE.
const bseOnIrae = applyBseKeepingPrice({ ...current, bse_contribution: null });
assert.ok(bseOnIrae.ok);
assert.equal(finalPrice(bseOnIrae.values), finalPrice({ ...current, bse_contribution: null }));

// --- A saved option without the field reads without IRAE; no options, the default.
const option = { ...old, has_products: true, extras: [] };
assert.equal(budgetOptionToFormValues({ name: "A", description: null, budgetOptions: [option] }).irae_percent, null);
assert.equal(budgetOptionToFormValues({ name: "A", description: null, budgetOptions: [] }).irae_percent, 3);

// --- Stored and official profits subtract the IRAE of their price.
const stored = { ...current, has_products: false };
near(storedOptionProfit(stored, runBudgetCalculation(current).withoutProducts.net), after.revenueAmountService, 0.02);
assert.equal(officialOptionProfit({ hasProducts: false, netPrice: 10_000, iraePercent: 3, calculatedServiceCostBasis: 6_000, productsCost: 0 }), 3_700);

// --- Official snapshots keep the percent and show the IRAE, not an adjustment.
const snapshot = createOfficialBudgetSnapshot({
  name: "A",
  description: null,
  updatedAt: new Date(),
  budgetCategory: [],
  budgetOptions: buildBudgetOptionRows({ ...current, price: finalPrice(current) }),
});
assert.deepEqual(snapshot.options.map((item) => item.iraePercent), [3, 3]);
for (const item of snapshot.options) {
  const detail = buildOfficialDetailOption({ ...item, id: "x" } as unknown as OfficialBudgetOptionDto, false);
  assert.ok(detail.rows.some((row) => row.key === "irae"));
  assert.ok(!detail.rows.some((row) => row.key === "rounding"), detail.rows.map((row) => row.key).join());
}
assert.equal(createOfficialBudgetSnapshot({ ...snapshotSource(old) }).options[0].iraePercent, null);

// --- The agent sees the IRAE, keeps old proposals without it and can calculate it.
assert.equal(describeBudgetInputs(old).iraePercent, null);
assert.equal(valuesFromInputs(describeBudgetInputs(current), "A").irae_percent, 3);
assert.equal(valuesFromInputs({ ...describeBudgetInputs(current), iraePercent: undefined } as never, "A").irae_percent, null);
assert.equal(runBudgetCalculation(current).irae, Math.round(after.iraeAmountService * 100) / 100);
assert.ok("calculateIrae" in budgetChangesSchema.shape);
const base = { source: "budget", values: { ...old, price: finalPrice(old) } };
const calculated = applyAgentChanges(base, { calculateIrae: true });
assert.equal(calculated.keepPriceError, null);
assert.equal(calculated.rounding, null);
assert.equal(calculated.values.price, finalPrice(old));
assert.deepEqual([...calculated.changedFields].sort(), ["irae_percent", "products_revenue_percent", "revenue_percent"]);
const again = applyAgentChanges({ source: "budget", values: calculated.values }, { calculateIrae: true });
assert.equal(again.keepPriceError?.code, "cannot_calculate_irae");
assert.match(again.keepPriceError?.message ?? "", /ya tiene el IRAE/);
const both = applyAgentChanges({ source: "budget", values: { ...old, bse_contribution: null } }, { calculateBse: true, calculateIrae: true });
assert.equal(both.keepPriceError, null);
assert.equal(both.values.price, finalPrice({ ...old, bse_contribution: null }));
assert.deepEqual(
  describeChanges(old, calculated.values).filter((change) => change.field === "irae_percent").map((change) => [change.before, change.after]),
  [["sin calcular", 3]]
);
assert.match(formatBudgetForAI({ ...old, name: "A" }), /IRAE: sin calcular/);
assert.match(formatBudgetForAI({ ...current, name: "A" }), /IRAE: 3% de lo facturado sin IVA/);

process.stdout.write("budget IRAE checks passed\n");

function snapshotSource(values: BudgetFormValues) {
  return { name: "A", description: null, updatedAt: new Date(), budgetCategory: [], budgetOptions: buildBudgetOptionRows(values) };
}
