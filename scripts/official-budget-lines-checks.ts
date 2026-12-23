// Oficiales con líneas de equipo, transporte y productos (feature 84), y una
// versión publicada antes de ellas.
import assert from "node:assert/strict";

import { buildOfficialDetailOption, officialServiceFacts, officialStats } from "../components/official-budgets/official-budget-model";
import type { OfficialBudgetOptionDto } from "../components/official-budgets/types";
import { calculateCostFloor } from "../lib/budget-cost-floor";
import { calculateBudgetTotals } from "../lib/budget-calculations";
import { buildBudgetOptionRows } from "../lib/budget-option-rows";
import { officialCostFloor, officialExtrasCost, type OfficialFloorOption } from "../lib/official-budgets/cost-floor";
import { readOfficialLines } from "../lib/official-budgets/lines";
import { buildOfficialVersionData } from "../lib/official-budgets/persistence";
import { classifyOfficialBudgetSearch } from "../lib/official-budgets/search-classification";
import { createOfficialBudgetSnapshot } from "../lib/official-budgets/snapshot";
import { BudgetSchema, DEFAULT_BUDGET_COST_SETTINGS, defaultBudgetValues } from "../schemas/BudgetSchema";

const near = (actual: number, expected: number, label: string, tolerance = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected}`);

const team = [
  { role: "Vidriero", employees: 1, hours_per_visit: 2, nominal_hour: 450, visits: 1, visit_type: "month" as const },
  { role: "Supervisora", employees: 1, hours_per_visit: 0.5, nominal_hour: 320, visits: null, visit_type: null },
];
const transport_items = [{ name: "Traslado de productos", amount: 1800 }, { name: "Viáticos", amount: 200 }];
const product_items = [{ product_id: null, package_name: null, name: "Lavandina", presentation: "5 L", quantity: 2, unit_price: 150 }];
const draft = { ...defaultBudgetValues, name: "Oficina", visits: 2, hours_per_visit: 3, team, transport_items, product_items };
const totals = calculateBudgetTotals(draft);
const values = BudgetSchema.parse({ ...draft, price: totals.totalFinalWithProducts });

const snapshotOf = (options: ReturnType<typeof buildBudgetOptionRows>) =>
  createOfficialBudgetSnapshot({ name: "Oficina", description: null, updatedAt: new Date(), budgetCategory: [], budgetOptions: options });
type SnapshotOption = ReturnType<typeof snapshotOf>["options"][number];
// Lo mismo que arma official-budget-reads desde la versión guardada.
const toDto = (option: SnapshotOption, metadata: unknown = option.calculationMetadata) =>
  ({
    ...option,
    id: "o1",
    leavePercent: option.calculationMetadata.leavePercent,
    leaveAmount: option.calculationMetadata.leaveAmount,
    overheadPerHour: option.calculationMetadata.overheadPerHour,
    overheadAmount: option.calculationMetadata.overheadAmount,
    ...readOfficialLines(metadata),
  }) as unknown as OfficialBudgetOptionDto;
const toFloorOption = (option: SnapshotOption, metadata: unknown = option.calculationMetadata): OfficialFloorOption => ({
  ...option,
  extrasCost: officialExtrasCost(option),
  team: readOfficialLines(metadata).team,
});

// 1. La versión guarda las horas y los costos de todas las líneas, y las líneas.
const snapshot = snapshotOf(buildBudgetOptionRows(values));
const [withProducts, service] = snapshot.options;
near(service.monthlyWorkload, 25.92 + 2 + 4.32, "horas del oficial");
near(service.hourlyPrice, totals.hourlyPriceNoTaxService, "precio hora");
near(service.calculatedLaborCost, totals.laborCost, "mano de obra");
assert.equal(service.transportationCost, 2000);
assert.equal(withProducts.productsCost, 300);
assert.equal(service.calculationMetadata.monthlyWorkloadFormula, "visits * hoursPerVisit * employees * 4.32 + team lines");
const stored = buildOfficialVersionData(snapshot, 1, "actor-1").options!.create as { calculationMetadata: unknown }[];
const reread = readOfficialLines(JSON.parse(JSON.stringify(stored[0].calculationMetadata)));
assert.deepEqual(reread, { team, transportItems: transport_items, productItems: product_items });
near(officialExtrasCost(service), 0, "sin extras");

// 2. El detalle las muestra.
const dto = toDto(service);
assert.equal(officialStats(dto).people, 3);
const facts = officialServiceFacts(dto, toDto(withProducts));
const factsText = facts.map((fact) => `${fact.label}: ${fact.value}`).join("\n");
assert.match(factsText, /Vidriero · 1 persona · 2 hs · \$ 450 la hora · 1 vez al mes/);
assert.match(factsText, /Supervisora/);
assert.match(factsText, /Transporte: \$ 2\.000 por mes · Traslado de productos \$ 1\.800, Viáticos \$ 200/);
assert.match(factsText, /Productos: 2 × Lavandina 5 L \$ 300/);
const rows = buildOfficialDetailOption(dto, false).rows;
assert.deepEqual(rows.filter((row) => row.hint === "transporte").map((row) => row.label), ["Traslado de productos", "Viáticos"]);
assert.ok(!rows.some((row) => row.key === "extras" || row.key === "rounding"));

// 3. El piso de costo es el del generador, con todo el equipo.
const floor = officialCostFloor([toFloorOption(service)], DEFAULT_BUDGET_COST_SETTINGS)!;
near(floor.floorHourly, calculateCostFloor(values, DEFAULT_BUDGET_COST_SETTINGS).hourly, "piso con equipo");

// 4. Una versión de antes no trae líneas en la metadata: se lee como siempre.
const [oldOption] = snapshotOf(buildBudgetOptionRows(BudgetSchema.parse({ ...defaultBudgetValues, name: "Vieja", products_price: 0 }))).options;
const oldMetadata: Record<string, unknown> = { ...oldOption.calculationMetadata };
["team", "transportItems", "productItems"].forEach((key) => delete oldMetadata[key]);
assert.deepEqual(readOfficialLines(oldMetadata), { team: [], transportItems: null, productItems: null });
assert.deepEqual(readOfficialLines(null), readOfficialLines(oldMetadata));
const oldDto = toDto(oldOption, oldMetadata);
assert.equal(officialStats(oldDto).people, 1);
assert.equal(oldOption.monthlyWorkload, 17.28);
assert.equal(oldOption.calculationMetadata.monthlyWorkloadFormula, "visits * hoursPerVisit * employees * 4.32");
assert.deepEqual(
  officialServiceFacts(oldDto, null).map((fact) => fact.label),
  ["Frecuencia", "Horas por visita", "Empleados", "Hora nominal", "Transporte", "Extras", "Ganancia"]
);
assert.ok(buildOfficialDetailOption(oldDto, false).rows.some((row) => row.key === "transport" && row.value === "$ 225"));
const withoutTeam = { ...toFloorOption(oldOption, oldMetadata), team: undefined };
assert.deepEqual(
  officialCostFloor([withoutTeam], DEFAULT_BUDGET_COST_SETTINGS),
  officialCostFloor([toFloorOption(oldOption, oldMetadata)], DEFAULT_BUDGET_COST_SETTINGS)
);

// 5. Un oficial con otras líneas de equipo no es el precio exacto de "1 persona".
const criteria = { service: "oficina", frequency: "week" as const, visits: 2, hoursPerVisit: 3, employees: 1, hasProducts: null };
const candidate = { officialBudgetId: "a", serviceName: "Oficina", serviceCategories: [], visitType: "week" as const, visits: 2, hoursPerVisit: 3, employees: 1, hasProducts: false };
assert.equal(classifyOfficialBudgetSearch(criteria, [candidate]).status, "exact");
assert.equal(classifyOfficialBudgetSearch(criteria, [{ ...candidate, hasExtraTeam: true }]).status, "partial");
