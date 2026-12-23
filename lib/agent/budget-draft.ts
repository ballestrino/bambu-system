import type { describeBudgetInputs } from "@/lib/agent/budget-calculation";
import type { AgentProposalStatus } from "@/lib/agent/proposals";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { defaultBudgetValues, type BudgetFormValues } from "@/schemas/BudgetSchema";
import { readMarginMode } from "@/lib/budget-margin";

// Presupuestos que armó el agente y que se pueden editar y guardar desde el
// chat: los cálculos y las propuestas de crear. Puro: lo usan la acción de
// guardar, las tarjetas y check:agent-budget-editor.
export const SAVABLE_BUDGET_TOOLS = ["calculateBudget", "solveForTargetPrice", "proposeCreateBudget"] as const;

export type SavableBudgetTool = (typeof SAVABLE_BUDGET_TOOLS)[number];

const SAVABLE_PART_TYPES = new Set<string>(SAVABLE_BUDGET_TOOLS.map((name) => `tool-${name}`));

export const isSavableBudgetPartType = (type: string) => SAVABLE_PART_TYPES.has(type);

// Una propuesta que todavía no se ejecutó se puede revisar con valores nuevos
// (una rechazada o vencida vuelve a pendiente al guardarla). Guardada o
// guardándose, el presupuesto queda de solo lectura.
export const REVISABLE_PROPOSAL_STATUSES = ["PENDING", "REJECTED", "EXPIRED", "FAILED"] as const;

export const isBudgetLocked = (status: AgentProposalStatus | null | undefined) =>
  status === "CONFIRMED" || status === "EXECUTING";

// Lo que muestra el editor al abrir: guardado o guardándose, los valores de la
// propuesta (un borrador no es lo que se guardó); si no, el borrador o los de
// la tarjeta.
export const resolveEditorValues = (input: {
  values: BudgetFormValues;
  draft: BudgetFormValues | null;
  proposal?: { status: AgentProposalStatus; values: BudgetFormValues | null } | null;
}) =>
  isBudgetLocked(input.proposal?.status) && input.proposal?.values
    ? input.proposal.values
    : (input.draft ?? input.values);

// Los inputs dan texto ("4" es 4) y el orden de las categorías no importa.
const comparable = (value: unknown) => {
  if (Array.isArray(value)) return [...value].sort().join("\n");
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  return value ?? "";
};

// Un borrador que volvió a los valores de la tarjeta ya no es un borrador. El
// precio no cuenta: el formulario lo recalcula un render después.
export const isSameBudgetDraft = (values: BudgetFormValues, base: BudgetFormValues) => {
  const keys = new Set([...Object.keys(values), ...Object.keys(base)] as (keyof BudgetFormValues)[]);
  return [...keys].every((key) => key === "price" || comparable(values[key]) === comparable(base[key]));
};

type BudgetInputs = ReturnType<typeof describeBudgetInputs>;

const contribution = (percent: number, fallback: number) => ({
  enabled: percent > 0,
  percent: percent > 0 ? percent : fallback,
});

// Las salidas guardadas antes del editor de presupuestos no traen values: se arman con
// los insumos, que alcanzan para el cálculo (nominal_salary y products_iva no
// entran en él). Un aporte en 0 es un aporte deshabilitado. El precio sale
// del cálculo, como en el formulario: si no, abrirlo contaría como un cambio.
export const valuesFromInputs = (inputs: BudgetInputs, name: string): BudgetFormValues => {
  const incidence = contribution(inputs.contributions.incidence, defaultBudgetValues.incidence_contribution);
  const company = contribution(inputs.contributions.company, defaultBudgetValues.company_contribution);
  const personal = contribution(inputs.contributions.personal, defaultBudgetValues.personal_contribution);
  const values: BudgetFormValues = {
    ...defaultBudgetValues,
    name,
    visits: inputs.visits,
    visit_type: inputs.visitType,
    hours_per_visit: inputs.hoursPerVisit,
    employees: inputs.employees,
    nominal_hour: inputs.nominalHour,
    revenue_percent: inputs.revenuePercent,
    // Una salida de antes de la feature 82 se calculó por recargo sobre costo.
    margin_mode: readMarginMode(inputs.marginMode),
    products_price: inputs.productsPrice,
    products_revenue_percent: inputs.productsRevenuePercent,
    transportation_cost: inputs.transportationCost,
    // Las salidas viejas no traen extras.
    extras: inputs.extras ?? [],
    // Ni BSE: se calcularon sin él.
    bse_contribution: inputs.bsePercent ?? null,
    // Ni IRAE.
    irae_percent: inputs.iraePercent ?? null,
    // Ni licencia ni gastos generales: una salida de antes no los trae.
    leave_contribution: inputs.leavePercent ?? null,
    overhead_per_hour: inputs.overheadPerHour ?? null,
    iva: inputs.ivaPercent,
    incidence_enabled: incidence.enabled,
    incidence_contribution: incidence.percent,
    company_enabled: company.enabled,
    company_contribution: company.percent,
    personal_enabled: personal.enabled,
    personal_contribution: personal.percent,
    categoryIds: [],
  };
  return { ...values, price: Number(calculateBudgetTotals(values).totalFinalWithProducts.toFixed(2)) };
};
