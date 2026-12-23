import assert from "node:assert/strict";

import { z } from "zod";

import { changesLine } from "../components/agent/cards/proposal-copy";
import { applyAgentChanges } from "../lib/agent/agent-pricing";
import { describeBudgetInputs, runBudgetCalculation } from "../lib/agent/budget-calculation";
import { isSameBudgetDraft, resolveEditorValues, valuesFromInputs } from "../lib/agent/budget-draft";
import { sanitizeFormContextValues } from "../lib/agent/form-context";
import { sameServiceWarning, toMatchingBudgets } from "../lib/agent/matching-budgets";
import { searchCatalog } from "../lib/agent/product-search";
import { buildCreateBudgetProposal, buildUpdateBudgetProposal } from "../lib/agent/proposal-builders";
import { compactJsonSchema } from "../lib/agent/tool-schema-compact";
import { calculateEstimates } from "../lib/budget-calculations";
import { formatBudgetForAI } from "../lib/format-budget";
import type { ProductDto } from "../lib/products/types";
import { budgetChangesSchema } from "../schemas/agent-budget-changes";
import { defaultBudgetValues, type BudgetFormValues } from "../schemas/BudgetSchema";
import { budget, fixtureBase, noChanges, storeOption } from "./agent-proposal-fixture";

// Líneas de equipo, transporte y productos en el agente (feature 88), sin base
// ni modelo. Lo usa check:agent-pricing.
const vidriero = { role: "Vidriero", employees: 1, hours_per_visit: 2, nominal_hour: 450.5, visits: 1, visit_type: "month" as const };
const supervisora = { role: "Supervisora", employees: 1, hours_per_visit: 0.5, nominal_hour: 320, visits: null, visit_type: null };
const transport_items = [{ name: "Traslado de productos", amount: 1800 }, { name: "Viáticos", amount: 200 }];
const lavandina = { product_id: "p1", package_name: "Oficina chica", name: "Lavandina", presentation: "5 L", quantity: 2, unit_price: 154.92 };
const withLines: BudgetFormValues = {
  ...fixtureBase, team: [supervisora], transport_items, transportation_cost: 2000, product_items: [lavandina], products_price: 309.84,
};
const from = (values: BudgetFormValues) => ({ source: "budget" as const, values });
const change = (values: BudgetFormValues, changes: object) => applyAgentChanges(from(values), { ...noChanges, ...changes });

// --- A loose amount or an estimate drops the list; a list sets the amount.
const loose = change(withLines, { transportation_cost: 2500, products_price: 900 });
assert.deepEqual([loose.values.transport_items, loose.values.product_items], [null, null]);
const looseCalculation = runBudgetCalculation(loose.values);
assert.deepEqual([looseCalculation.transport, looseCalculation.products], [2500, 900]);
assert.deepEqual(loose.changedFields, ["products_price", "transportation_cost"]);
const estimated = change(withLines, { estimateTransport: true, estimateProducts: true });
assert.deepEqual([estimated.values.transport_items, estimated.values.product_items], [null, null]);
assert.equal(estimated.values.transportation_cost, calculateEstimates(withLines).transportation_cost);
assert.equal(estimated.values.products_price % 500, 0);
assert.deepEqual([change(withLines, { products_price: 0 }).values].map((v) => [v.product_items, v.products_price]), [[null, 0]]);
const listed = change(fixtureBase, { transport_items, product_items: [lavandina] });
assert.deepEqual([listed.values.transportation_cost, listed.values.products_price], [2000, 309.84]);
assert.deepEqual(listed.changedFields, ["product_items", "transport_items"]);
// Asked for both, the list wins over the estimate too.
assert.equal(change(fixtureBase, { transport_items, estimateTransport: true }).values.transportation_cost, 2000);
// A ticket price moves only its line, like "Calcular boletos": 4 h x 1 weekly visit is 4.32 trips.
const tickets = change(withLines, { ticket_price: 60 });
assert.deepEqual(tickets.values.transport_items, [...transport_items, { name: "Boletos", amount: 518.4 }]);
assert.deepEqual([tickets.values.transportation_cost, tickets.changedFields], [2518.4, ["transport_items"]]);
assert.deepEqual(change(tickets.values, { ticket_price: 50 }).values.transport_items?.at(-1), { name: "Boletos", amount: 432 });
assert.deepEqual(change(fixtureBase, { ticket_price: 60 }).values.transport_items, [{ name: "Boletos", amount: 259.2 }]);
const freshTickets = applyAgentChanges({ source: "defaults", values: defaultBudgetValues }, { ...noChanges, ticket_price: 60 });
assert.equal(freshTickets.values.transportation_cost, 259.2);
// Anything else leaves the lists alone, and the same lists are not a change.
const margin = change(withLines, { price_margin: 25 });
assert.deepEqual([margin.values.transport_items, margin.values.team, margin.changedFields], [transport_items, [supervisora], ["revenue_percent"]]);
assert.deepEqual(change(withLines, { team: [supervisora], transport_items, product_items: [lavandina] }).changedFields, []);
assert.deepEqual(change(withLines, { transport_items: [] }).values.transportation_cost, 0);
// A new budget does not estimate over the lines it was given, and counts the team.
const fresh = applyAgentChanges({ source: "defaults", values: defaultBudgetValues }, { ...noChanges, transport_items, team: [vidriero] });
assert.deepEqual([fresh.values.transportation_cost, fresh.values.transport_items], [2000, transport_items]);
assert.ok(fresh.changedFields.includes("team") && !fresh.changedFields.includes("transportation_cost"));
assert.deepEqual(runBudgetCalculation(fresh.values).teamCost.map((line) => [line.role, line.monthlyHours]), [["Equipo principal", 17.28], ["Vidriero", 2]]);

// --- visits and visit_type go together; the provider only sees plain JSON Schema.
assert.equal(change(fixtureBase, { team: [{ ...vidriero, visit_type: null }] }).keepPriceError?.code, "invalid_team_frequency");
const schema = compactJsonSchema(z.toJSONSchema(budgetChangesSchema)) as { required: string[]; properties: Record<string, { type: unknown; items: { required: string[] } }> };
(["team", "transport_items", "product_items"] as const).forEach((field) => {
  assert.ok(schema.required.includes(field), field);
  assert.deepEqual(schema.properties[field].type, ["array", "null"], field);
});
assert.equal(schema.properties.team.items.required.length, 6);
assert.doesNotMatch(JSON.stringify(schema), /"default"/);

// --- A proposal that adds a vidriero and one with transport in two lines: the
// card names only the lines that change, before and after.
const stored = { ...budget, budgetOptions: [storeOption(withLines, false), storeOption(withLines, true)] };
const update = (changes: object, target: typeof budget = stored) => {
  const built = buildUpdateBudgetProposal({ budget: target, name: null, description: null, changes: { ...noChanges, ...changes } });
  assert.ok(built.ok);
  return built;
};
const addVidriero = update({ team: [supervisora, vidriero] });
assert.deepEqual(addVidriero.payload.values.team, [supervisora, vidriero]);
const teamChange = addVidriero.summary.changes.find((item) => item.field === "team");
assert.deepEqual([teamChange?.before, teamChange?.after], ["—", "Vidriero · 1 persona · 2 h por visita · $ 450,5 la hora nominal · 1 vez al mes\n1 línea igual"]);
assert.ok((addVidriero.summary.after?.laborCost ?? 0) - (addVidriero.summary.before?.laborCost ?? 0) - 901 < 0.02);
assert.equal(changesLine({ ...addVidriero.summary, changes: [teamChange!] }), null);
const transport = update({ transport_items }, budget);
assert.deepEqual(transport.payload.values.transport_items, transport_items);
assert.equal(transport.payload.values.transportation_cost, 2000);
assert.deepEqual(
  transport.summary.changes.filter((item) => item.label === "Transporte"),
  [{ field: "transport_items", label: "Transporte", before: "$ 224,64 en un solo monto", after: "Traslado de productos · $ 1.800\nViáticos · $ 200" }]
);
const cheaper = update({ product_items: [{ ...lavandina, unit_price: 155.1 }] }).summary.changes.find((item) => item.label === "Productos");
assert.match(`${cheaper?.before} ${cheaper?.after}`, /\$ 154,92 c\/u.*\$ 155,1 c\/u/);
assert.ok(update({ products_price: 0 }).summary.warnings.includes("Se elimina la opción con productos."));
const create = buildCreateBudgetProposal({ base: from(withLines), name: "Copia", description: null, changes: { ...noChanges, team: [] } });
assert.ok(create.ok && create.summary.changes.some((item) => item.field === "team" && item.after === "sin otras líneas"));

// --- An output saved before the lines still opens; with lines, the inputs are enough.
const { team: _team, transportItems: _transport, productItems: _products, ...oldInputs } = describeBudgetInputs(fixtureBase);
void [_team, _transport, _products];
const old = valuesFromInputs(oldInputs as never, "Viejo");
assert.deepEqual([old.team, old.transport_items, old.product_items], [[], null, null]);
assert.deepEqual(runBudgetCalculation(old), runBudgetCalculation(fixtureBase));
assert.deepEqual(runBudgetCalculation(valuesFromInputs(describeBudgetInputs(withLines), "x")), runBudgetCalculation(withLines));
const { team: _t, transport_items: _i, product_items: _p, ...oldValues } = fixtureBase;
void [_t, _i, _p];
const opened = resolveEditorValues({ values: oldValues as BudgetFormValues, draft: null });
assert.deepEqual([opened.team, opened.transport_items, opened.product_items], [[], null, null]);

// --- A draft compares lines and extras by content, not as "[object Object]".
const typed = { ...withLines, team: [{ ...supervisora, nominal_hour: "320" }] } as unknown as BudgetFormValues;
assert.ok(isSameBudgetDraft(typed, withLines));
assert.ok(isSameBudgetDraft(fixtureBase, oldValues as BudgetFormValues));
assert.equal(isSameBudgetDraft({ ...withLines, team: [{ ...supervisora, nominal_hour: 330 }] }, withLines), false);
assert.equal(isSameBudgetDraft({ ...withLines, extras: [{ name: "Camión", amount: 2 }] }, { ...withLines, extras: [{ name: "Camión", amount: 1 }] }), false);
assert.equal(isSameBudgetDraft({ ...fixtureBase, transport_items: [] }, fixtureBase), false);

// --- The context shows every line, with exact amounts, from a saved budget
// (products only in their option) and from the form.
const savedOptions = [{ ...storeOption(withLines, false), product_items: null }, storeOption(withLines, true)];
[formatBudgetForAI({ name: "A", budgetOptions: savedOptions }), formatBudgetForAI({ ...withLines, name: "A" })].forEach((text) => {
  assert.match(text, /Equipo principal · 1 persona · 4 h por visita · \$ 236,81 la hora nominal · 1 vez por semana/);
  assert.match(text, /Supervisora · 1 persona · 0,5 h por visita · \$ 320 la hora nominal · igual frecuencia/);
  assert.match(text, /Transporte del mes: \$ 2\.000 en líneas\n\s+- Traslado de productos · \$ 1\.800/);
  assert.match(text, /2 × Lavandina 5 L · \$ 154,92 c\/u · paquete Oficina chica · product_id p1/);
});
assert.match(formatBudgetForAI({ ...fixtureBase, name: "A" }), /Transporte del mes: \$ 224,64 en un solo monto/);
// A half-typed line does not drop the others from the form context.
assert.deepEqual(sanitizeFormContextValues({ team: [vidriero, { ...supervisora, role: "" }], transport_items: null }), { team: [vidriero], transport_items: null });

// --- A saved budget with other team lines is not the same service.
const match = (name: string, team: unknown) => ({
  id: name, slug: name, name, updatedAt: new Date(), officialBudget: null, budgetOptions: [{ has_products: false, price: 1220, iva: 22, team }],
});
const found = [match("Con vidriero", [vidriero]), match("Solo", [])];
assert.deepEqual(toMatchingBudgets(found).rows.map((row) => [row.name, row.team.length]), [["Solo", 0], ["Con vidriero", 1]]);
assert.match(sameServiceWarning(found) ?? "", /“Solo”\./);
assert.match(sameServiceWarning(found, [vidriero]) ?? "", /“Con vidriero”\./);
assert.equal(sameServiceWarning(found, [supervisora]), null);

// --- The catalogue: words in any field, packages by name or content, a limit,
// and rows that go to product_items as they are.
const product = (index: number, name: string): ProductDto => ({
  id: `p${index}`, name, presentation: "5 L", category: "Líquidos", supplier: "Prolimpio", supplierUrl: null, netPrice: 100 + index, ivaPercent: 22, priceCheckedAt: null, isDefault: true,
});
const products = [product(0, "Lavandina"), ...Array.from({ length: 20 }, (_, index) => product(index + 1, `Jabón ${index}`))];
const catalog = { products, packages: [{ id: "k1", name: "Oficina chica", description: null, netTotal: 200, items: [{ quantity: 2, product: products[0] }] }] };
const search = searchCatalog(catalog, "LAVANDINA 5 l");
assert.deepEqual(search.rows.map((row) => row.type), ["package", "product"]);
assert.deepEqual(search.grounding.amounts, [200, 100, 100]);
assert.deepEqual(search.rows[0], { type: "package", package_id: "k1", package_name: "Oficina chica", total: 200, items: [{ product_id: "p0", name: "Lavandina", presentation: "5 L", unit_price: 100, quantity: 2 }] });
const all = searchCatalog(catalog, null);
assert.deepEqual([all.total, all.rows.length, all.truncated], [22, 16, true]);
assert.equal(searchCatalog(catalog, "cera").total, 0);
