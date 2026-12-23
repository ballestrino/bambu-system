// Presupuestos por líneas (83, 84 y 86): equipo con roles y tarifas, transporte
// y productos. Un presupuesto sin líneas calcula lo mismo que antes.
import assert from "node:assert/strict";

import "./budget-transport-checks";
import { budgetOptionToFormValues } from "../lib/agent/budget-form-values";
import { calculateBudgetTotals, calculateEstimates } from "../lib/budget-calculations";
import { calculateCostFloor } from "../lib/budget-cost-floor";
import { productsCostOf, readProductItems, readTransportItems, transportCostOf } from "../lib/budget-lines";
import { buildBudgetOptionRows } from "../lib/budget-option-rows";
import { nominalFromTakeHome, takeHomeFromNominal } from "../lib/nominal-rate";
import { listTeamLines, readBudgetTeam, teamMonthlyHours, teamPeople } from "../lib/budget-team";
import { BudgetSchema, DEFAULT_BUDGET_COST_SETTINGS, defaultBudgetValues, type BudgetFormValues } from "../schemas/BudgetSchema";

const near = (actual: number, expected: number, label: string, tolerance = 0.005) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected}`);

const base: BudgetFormValues = {
  ...defaultBudgetValues,
  name: "Oficina",
  visits: 2,
  hours_per_visit: 3,
  nominal_hour: 240,
  transportation_cost: 500,
  products_price: 1000,
};

// 1. Sin líneas: la fórmula de siempre, con aportes personales prendidos y apagados.
[true, false].forEach((personal_enabled) => {
  const totals = calculateBudgetTotals({ ...base, personal_enabled });
  const hours = 2 * 4.32 * 3 * 1;
  const rate = personal_enabled ? 240 : 240 * (1 - 0.181);
  assert.equal(totals.totalHours, hours);
  assert.equal(totals.laborCost, hours * rate);
  assert.equal(totals.bseVal, hours * 240 * (Number(base.bse_contribution) / 100));
  assert.equal(totals.transport, 500);
  assert.equal(totals.products, 1000);
});

// La hora nominal desde lo que se cobra en mano, con los aportes de siempre y con otros.
assert.equal(nominalFromTakeHome(180), 219.78);
assert.equal(nominalFromTakeHome(180, 21.1), 228.14);
assert.equal(takeHomeFromNominal(228.14, 21.1), 180);
assert.equal(nominalFromTakeHome(180, 0), 180);
[nominalFromTakeHome(NaN), nominalFromTakeHome(0), nominalFromTakeHome(180, 100), nominalFromTakeHome(180, NaN), takeHomeFromNominal(0)]
  .forEach((value) => assert.equal(value, null));

// 2. Equipo: vidriero 1 vez al mes 2 hs a $ 450 y supervisora con la frecuencia del servicio.
const team = [
  { role: "Vidriero", employees: 1, hours_per_visit: 2, nominal_hour: 450, visits: 1, visit_type: "month" as const },
  { role: "Supervisora", employees: 1, hours_per_visit: 0.5, nominal_hour: 320, visits: null, visit_type: null },
];
const withTeam = calculateBudgetTotals({ ...base, team });
near(withTeam.totalHours, 25.92 + 2 + 4.32, "horas del equipo");
near(withTeam.laborCost, 25.92 * 240 + 2 * 450 + 4.32 * 320, "mano de obra del equipo");
near(withTeam.bseVal, withTeam.laborCost * 0.052, "BSE del equipo");
near(withTeam.overheadCost, withTeam.totalHours * 40, "gastos generales");
assert.equal(teamPeople({ ...base, team }), 3);
near(teamMonthlyHours({ ...base, team }), withTeam.totalHours, "horas");
near(calculateEstimates({ ...base, team }).transportation_cost, (8.64 + 1 + 8.64) * 52, "boletos del equipo");
assert.deepEqual(listTeamLines({ ...base, team }).map((line) => line.hasOwnFrequency), [false, true, false]);
// Una línea a medio escribir suma sus horas; el JSON roto se ignora al leer.
near(teamMonthlyHours({ ...base, team: [{ role: "", hours_per_visit: 1 }] }), 25.92 + 8.64, "línea sin rol");
assert.deepEqual(readBudgetTeam([null, 3, { role: "X" }, team[0]]), [team[0]]);
assert.equal(BudgetSchema.safeParse({ ...base, team: [{ ...team[0], visit_type: null }] }).success, false);

// 3. Transporte y productos: con lista vale la suma, [] es $ 0 y null el número suelto.
const transport_items = [{ name: "Traslado de productos", amount: 1800 }, { name: "Viáticos", amount: 200 }];
const product_items = [
  { product_id: null, package_name: "Oficina chica", name: "Lavandina", presentation: "5 L", quantity: 2, unit_price: 154.92 },
  { product_id: null, package_name: null, name: "Guantes", presentation: null, quantity: 0.5, unit_price: 140.98 },
];
assert.equal(transportCostOf({ transport_items, transportation_cost: 9 }), 2000);
assert.equal(transportCostOf({ transport_items: [], transportation_cost: 9 }), 0);
assert.equal(transportCostOf({ transport_items: null, transportation_cost: 9 }), 9);
near(productsCostOf({ product_items }), 380.33, "productos");
assert.equal(readTransportItems(null), null);
assert.deepEqual(readProductItems([{ name: "" }, product_items[0]]), [product_items[0]]);

// 4. Guardar y volver a abrir no mueve el precio ni pierde líneas.
const draft = { ...base, team, transport_items, product_items };
const values = BudgetSchema.parse({ ...draft, price: Number(calculateBudgetTotals(draft).totalFinalWithProducts.toFixed(2)) });
const [withProducts, service] = buildBudgetOptionRows(values);
assert.equal(withProducts.transportation_cost, 2000);
near(withProducts.products_price, 380.33, "productos guardados");
assert.equal(service.products_price, 0);
assert.ok(!("product_items" in service));
const reopened = budgetOptionToFormValues({ name: "Oficina", description: null, budgetOptions: [withProducts, service] });
assert.deepEqual([reopened.team, reopened.transport_items, reopened.product_items], [team, transport_items, product_items]);
near(calculateBudgetTotals(reopened).totalFinalWithProducts, values.price, "precio reabierto");
const serviceOnly = budgetOptionToFormValues({ name: "", description: null, budgetOptions: [service] });
near(calculateBudgetTotals(serviceOnly).totalFinalWithProducts, service.price, "servicio solo");
// Sin líneas no se guarda ninguna lista.
assert.equal(buildBudgetOptionRows(base)[0].transport_items, undefined);
assert.equal(budgetOptionToFormValues({ name: "", description: null, budgetOptions: [{ ...buildBudgetOptionRows(base)[0], transport_items: null }] }).transport_items, null);

// 5. El piso de costo cuenta a todo el equipo y no baja la hora de un rol más caro.
const floor = calculateCostFloor(draft, DEFAULT_BUDGET_COST_SETTINGS);
near(floor.totalHours, withTeam.totalHours, "horas del piso");
const cheap = calculateCostFloor({ ...draft, team: [{ ...team[0], nominal_hour: 100 }, team[1]] }, DEFAULT_BUDGET_COST_SETTINGS);
assert.ok(floor.service > cheap.service && cheap.service > calculateCostFloor(base, DEFAULT_BUDGET_COST_SETTINGS).service);

console.log("budget lines checks passed");
