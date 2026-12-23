import { AgentBillingDraftCard, AgentBillingSummaryCard } from "@/components/agent/cards/agent-billing-card";
import { AgentCreditNoteCard } from "@/components/agent/cards/agent-credit-note-card";
import { AgentBudgetRequestsCard } from "@/components/agent/cards/agent-budget-requests-card";
import { AgentBudgetTotalsCard } from "@/components/agent/cards/agent-budget-totals-card";
import { AgentComparisonCard } from "@/components/agent/cards/agent-comparison-card";
import { AgentEmailCard } from "@/components/agent/cards/agent-email-card";
import { AgentEmailMessageCard } from "@/components/agent/cards/agent-email-message-card";
import { AgentFinanceCard, AgentFinanceTrendCard } from "@/components/agent/cards/agent-finance-card";
import { AgentHoursCard } from "@/components/agent/cards/agent-hours-card";
import { AgentInvoiceFormCard } from "@/components/agent/cards/agent-invoice-form-card";
import { AgentListCard } from "@/components/agent/cards/agent-list-card";
import { AgentOfficialBudgetCard, AgentOfficialSearchCard } from "@/components/agent/cards/agent-official-card";
import { AgentPayrollCard } from "@/components/agent/cards/agent-payroll-card";
import { AgentProfitabilityCard } from "@/components/agent/cards/agent-profitability-card";
import { AgentProposalCard } from "@/components/agent/cards/agent-proposal-card";
import { AgentWebFormReplyCard } from "@/components/agent/cards/agent-web-form-reply-card";
import type { AgentToolData, AgentToolName, ListCardData } from "@/components/agent/types";

// La tarjeta de una salida de tool según su discriminador `card`. Los datos
// del negocio (card "business") y una hora convertida ("nominal-hour") no llevan tarjeta: alcanza con el chip. Las
// de presupuestos reciben su llamada a tool: con ella se editan y se guardan.
export function AgentToolCard({ data, toolCallId }: { data: AgentToolData<AgentToolName>; toolCallId: string }) {
  switch (data.card) {
    case "budget":
    case "budget-totals":
      return <AgentBudgetTotalsCard data={data} toolCallId={toolCallId} />;
    case "budget-comparison":
      return <AgentComparisonCard data={data} />;
    case "proposal":
      return <AgentProposalCard data={data} toolCallId={toolCallId} />;
    case "email":
      return <AgentEmailCard data={data} />;
    case "email-messages":
      return <AgentEmailMessageCard data={data} />;
    case "budget-requests":
      return <AgentBudgetRequestsCard data={data} />;
    case "finance":
      return <AgentFinanceCard data={data} />;
    case "finance-trend":
      return <AgentFinanceTrendCard data={data} />;
    case "payroll":
      return <AgentPayrollCard data={data} />;
    case "hours-comparison":
      return <AgentHoursCard data={data} />;
    case "profitability":
      return <AgentProfitabilityCard data={data} />;
    case "official-search":
      return <AgentOfficialSearchCard data={data} />;
    case "official-budget":
      return <AgentOfficialBudgetCard data={data} />;
    case "billing-draft":
      return <AgentBillingDraftCard data={data} />;
    case "billing-summary":
      return <AgentBillingSummaryCard data={data} />;
    case "billing-credit-note":
      return <AgentCreditNoteCard data={data} />;
    case "invoice-form":
      return <AgentInvoiceFormCard data={data} />;
    case "web-form-reply":
      return <AgentWebFormReplyCard data={data} />;
    case "list":
      return <AgentListCard data={data as ListCardData} />;
    default:
      return null;
  }
}
