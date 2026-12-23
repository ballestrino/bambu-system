import "server-only";

import { createBillingTools } from "@/lib/agent/tools/billing";
import { createBillingCorrectionTools } from "@/lib/agent/tools/billing-corrections";
import { createBillingDraftTools } from "@/lib/agent/tools/billing-draft";
import { createInvoiceFormTools } from "@/lib/agent/tools/billing-invoice-form";
import { createWebFormReplyTools } from "@/lib/agent/tools/web-form-reply";
import { createBudgetRequestTools } from "@/lib/agent/tools/budget-requests";
import { createBudgetTools } from "@/lib/agent/tools/budgets";
import { createBusinessTools } from "@/lib/agent/tools/business";
import { createCalculationTools } from "@/lib/agent/tools/calculations";
import { createComparisonTools } from "@/lib/agent/tools/comparison";
import type { AgentToolContext } from "@/lib/agent/tools/context";
import { createEmailTools } from "@/lib/agent/tools/email";
import { createFinanceTools } from "@/lib/agent/tools/finance";
import { createHoursTools } from "@/lib/agent/tools/hours";
import { createInstructionTools } from "@/lib/agent/tools/instructions";
import { createMailboxTools } from "@/lib/agent/tools/mailbox";
import { createMemoryTools } from "@/lib/agent/tools/memory";
import { createOfficialBudgetTools } from "@/lib/agent/tools/official-budgets";
import { createOperationsTools } from "@/lib/agent/tools/operations";
import { createPayrollTools } from "@/lib/agent/tools/payroll";
import { createProductTools } from "@/lib/agent/tools/products";
import { createProposalTools } from "@/lib/agent/tools/proposals";
import { createVisitBatchTools } from "@/lib/agent/tools/visit-batch";
import { createVisitTools } from "@/lib/agent/tools/visits";
import { compactToolSchemas } from "@/lib/agent/tool-schema-compact";

export type { AgentToolContext };

// Todas las tools del agente, siempre registradas: la habilidad del turno
// elige cuáles están activas (activeTools). Los nombres tienen que coincidir
// con AGENT_TOOL_CATALOG; check:agent-tools lo verifica. Los esquemas van
// compactados (lib/agent/tool-schema-compact.ts): se mandan en cada paso.
export const createAgentTools = (ctx: AgentToolContext) => compactToolSchemas({
  ...createBusinessTools(),
  ...createOfficialBudgetTools(ctx),
  ...createBudgetTools(ctx),
  ...createCalculationTools(ctx),
  ...createComparisonTools(ctx),
  ...createProductTools(ctx),
  ...createFinanceTools(),
  ...createPayrollTools(),
  ...createHoursTools(ctx),
  ...createOperationsTools(),
  ...createMailboxTools(),
  ...createBudgetRequestTools(ctx),
  ...createEmailTools(ctx),
  ...createProposalTools(ctx),
  ...createVisitTools(ctx),
  ...createVisitBatchTools(ctx),
  ...createMemoryTools(ctx),
  ...createInstructionTools(ctx),
  ...createBillingTools(ctx),
  ...createBillingDraftTools(ctx),
  ...createBillingCorrectionTools(ctx),
  ...createInvoiceFormTools(ctx),
  ...createWebFormReplyTools(ctx),
});

export type AgentTools = ReturnType<typeof createAgentTools>;
