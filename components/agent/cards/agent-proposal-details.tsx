import { AgentCatalogDetails } from "@/components/agent/cards/agent-catalog-details";
import { AgentInstructionDetails } from "@/components/agent/cards/agent-instruction-details";
import { AgentMemoryDetails } from "@/components/agent/cards/agent-memory-details";
import { AgentProposalItems, type ProposalItemsSelection } from "@/components/agent/cards/agent-proposal-items";
import { AgentProposalPrices } from "@/components/agent/cards/agent-proposal-prices";
import type { ProposalSummary } from "@/lib/agent/proposals";

// El cuerpo de una propuesta: la memoria o la regla que se guarda, las
// visitas de un lote, los precios (agent-proposal-prices.tsx) y el producto o
// el paquete.
export function AgentProposalDetails({
  summary,
  selection,
}: {
  summary: ProposalSummary;
  selection?: ProposalItemsSelection;
}) {
  return (
    <>
      {summary.memory && <AgentMemoryDetails memory={summary.memory} />}
      {summary.instruction && <AgentInstructionDetails instruction={summary.instruction} />}
      {summary.items && summary.items.length > 0 && <AgentProposalItems items={summary.items} selection={selection} />}
      <AgentProposalPrices summary={summary} />
      {summary.catalog && <AgentCatalogDetails catalog={summary.catalog} />}
    </>
  );
}
