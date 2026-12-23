import "server-only";

import { createBudget } from "@/actions/budgets/create-budget";
import { duplicateBudget } from "@/actions/budgets/duplicate-budget";
import { updateBudget } from "@/actions/budgets/update-budget";
import { publishOfficialBudget } from "@/actions/official-budgets/official-budget-actions";
import {
  getBudgetUrl,
  getOfficialBudgetUrl,
  PROPOSAL_STALE_MESSAGE,
  type ProposalResult,
  type ProposalSummary,
} from "@/lib/agent/proposals";
import { BUDGET_CHANGED_MESSAGE } from "@/lib/budget-errors";
import type { ParsedBudgetProposal } from "@/schemas/agent-proposals";

type Outcome = { ok: true; result: ProposalResult } | { ok: false; error: string };

const budgetResult = (
  budget: { id: string; slug: string; name: string },
  official: { id: string; currentVersion: number } | null = null
): ProposalResult => ({
  label: budget.name,
  url: getBudgetUrl(budget.slug),
  budgetId: budget.id,
  slug: budget.slug,
  officialBudgetId: official?.id ?? null,
  officialVersion: official?.currentVersion ?? null,
});

// Sin mensaje (o con el "error" genérico que devolvían antes las acciones de presupuestos) se usa el
// de cada tipo. El compare-and-set de updateBudget se informa como propuesta
// vieja.
const failure = (error: string | undefined, fallback: string): Outcome => ({
  ok: false,
  error: error === BUDGET_CHANGED_MESSAGE ? PROPOSAL_STALE_MESSAGE : !error || error === "error" ? fallback : error,
});

// Las cuatro escrituras son las acciones existentes, con sus propios chequeos
// de sesión y validación: la propuesta nunca escribe por su cuenta.
export const executeBudgetProposal = async (proposal: ParsedBudgetProposal, summary: ProposalSummary): Promise<Outcome> => {
  switch (proposal.kind) {
    case "CREATE_BUDGET": {
      const result = await createBudget(proposal.payload.values);
      return result.budget
        ? { ok: true, result: budgetResult(result.budget) }
        : failure(result.error, "No se pudo crear el presupuesto.");
    }
    case "UPDATE_BUDGET": {
      // expectedUpdatedAt cierra la carrera entre la re-validación y la
      // escritura: otra propuesta o un guardado a mano en el medio la frenan.
      const { budgetId, newSlug, values, baseUpdatedAt } = proposal.payload;
      const result = await updateBudget(budgetId, newSlug, values, { expectedUpdatedAt: baseUpdatedAt });
      return result.budget
        ? { ok: true, result: budgetResult(result.budget, result.budget.officialBudget) }
        : failure(result.error, "No se pudo guardar el presupuesto.");
    }
    case "DUPLICATE_BUDGET": {
      const result = await duplicateBudget(proposal.payload.budgetId);
      return result.budget
        ? { ok: true, result: budgetResult(result.budget) }
        : failure(result.error, "No se pudo duplicar el presupuesto.");
    }
    case "PUBLISH_OFFICIAL_BUDGET": {
      const { sourceBudgetId } = proposal.payload;
      const result = await publishOfficialBudget({ sourceBudgetId });
      if (!result.officialBudgetId) {
        return failure(result.error, "No se pudo publicar el presupuesto oficial.");
      }
      return {
        ok: true,
        result: {
          label: `${summary.name} (oficial)`,
          url: getOfficialBudgetUrl(result.officialBudgetId),
          budgetId: sourceBudgetId,
          slug: summary.slug,
          officialBudgetId: result.officialBudgetId,
          officialVersion: result.version ?? null,
        },
      };
    }
  }
};
