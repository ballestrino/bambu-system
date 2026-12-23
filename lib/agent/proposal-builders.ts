import { applyAgentChanges } from "@/lib/agent/agent-pricing";
import {
  budgetOptionToFormValues,
  describeBudgetInputs,
  runBudgetCalculation,
} from "@/lib/agent/budget-calculation";
import {
  describeChanges,
  getStoredPrices,
  hasPriceDrift,
  officialVersionWarning,
  onlyText,
  productsWarning,
  recreatedOptionsWarning,
  type ProposalBudget,
} from "@/lib/agent/proposal-summary";
import { getBudgetUrl, type AgentProposalKind, type ProposalSummary } from "@/lib/agent/proposals";
import { slugifyBudgetName } from "@/lib/budget-slug";
import { proposalBudgetValuesSchema, type ProposalPayloads } from "@/schemas/agent-proposals";
import type { AgentBudgetChanges } from "@/schemas/agent-tools";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";
import type { MarginThresholds } from "@/lib/budget-margin-level";

// Arma las propuestas que guardan valores nuevos (crear y guardar cambios): el
// payload que se ejecuta al confirmar y el resumen de la tarjeta, del que salen
// los importes citables. Duplicar y publicar están en stored-budget-proposals.ts.
// Puro: check:agent-proposals lo prueba sin base ni modelo.
export type { ProposalBudget };

export type BuiltProposal<K extends AgentProposalKind = AgentProposalKind> =
  | { ok: true; kind: K; payload: ProposalPayloads[K]; summary: ProposalSummary }
  | { ok: false; code: string; message: string };

export const refuse = (code: string, message: string) => ({ ok: false as const, code, message });

const refuseInvalid = (issues: { path: PropertyKey[]; message: string }[]) =>
  refuse(
    "invalid_values",
    `Los valores no son válidos: ${issues.map((issue) => `${issue.path.map(String).join(".")} (${issue.message})`).join(", ")}.`
  );

const INVALID_NAME = "Ese nombre no sirve para la dirección del presupuesto: usá letras o números.";

const withText = (values: BudgetFormValues, name: string, description: string | null) => ({
  ...values,
  name,
  description: description ?? values.description,
});

// "edited" son los valores del editor de la 43, guardados tal cual: sin
// cambios que describir ni reglas de precio. Crear no lleva avisos (64): que
// la base no cambia y el redondeo a $ 100 ya se saben, y nada se pierde.
type CreateBaseSource = "form" | "context" | "budget" | "defaults" | "edited";

export const buildCreateBudgetProposal = (input: {
  base: { source: CreateBaseSource; values: BudgetFormValues };
  name: string | null;
  description: string | null;
  changes: AgentBudgetChanges;
  // Cortes del aviso de margen bajo; sin ellos, los de siempre.
  thresholds?: MarginThresholds;
}): BuiltProposal<"CREATE_BUDGET"> => {
  const { base } = input;
  const name = (input.name ?? (base.source === "form" ? base.values.name : "")).trim();
  if (!name) return refuse("missing_name", "Falta el nombre del presupuesto nuevo: preguntáselo al usuario.");
  const slug = slugifyBudgetName(name);
  if (!slug) return refuse("invalid_name", INVALID_NAME);

  const { values, keepPriceError } = applyAgentChanges(base, input.changes);
  if (keepPriceError) return refuse(keepPriceError.code, keepPriceError.message);
  const parsed = proposalBudgetValuesSchema.safeParse(withText(values, name, input.description));
  if (!parsed.success) return refuseInvalid(parsed.error.issues);
  const after = runBudgetCalculation(parsed.data, input.thresholds);
  const fromScratch = base.source === "defaults" || base.source === "edited";
  return {
    ok: true,
    kind: "CREATE_BUDGET",
    payload: { values: parsed.data },
    summary: {
      title: `Crear “${name}”`,
      name,
      slug,
      changes: fromScratch ? [] : describeChanges(base.values, parsed.data),
      inputs: describeBudgetInputs(parsed.data),
      before: null,
      after,
      stored: [],
      warnings: [],
    },
  };
};

// El slug solo cambia si cambia el nombre. Sin cambios reales no hay propuesta.
export const buildUpdateBudgetProposal = (input: {
  budget: ProposalBudget;
  name: string | null;
  description: string | null;
  changes: AgentBudgetChanges;
  thresholds?: MarginThresholds;
}): BuiltProposal<"UPDATE_BUDGET"> => {
  const { budget } = input;
  const existing = budgetOptionToFormValues(budget);
  const name = input.name?.trim() || budget.name;
  const { values, keepPriceError } = applyAgentChanges({ source: "budget", values: existing }, input.changes);
  if (keepPriceError) return refuse(keepPriceError.code, keepPriceError.message);
  const parsed = proposalBudgetValuesSchema.safeParse(withText(values, name, input.description));
  if (!parsed.success) return refuseInvalid(parsed.error.issues);
  const changes = describeChanges(existing, parsed.data);
  if (!changes.length) return refuse("no_changes", "No hay nada para guardar: el presupuesto ya tiene esos valores.");
  const newSlug = name === budget.name ? budget.slug : slugifyBudgetName(name);
  if (!newSlug) return refuse("invalid_name", INVALID_NAME);

  const before = runBudgetCalculation(existing, input.thresholds);
  const after = runBudgetCalculation(parsed.data, input.thresholds);
  const drift = hasPriceDrift(budget, before)
    ? "Los precios guardados no salen del cálculo actual: al guardar quedan los del cálculo, además del cambio pedido."
    : null;
  return {
    ok: true,
    kind: "UPDATE_BUDGET",
    payload: {
      budgetId: budget.id,
      newSlug,
      values: parsed.data,
      baseUpdatedAt: budget.updatedAt.toISOString(),
      officialBudgetId: budget.officialBudget?.id ?? null,
    },
    summary: {
      title: `Guardar cambios en “${budget.name}”`,
      name,
      slug: newSlug,
      changes,
      inputs: describeBudgetInputs(parsed.data),
      before,
      after,
      stored: getStoredPrices(budget),
      warnings: onlyText([
        recreatedOptionsWarning(budget),
        officialVersionWarning(budget),
        newSlug === budget.slug ? null : `Cambia la dirección del presupuesto a ${getBudgetUrl(newSlug)}.`,
        productsWarning(existing, parsed.data),
        drift,
      ]),
    },
  };
};
