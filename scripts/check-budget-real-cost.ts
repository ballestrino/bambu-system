import assert from "node:assert/strict";

import { buildBudgetSummary } from "../components/budgets/create-budget/budget-summary-model";
import { buildOfficialDetailOption, officialContributions } from "../components/official-budgets/official-budget-model";
import type { OfficialBudgetOptionDto } from "../components/official-budgets/types";
import { budgetOptionToFormValues, CHANGEABLE_FIELDS, describeBudgetInputs } from "../lib/agent/budget-calculation";
import { valuesFromInputs } from "../lib/agent/budget-draft";
import { formatBusinessProfile } from "../lib/agent/business-profile";
import { calculateBudgetTotals } from "../lib/budget-calculations";
import { calculateCostFloor, isBelowCostFloor } from "../lib/budget-cost-floor";
import { buildBudgetOptionRows } from "../lib/budget-option-rows";
import { formatBudgetForAI } from "../lib/format-budget";
import { officialCostFloor, officialExtrasCost, type OfficialFloorOption } from "../lib/official-budgets/cost-floor";
import { createOfficialBudgetSnapshot } from "../lib/official-budgets/snapshot";
import {
  BudgetCostSettingsSchema,
  BudgetSchema,
  DEFAULT_BUDGET_COST_SETTINGS,
  defaultBudgetValues,
  type BudgetFormValues,
} from "../schemas/BudgetSchema";

// Costo real (feature 81): hora nominal de Configuración, licencia en las
// cargas, gastos generales por hora, piso de costo y "Bajo costo" en los
// oficiales. Los presupuestos guardados antes (null) no cambian de precio.
const near = (actual: number, expected: number, tolerance = 0.01) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≈ ${expected}`);

// --- Defaults: $ 236,81, 7 % y $ 40 por hora.
assert.deepEqual(DEFAULT_BUDGET_COST_SETTINGS, { nominalHour: 236.81, leavePercent: 7, overheadPerHour: 40, marginLowPercent: 20, marginVeryLowPercent: 15, marginCriticalPercent: 10 });
assert.equal(defaultBudgetValues.nominal_hour, 236.81);
assert.equal(defaultBudgetValues.leave_contribution, 7);
assert.equal(defaultBudgetValues.overhead_per_hour, 40);
assert.equal(BudgetCostSettingsSchema.safeParse({ nominalHour: 0, leavePercent: 7, overheadPerHour: 40 }).success, false);
assert.equal(BudgetCostSettingsSchema.safeParse({ nominalHour: 240, leavePercent: 60, overheadPerHour: 40 }).success, false);

// --- The report's example: 1 visit a week, 4 hours, 1 person, transport
// calculated (4,32 × $ 52), no products, 45 % margin.
const example: BudgetFormValues = {
  ...defaultBudgetValues,
  name: "Prueba del informe",
  products_price: 0,
  transportation_cost: 224.64,
  revenue_percent: 45,
};
const totals = calculateBudgetTotals(example);
near(totals.totalHours, 17.28);
near(totals.laborCost, 4092.08);
near(totals.companyVal, 516.63);
// En el código aguinaldo y salario vacacional es 13,415 % (el informe dice 13,4 %).
assert.equal(defaultBudgetValues.incidence_contribution, 13.415);
near(totals.incidenceVal, 548.95);
near(totals.leaveVal, 286.45);
near(totals.bseVal, 212.79);
near(totals.transport, 224.64);
near(totals.overheadCost, 691.2);
near(totals.costBasisNoProducts, 6572.73);
near(totals.costBasisNoProducts / totals.totalHours, 380.37);
// Licencia dentro de "Aportes y cargas".
near(totals.totalContribsExtra, totals.companyVal + totals.incidenceVal + totals.leaveVal + totals.bseVal);

// --- Cost floor: cost + IRAE, no margin. ≈ $ 392 per hour.
const floor = calculateCostFloor(example, DEFAULT_BUDGET_COST_SETTINGS);
near(floor.hourly, 6572.73 / 0.97 / 17.28);
near(floor.hourly, 392.13);
assert.equal(isBelowCostFloor(totals.hourlyPriceNoTaxService, floor), false);
assert.equal(isBelowCostFloor(floor.hourly, floor), false);
assert.equal(isBelowCostFloor(floor.hourly - 1, floor), true);
// An old budget ($ 220, no leave, no overhead) at 45 % is under today's floor.
const oldBudget: BudgetFormValues = { ...example, nominal_hour: 220, leave_contribution: null, overhead_per_hour: null };
const oldTotals = calculateBudgetTotals(oldBudget);
near(oldTotals.costBasisNoProducts / oldTotals.totalHours, 301.73);
assert.equal(isBelowCostFloor(oldTotals.hourlyPriceNoTaxService, calculateCostFloor(oldBudget, DEFAULT_BUDGET_COST_SETTINGS)), false);
const oldAt20 = { ...oldBudget, revenue_percent: 20 };
assert.equal(isBelowCostFloor(calculateBudgetTotals(oldAt20).hourlyPriceNoTaxService, calculateCostFloor(oldAt20, DEFAULT_BUDGET_COST_SETTINGS)), true);
// The floor follows Configuración.
assert.ok(calculateCostFloor(example, { ...DEFAULT_BUDGET_COST_SETTINGS, nominalHour: 250 }).hourly > floor.hourly);

// --- Old budgets: null stays null and the price does not move.
assert.equal(BudgetSchema.parse({ ...oldBudget }).leave_contribution, null);
const withoutFields: Partial<BudgetFormValues> = { ...oldBudget };
delete withoutFields.leave_contribution;
delete withoutFields.overhead_per_hour;
assert.equal(BudgetSchema.parse(withoutFields).overhead_per_hour, null);
assert.equal(oldTotals.leaveVal, 0);
assert.equal(oldTotals.overheadCost, 0);
const [savedOld] = buildBudgetOptionRows(BudgetSchema.parse(oldBudget));
assert.equal(savedOld.leave_contribution, null);
assert.equal(savedOld.overhead_per_hour, null);
const storedOld = { ...savedOld, extras: [] };
const reread = budgetOptionToFormValues({ name: "Viejo", description: null, budgetOptions: [storedOld] });
assert.equal(reread.leave_contribution, null);
assert.equal(reread.overhead_per_hour, null);
near(calculateBudgetTotals(reread).priceNoTaxService, oldTotals.priceNoTaxService);
assert.equal(describeBudgetInputs(reread).leavePercent, null);
assert.match(formatBudgetForAI({ name: "Viejo", budgetOptions: [storedOld] }), /Licencia: sin sumar/);
// An old agent card (inputs only) keeps them null; the profile follows Configuración.
assert.equal(valuesFromInputs(describeBudgetInputs(reread), "Viejo").overhead_per_hour, null);
assert.equal(valuesFromInputs(describeBudgetInputs(example), "Nuevo").leave_contribution, 7);
assert.match(formatBusinessProfile({ ...DEFAULT_BUDGET_COST_SETTINGS, nominalHour: 250, leavePercent: 8, overheadPerHour: 45 }), /hora nominal \$ 250.*licencia 8 %.*\$ 45 por hora/);
assert.equal(BudgetCostSettingsSchema.safeParse({ ...DEFAULT_BUDGET_COST_SETTINGS, nominalHour: 240, leavePercent: "" }).success, false);

assert.ok(CHANGEABLE_FIELDS.includes("leave_contribution") && CHANGEABLE_FIELDS.includes("overhead_per_hour"));

// --- Summary: overhead row, its share of the bar.
const summary = buildBudgetSummary(example, false);
assert.ok(summary.rows.some((row) => row.key === "overhead" && row.value === "$ 691"));
assert.ok(summary.segments.some((segment) => segment.key === "overhead"));
assert.ok(!buildBudgetSummary(oldBudget, false).rows.some((row) => row.key === "overhead"));

// --- Official snapshot keeps leave and overhead in calculationMetadata, and
// the detail splits them out of "extras" and "BSE".
const snapshot = createOfficialBudgetSnapshot({
  name: "Oficial",
  description: null,
  updatedAt: new Date("2026-12-11T12:00:00Z"),
  budgetCategory: [],
  budgetOptions: buildBudgetOptionRows(BudgetSchema.parse(example)).map((row) => ({ ...row, has_products: row.has_products })),
});
const snapOption = snapshot.options[0];
assert.equal(snapOption.calculationMetadata.leavePercent, 7);
near(snapOption.calculationMetadata.leaveAmount, 286.45);
assert.equal(snapOption.calculationMetadata.overheadPerHour, 40);
near(snapOption.calculationMetadata.overheadAmount, 691.2);
const dto = {
  ...snapOption,
  id: "o1",
  leavePercent: 7,
  leaveAmount: snapOption.calculationMetadata.leaveAmount,
  overheadPerHour: 40,
  overheadAmount: snapOption.calculationMetadata.overheadAmount,
} as unknown as OfficialBudgetOptionDto;
const detail = buildOfficialDetailOption(dto, false);
assert.ok(detail.rows.some((row) => row.key === "overhead"));
assert.ok(!detail.rows.some((row) => row.key === "extras"), "overhead is not shown as extras");
const contributions = officialContributions(dto);
near(contributions.rows.find((row) => row.key === "leave")!.amount, 286.45);
near(contributions.rows.find((row) => row.key === "bse")!.amount, 212.79);

// --- "Bajo costo": Oficina/Edificio 8 horas 5 veces por semana a $ 60.000.
const official = (visits: number, hours: number, netPrice: number): OfficialFloorOption => {
  const workload = visits * 4.32 * hours;
  return {
    hasProducts: false,
    visits,
    visitType: "week",
    hoursPerVisit: hours,
    employees: 1,
    transportationCost: visits * 4.32 * 52,
    monthlyWorkload: workload,
    netPrice,
    hourlyPrice: Math.round((netPrice / workload) * 100) / 100,
    calculatedProductsNetPrice: 0,
    extrasCost: 0,
  };
};
const office = officialCostFloor([official(5, 8, 60000)], DEFAULT_BUDGET_COST_SETTINGS);
assert.ok(office);
near(office.serviceHourly, 347.22);
assert.equal(office.belowCost, true);
// A price over the floor is not marked; with products only, their price is left out.
assert.equal(officialCostFloor([official(1, 4, 7794)], DEFAULT_BUDGET_COST_SETTINGS)?.belowCost, false);
const productsOnly = { ...official(5, 8, 66000), hasProducts: true, calculatedProductsNetPrice: 6000 };
near(officialCostFloor([productsOnly], DEFAULT_BUDGET_COST_SETTINGS)!.serviceHourly, 347.22);
assert.equal(officialCostFloor([], DEFAULT_BUDGET_COST_SETTINGS), null);
// Extras count in the floor, as in the Generador: what is left of the cost.
const withExtras = { ...official(1, 4, 7794), extrasCost: 3000 };
assert.equal(officialCostFloor([withExtras], DEFAULT_BUDGET_COST_SETTINGS)?.belowCost, true);
near(officialExtrasCost({ ...snapOption, transportationCost: snapOption.transportationCost }), 0);
const snapWithExtra = { ...snapOption, calculatedServiceCostBasis: snapOption.calculatedServiceCostBasis + 3000 };
near(officialExtrasCost(snapWithExtra), 3000);

const floors = [
  ["Oficina/Edificio 8 horas 5 veces por semana", 5, 8, 60000],
  ["Lunes a viernes 4 horas oficinas", 5, 4, 30850],
  ["Oficinas 3 veces por semana 4 horas", 3, 4, 19750],
  ["Oficinas/Edificios 5x semana 3hs", 5, 3, 25015],
  ["Oficinas 2 veces por semana 5 horas", 2, 5, 16950],
  ["Oficinas 2 veces por semana 3 horas", 2, 3, 10500],
  ["Oficinas/Edificios 3 x semana 3 horas", 3, 3, 15790],
] as const;
for (const [name, visits, hours, price] of floors) {
  const result = officialCostFloor([official(visits, hours, price)], DEFAULT_BUDGET_COST_SETTINGS)!;
  console.log(
    `${name}: $ ${result.serviceHourly.toFixed(2)}/h, piso $ ${result.floorHourly.toFixed(2)}/h${result.belowCost ? " → Bajo costo" : ""}`
  );
}

console.log(`check-budget-real-cost: ok (costo $ ${(totals.costBasisNoProducts / totals.totalHours).toFixed(2)}/h, piso $ ${floor.hourly.toFixed(2)}/h)`);
