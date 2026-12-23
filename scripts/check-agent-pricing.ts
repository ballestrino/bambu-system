import assert from "node:assert/strict";

import "./agent-budget-lines-checks";
import "./agent-matching-checks";
import "./agent-price-format-checks";
import "./agent-pricing-source-checks";
import { applyAgentChanges, applyNicePrice, describeRounding } from "../lib/agent/agent-pricing";
import {
  applyBudgetChanges,
  budgetOptionToFormValues,
  getCalculationAmounts,
  runBudgetCalculation,
} from "../lib/agent/budget-calculation";
import { BUSINESS_PROFILE, formatBusinessProfile } from "../lib/agent/business-profile";
import { addGroundedAmounts, createGrounding, validateEmailDraft } from "../lib/agent/grounding";
import { roundProductsPrice, roundUpToPriceStep } from "../lib/agent/price-rounding";
import { buildCreateBudgetProposal, buildUpdateBudgetProposal } from "../lib/agent/proposal-builders";
import { AGENT_SKILLS, resolveSkillToolNames } from "../lib/agent/skills";
import { buildAgentInstructions, NEW_BUDGET_RULE } from "../lib/agent/system-prompt";
import { calculateEstimates } from "../lib/budget-calculations";
import { findMatchingBudgetsInputSchema } from "../schemas/agent-tools";
import { defaultBudgetValues } from "../schemas/BudgetSchema";
import { budget, fixtureBase, noChanges } from "./agent-proposal-fixture";

// Reglas de precio del agente, sin base ni modelo.

// --- The monthly price goes up to the next $ 100 (never down, never on
// float noise); products go to the nearest $ 500, never below $ 500.
assert.deepEqual([BUSINESS_PROFILE.priceStep, BUSINESS_PROFILE.productsStep], [100, 500]);
assert.deepEqual(
  [23456.12, 23400.01, 23400, 23400.004, 99.99, 0].map(roundUpToPriceStep),
  [23500, 23500, 23400, 23400, 100, 0]
);
assert.deepEqual(
  [1512, 1749.99, 1750, 1800, 756, 300, 1, 0].map(roundProductsPrice),
  [1500, 1500, 2000, 2000, 1000, 500, 500, 0]
);
assert.match(formatBusinessProfile(), /múltiplo de \$ 500 más cercano \(mínimo \$ 500\)/);
assert.match(formatBusinessProfile(), /sube al próximo múltiplo de \$ 100 \(menos de \$ 100 más\)/);

// --- A new budget estimates transport and products for its own hours
// (products in multiples of $ 500) and rounds the price without IVA up.
const defaults = { source: "defaults" as const, values: defaultBudgetValues };
const office = { ...noChanges, visits: 2, visit_type: "week" as const, hours_per_visit: 4 };
const fresh = applyAgentChanges(defaults, office);
const estimates = calculateEstimates({ ...defaultBudgetValues, visits: 2 });
assert.equal(fresh.values.transportation_cost, estimates.transportation_cost);
assert.equal(fresh.values.products_price, roundProductsPrice(estimates.products_price));
assert.deepEqual([...fresh.changedFields].sort(), ["products_price", "transportation_cost", "visits"]);
const raw = applyBudgetChanges(defaultBudgetValues, { ...office, estimateTransport: true, estimateProducts: true });
const freshCalc = runBudgetCalculation(fresh.values);
assert.ok(fresh.rounding, "a new budget rounds its price");
assert.equal(fresh.rounding.from, runBudgetCalculation(raw.values).withoutProducts.net);
assert.equal(fresh.rounding.to, freshCalc.withoutProducts.net);
assert.equal(freshCalc.withoutProducts.net % 100, 0);
assert.ok(fresh.rounding.to > fresh.rounding.from && fresh.rounding.to - fresh.rounding.from < 100);
assert.equal(fresh.rounding.revenuePercentFrom, defaultBudgetValues.revenue_percent);
assert.equal(fresh.rounding.revenuePercentTo, fresh.values.revenue_percent);
assert.ok(fresh.values.revenue_percent > defaultBudgetValues.revenue_percent);
// Service in hundreds plus products in multiples of $ 500 (no products margin
// by default) plus their IRAE: the products net is their cost / 0.97.
assert.ok(freshCalc.withProducts);
const productsNet = fresh.values.products_price / (1 - Number(fresh.values.irae_percent) / 100);
assert.equal(fresh.values.products_price % 500, 0);
assert.ok(Math.abs(freshCalc.withProducts.net - freshCalc.withoutProducts.net - productsNet) < 0.01);
// The hourly price is a reference in whole pesos; the form price follows the new margin.
assert.ok(Number.isInteger(freshCalc.withoutProducts.hourlyNet) && Number.isInteger(freshCalc.withProducts.hourlyNet));
assert.equal(fresh.values.price, freshCalc.withProducts.final);
// Already a multiple of $ 100: nothing moves.
assert.deepEqual(applyNicePrice(fresh.values), { values: fresh.values, rounding: null });
// Without hours there is no margin to solve: the price stays.
assert.equal(applyNicePrice({ ...defaultBudgetValues, visits: 0 }).rounding, null);
// Above about $ 1.000.000 of monthly cost the 6-decimal margin can miss the
// hundred: then the price is not touched, never rounded to something else.
// (Sin BSE ni IRAE: el caso depende de este costo exacto.)
const huge = applyBudgetChanges({ ...defaultBudgetValues, bse_contribution: null, irae_percent: null }, {
  visits: 12, visit_type: "days", hours_per_visit: 7.25, employees: 41, estimateTransport: true, estimateProducts: true,
}).values;
assert.ok(runBudgetCalculation(huge).serviceCost > 1_000_000);
assert.deepEqual(applyNicePrice(huge), { values: huge, rounding: null });

// --- Amounts the user gives are kept; so is asking not to estimate.
const given = applyAgentChanges(defaults, { ...office, products_price: 1800, transportation_cost: 300 });
assert.deepEqual([given.values.products_price, given.values.transportation_cost], [1800, 300]);
assert.equal(applyAgentChanges(defaults, { ...office, estimateProducts: false }).values.products_price, defaultBudgetValues.products_price);
assert.equal(applyAgentChanges(defaults, { ...office, products_price: 0 }).values.products_price, 0);

// --- A margin the user asks for is kept, unless roundPrice is true; roundPrice
// false keeps the exact price.
const margin = applyAgentChanges(defaults, { ...office, revenue_percent: 40 });
assert.deepEqual([margin.rounding, margin.values.revenue_percent], [null, 40]);
const forced = applyAgentChanges(defaults, { ...office, revenue_percent: 40, roundPrice: true });
assert.ok(forced.rounding && forced.rounding.revenuePercentFrom === 40);
assert.equal(runBudgetCalculation(forced.values).withoutProducts.net % 100, 0);
assert.equal(applyAgentChanges(defaults, { ...office, roundPrice: false }).rounding, null);
// roundPrice is not a form field.
assert.ok(!("roundPrice" in applyBudgetChanges(defaultBudgetValues, { roundPrice: true }).values));

// --- A saved budget or the open form: opening it rounds nothing, an IVA
// change does not move the price without IVA, a real change rounds.
const saved = { source: "budget" as const, values: fixtureBase };
assert.equal(runBudgetCalculation(fixtureBase).withoutProducts.net % 100 === 0, false, "the fixture price is not round");
assert.equal(applyAgentChanges(saved, noChanges).rounding, null);
assert.equal(applyAgentChanges(saved, { ...noChanges, iva: 10 }).rounding, null);
assert.equal(applyAgentChanges({ source: "form", values: fixtureBase }, noChanges).rounding, null);
const moreHours = applyAgentChanges(saved, { ...noChanges, hours_per_visit: 5 });
assert.ok(moreHours.rounding);
assert.deepEqual(moreHours.changedFields, ["hours_per_visit"]);
// A saved budget is not new: its transport and products are not re-estimated.
assert.equal(moreHours.values.products_price, fixtureBase.products_price);
// Products do not move the service price without IVA: changing them alone
// rounds nothing.
[{ products_price: 0 }, { products_revenue_percent: 15 }, { products_price: 1000 }].forEach((change) => {
  const products = applyAgentChanges(saved, { ...noChanges, ...change });
  assert.deepEqual([products.rounding, products.values.revenue_percent], [null, fixtureBase.revenue_percent], JSON.stringify(change));
});

// --- Proposals apply the same rules as calculateBudget. The rounding is not a
// card warning (feature 64): it is the known rule and nothing is lost.
const create = buildCreateBudgetProposal({ base: defaults, name: "Oficina Sur", description: null, changes: office });
assert.ok(create.ok);
assert.deepEqual(create.summary.after, freshCalc);
assert.deepEqual(create.summary.warnings, []);
assert.match(describeRounding(fresh.rounding) ?? "", /^El precio sin IVA sube de .+ a .+ \(próximo múltiplo de \$ 100\): el margen sobre precio pasa de 30,1 % a .+ y el recargo sobre costo pasa de 45 % a /);
const update = buildUpdateBudgetProposal({ budget, name: null, description: null, changes: { ...noChanges, hours_per_visit: 5 } });
assert.ok(update.ok);
const expected = applyAgentChanges({ source: "budget", values: budgetOptionToFormValues(budget) }, { ...noChanges, hours_per_visit: 5 });
assert.deepEqual(runBudgetCalculation(update.payload.values), runBudgetCalculation(expected.values));
assert.deepEqual(update.summary.changes.map((change) => change.field), ["hours_per_visit", "revenue_percent"]);
assert.ok(expected.rounding && !update.summary.warnings.includes(describeRounding(expected.rounding) ?? ""));
// What the agent budget editor saves is kept as typed: no estimates, no rounding.
const typed = { ...fixtureBase, name: "Editado", products_price: 1234 };
const edited = buildCreateBudgetProposal({ base: { source: "edited", values: typed }, name: "Editado", description: null, changes: {} });
assert.ok(edited.ok);
assert.deepEqual([edited.payload.values.products_price, edited.payload.values.revenue_percent], [1234, typed.revenue_percent]);
assert.deepEqual([edited.summary.changes, edited.summary.warnings], [[], []]);
// Also with a contribution switched on at 0 %: it stays at 0 and nothing rounds.
const zeroed = { ...typed, incidence_enabled: true, incidence_contribution: 0 };
const editedZero = buildCreateBudgetProposal({ base: { source: "edited", values: zeroed }, name: "Editado", description: null, changes: {} });
assert.ok(editedZero.ok);
assert.deepEqual(
  [editedZero.payload.values.incidence_contribution, editedZero.payload.values.revenue_percent, editedZero.summary.warnings],
  [0, typed.revenue_percent, []]
);
assert.deepEqual(editedZero.summary.after, runBudgetCalculation(zeroed));
assert.equal(describeRounding(null), null);

// --- The unrounded price cannot be quoted to a client; the rounded one can.
const grounding = createGrounding();
addGroundedAmounts(grounding, getCalculationAmounts(freshCalc));
const money = new Intl.NumberFormat("es-UY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const quote = (amount: number) => `El servicio sale $ ${money.format(amount)} + IVA por mes.`;
assert.equal(validateEmailDraft(quote(fresh.rounding.from), grounding).ok, false);
assert.equal(validateEmailDraft(quote(fresh.rounding.to), grounding).ok, true);
assert.equal(validateEmailDraft(quote(freshCalc.withoutProducts.hourlyNet), grounding).ok, true);

// --- Same service as searchOfficialBudgets: every field is required, the
// service ones are not nullable.
const service = { frequency: "week", visits: 2, hoursPerVisit: 4, employees: null, hasProducts: null };
assert.ok(findMatchingBudgetsInputSchema.safeParse(service).success);
assert.equal(findMatchingBudgetsInputSchema.safeParse({ ...service, visits: null }).success, false);
assert.equal(findMatchingBudgetsInputSchema.safeParse({ frequency: "week", visits: 2, hoursPerVisit: 4 }).success, false);

// --- The prompt: the new-budget steps go with the skills that calculate;
// Emails can look for an equal one and propose saving what it calculated.
const prompt = (skill: keyof typeof AGENT_SKILLS) =>
  buildAgentInstructions({ today: "hoy", actorName: null, skill: AGENT_SKILLS[skill], memoryBlock: null });
(["general", "presupuestos", "emails"] as const).forEach((skill) => assert.ok(prompt(skill).includes(NEW_BUDGET_RULE), skill));
assert.ok(!prompt("consejos").includes(NEW_BUDGET_RULE));
assert.match(NEW_BUDGET_RULE, /searchOfficialBudgets \(un precio oficial vigente gana\) y findMatchingBudgets/);
assert.match(prompt("general"), /o cuando respondés un pedido de presupuesto con uno que tuviste que calcular/);
(["findMatchingBudgets", "proposeCreateBudget", "calculateBudget", "draftEmail"] as const)
  .forEach((name) => assert.ok(resolveSkillToolNames(AGENT_SKILLS.emails).includes(name), name));
assert.ok(resolveSkillToolNames(AGENT_SKILLS.presupuestos).includes("findMatchingBudgets"));
assert.match(AGENT_SKILLS.emails.instructions, /proponé guardarlo con proposeCreateBudget/);
assert.match(AGENT_SKILLS.presupuestos.instructions, /roundPrice true/);

console.log("Agent pricing checks passed");
