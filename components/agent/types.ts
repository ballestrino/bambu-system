import type { getAgentConversationAction, listAgentConversations } from "@/actions/agent/conversations";
import type { getAgentInstructionVersions } from "@/actions/agent/instructions";
import type { getAgentMemories } from "@/actions/agent/memories";
import type { getAgentSettings } from "@/actions/agent/settings";
import type { getAgentConversationCost, getAgentMonthlyCost } from "@/actions/agent/usage";
import type { AgentUIMessage, AgentUITools } from "@/lib/agent/messages";

// Tipos del cliente, derivados de las tools y las acciones: si cambia una
// salida, la tarjeta que la muestra deja de compilar.
export type { AgentUIMessage };

type Success<T> = Exclude<Awaited<T>, { error: string }>;

export type AgentToolName = keyof AgentUITools;

export type AgentToolData<N extends AgentToolName> = Extract<
  AgentUITools[N]["output"],
  { ok: true }
>["data"];

export type BudgetTotalsCardData =
  | AgentToolData<"calculateBudget">
  | AgentToolData<"solveForTargetPrice">
  | AgentToolData<"getBudget">;

export type ComparisonCardData = AgentToolData<"compareBudgets">;

export type ProposalCardData = AgentToolData<"proposeCreateBudget">;

export type EmailCardData = AgentToolData<"draftEmail">;

export type FinanceCardData = AgentToolData<"getFinancialSnapshot">;

export type FinanceTrendCardData = AgentToolData<"getFinancialTrend">;

export type ProfitabilityCardData = AgentToolData<"getJobProfitability">;

export type PayrollCardData = AgentToolData<"getPayrollSummary">;

export type HoursCardData = AgentToolData<"compareHoursSheet">;

export type OfficialSearchCardData = AgentToolData<"searchOfficialBudgets">;

export type OfficialBudgetCardData = AgentToolData<"getOfficialBudget">;

// Las tools de listas (presupuestos, oficiales, operaciones y correos) comparten
// la tarjeta; cada tipo trae columnas distintas.
export type ListCardData = {
  kind: string;
  total: number;
  truncated: boolean;
  rows: Record<string, unknown>[];
  month?: string;
  day?: string;
  recordedTotal?: number;
  warnings?: string[];
};

export type EmailMessageCardData = AgentToolData<"readEmail">;

export type BudgetRequestsCardData = AgentToolData<"groupBudgetRequests">;

export type BillingDraftCardData = AgentToolData<"draftInvoices">;

export type BillingSummaryCardData = AgentToolData<"getBillingSummary">;

export type BillingCreditNoteCardData = AgentToolData<"prepareCreditNote">;

export type InvoiceFormCardData = AgentToolData<"fillInvoiceForm">;

export type AgentConversationItem = Success<
  ReturnType<typeof listAgentConversations>
>["conversations"][number];

// La conversación leída al abrirla: lo mismo que una fila del historial, sin el
// costo.
export type AgentConversationDetail = Success<
  ReturnType<typeof getAgentConversationAction>
>["conversation"];

export type AgentSettings = Success<ReturnType<typeof getAgentSettings>>;

export type AgentConversationCost = Success<ReturnType<typeof getAgentConversationCost>>["cost"];

export type AgentMonthlyCost = Success<ReturnType<typeof getAgentMonthlyCost>>["cost"];

export type AgentMemoryRow = Success<ReturnType<typeof getAgentMemories>>["memories"][number];

export type AgentInstructionVersionRow = Success<ReturnType<typeof getAgentInstructionVersions>>["versions"][number];
