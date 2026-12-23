"use server";

import { getAgentBudgetState } from "@/data/agent/budgets";
import { executeBudgetProposal } from "@/lib/agent/budget-proposal-execute";
import { executeCatalogProposal } from "@/lib/agent/catalog-proposal-execute";
import { auditProposal, markProposalExpired } from "@/lib/agent/proposal-store";
import {
  checkProposalPreconditions,
  describeConfirmOutcome,
  getProposalBudgetId,
  proposalSelect,
  serializeProposal,
  type AgentProposalKind,
  type ProposalResult,
  type ProposalSummary,
} from "@/lib/agent/proposals";
import { executeTeamProposal } from "@/lib/agent/team-proposal-execute";
import { executeVisitProposal } from "@/lib/agent/visit-proposal-execute";
import { isVisitBatchKind } from "@/lib/agent/visit-proposals";
import { db } from "@/lib/db";
import { AdminAuthorizationError, requireAdminSession } from "@/lib/require-admin-session";
import {
  agentProposalIdSchema,
  isCatalogProposal,
  isTeamProposal,
  isVisitProposal,
  parseProposalPayload,
} from "@/schemas/agent-proposals";
import { visitSelectionSchema } from "@/schemas/agent-visit-proposals";

type Outcome = { ok: true; result: ProposalResult } | { ok: false; error: string };

// Re-valida el payload guardado y las precondiciones contra una lectura
// fresca antes de ejecutar. Un error inesperado deja la propuesta FAILED.
const runClaimed = async (
  stored: { kind: AgentProposalKind; payload: unknown; summary: unknown; conversationId: string },
  actorId: string,
  visitIndexes?: number[]
): Promise<Outcome> => {
  try {
    const proposal = parseProposalPayload(stored.kind, stored.payload);
    if (!proposal) {
      return { ok: false, error: "La propuesta guardada no es válida: pedile al asistente una nueva." };
    }
    if (isVisitProposal(proposal)) return await executeVisitProposal(proposal, visitIndexes);
    if (isTeamProposal(proposal)) return await executeTeamProposal(proposal, { actorId, conversationId: stored.conversationId });
    if (isCatalogProposal(proposal)) return await executeCatalogProposal(proposal);
    const budgetId = getProposalBudgetId(proposal);
    const state = budgetId ? await getAgentBudgetState(budgetId) : null;
    const blocked = checkProposalPreconditions(proposal, state);
    if (blocked) return { ok: false, error: blocked };
    return await executeBudgetProposal(proposal, stored.summary as ProposalSummary);
  } catch (error) {
    console.error("Agent proposal execution failed:", error);
    return {
      ok: false,
      error: "No se pudo completar la propuesta: revisá el presupuesto, la visita, la memoria o el producto y pedile al asistente una nueva.",
    };
  }
};

const loadProposal = async (id: string) =>
  serializeProposal(await db.agentProposal.findUniqueOrThrow({ where: { id }, select: proposalSelect }));

// Confirmar ejecuta la escritura propuesta una sola vez. El claim atómico
// (PENDING y sin vencer → EXECUTING) hace que un doble click o un reintento
// devuelvan el estado guardado en vez de escribir dos veces. visitIndexes:
// las visitas que quedaron marcadas en la tarjeta de un lote.
export const confirmAgentProposal = async (proposalId: unknown, visitIndexes?: unknown) => {
  try {
    const session = await requireAdminSession();
    const parsedId = agentProposalIdSchema.safeParse(proposalId);
    const selection = visitSelectionSchema.optional().safeParse(visitIndexes);
    if (!parsedId.success || !selection.success) return { error: "Propuesta inválida" };
    const id = parsedId.data;
    const actorId = session.user.id;

    const stored = await db.agentProposal.findFirst({
      where: { id, actorId },
      select: { kind: true, payload: true, summary: true, conversationId: true },
    });
    if (!stored) return { error: "Propuesta no encontrada" };
    if (selection.data && !isVisitBatchKind(stored.kind)) return { error: "Propuesta inválida" };

    const now = new Date();
    const claimed = await db.agentProposal.updateMany({
      where: { id, actorId, status: "PENDING", expiresAt: { gt: now } },
      data: { status: "EXECUTING" },
    });
    if (!claimed.count) {
      await markProposalExpired(id, actorId, now);
      return describeConfirmOutcome(await loadProposal(id));
    }

    const outcome = await runClaimed(stored, actorId, selection.data);
    // La auditoría va primero: la escritura ya pasó (o falló) y queda
    // registrada aunque el cierre de abajo no llegue.
    await auditProposal({
      actorId,
      action: outcome.ok ? "proposal.confirm" : "proposal.fail",
      entityType: "AgentProposal",
      entityId: id,
      metadata: outcome.ok
        ? { kind: stored.kind, ...outcome.result }
        : { kind: stored.kind, error: outcome.error },
    });
    const resolvedAt = new Date();
    await db.agentProposal.updateMany({
      where: { id, status: "EXECUTING" },
      data: outcome.ok
        ? { status: "CONFIRMED", resolvedAt, result: outcome.result }
        : { status: "FAILED", resolvedAt, error: outcome.error },
    });
    const saved = await db.agentProposal.findUnique({ where: { id }, select: proposalSelect });
    // Si borraron la conversación mientras se ejecutaba, la propuesta ya no
    // existe: se responde con lo que pasó con la escritura.
    if (!saved) {
      return outcome.ok ? { success: "Propuesta confirmada", result: outcome.result } : { error: outcome.error };
    }
    return describeConfirmOutcome(serializeProposal(saved));
  } catch (error) {
    console.error("Error confirming agent proposal:", error);
    return {
      error: error instanceof AdminAuthorizationError ? error.message : "Error al confirmar la propuesta",
    };
  }
};
