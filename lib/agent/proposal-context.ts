import { getCalculationAmounts, type BudgetCalculation } from "@/lib/agent/budget-calculation";
import { getSummaryAmounts } from "@/lib/agent/proposal-summary";
import {
  PROPOSAL_STATUS_LABELS,
  type AgentProposalDto,
  type AgentProposalKind,
  type ProposalChange,
} from "@/lib/agent/proposals";
import { isVisitBatchKind, isVisitProposalKind } from "@/lib/agent/visit-proposals";

// Lo que el modelo ve de las propuestas. La salida guardada de una tool
// propose* dice PENDING para siempre: en la prueba real el modelo dio por
// pendientes propuestas ya confirmadas, rechazadas o vencidas. Y una guardada
// desde el editor de la 43 tiene otro resumen: el de lo editado. Puro.
export type ProposalPromptItem = Pick<AgentProposalDto, "status" | "summary" | "result" | "error"> & {
  kind?: AgentProposalKind;
  unknownOutcome?: boolean;
};

type LiveProposal = Pick<AgentProposalDto, "id" | "status" | "result" | "error" | "summary">;

const money = new Intl.NumberFormat("es-UY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Los finales de lo que quedó guardado, que pueden no ser los de la tool.
const describeSaved = (after: BudgetCalculation | null | undefined) => {
  if (!after) return "";
  const withProducts = after.withProducts ? ` y $ ${money.format(after.withProducts.final)} con productos` : "";
  return `, con $ ${money.format(after.withoutProducts.final)} sin productos${withProducts} (finales con IVA)`;
};

const MAX_VALUE_LENGTH = 200;

const formatValue = (value: ProposalChange["before"]) => {
  if (value === null) return "—";
  if (typeof value === "boolean") return value ? "sí" : "no";
  if (typeof value === "number") return value.toLocaleString("es-UY", { maximumFractionDigits: 3 });
  // Las líneas de un presupuesto van una por renglón y pueden ser muchas: acá
  // alcanza con reconocer el cambio.
  const text = value.replace(/\n/g, "; ");
  return `"${text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH - 1)}…` : text}"`;
};

// Las visitas de un lote que el usuario desmarcó antes de confirmar: no se
// agendaron (o no cambiaron) y el modelo no las da por hechas.
const describeSkipped = ({ kind, summary, result }: ProposalPromptItem) => {
  const done = result?.visitIndexes;
  const items = summary.items ?? [];
  if (!done || done.length >= items.length) return "";
  const skipped = items.filter((_, index) => !done.includes(index)).map((item) => item.label);
  const [did, didNot] = kind === "UPDATE_VISITS" ? ["Se cambiaron", "quedaron como estaban"] : ["Se agendaron", "no se agendaron"];
  return ` ${did} ${done.length} de ${items.length}: el usuario sacó ${skipped.join(", ")}, que ${didNot}.`;
};

const MAX_CHANGES = 3;

// "(Margen del servicio 45 → 40)": dos propuestas sobre el mismo presupuesto
// tienen el mismo título y sin esto no se distinguen.
const describeChanges = (changes: ProposalChange[] = []) => {
  if (!changes.length) return "";
  const listed = changes
    .slice(0, MAX_CHANGES)
    .map((change) => `${change.label} ${formatValue(change.before)} → ${formatValue(change.after)}`);
  const rest = changes.length > MAX_CHANGES ? ` y ${changes.length - MAX_CHANGES} más` : "";
  return ` (${listed.join(", ")}${rest})`;
};

// Una línea por propuesta con su estado vivo. Una que quedó ejecutándose
// cuando se cortó el servidor tiene resultado desconocido: repetirla podría
// escribir dos veces.
export const formatProposalsForPrompt = (proposals: ProposalPromptItem[]) =>
  proposals
    .map((proposal) => {
      const { kind, status, summary, result, error, unknownOutcome } = proposal;
      const label = unknownOutcome ? "resultado desconocido" : PROPOSAL_STATUS_LABELS[status];
      const quoted = summary.memory?.text ?? summary.instruction?.after ?? summary.instruction?.before;
      const memory = quoted ? ` "${quoted}"` : "";
      const line = `- ${summary.title}${memory}${describeChanges(summary.changes)}: ${label}`;
      const target =
        kind && isVisitBatchKind(kind)
          ? "las visitas con queryOperations"
          : kind && isVisitProposalKind(kind)
            ? "la visita con queryOperations"
            : kind === "SAVE_MEMORY"
              ? "la memoria con searchMemory"
              : kind === "CHANGE_INSTRUCTIONS"
                ? `"Instrucciones del equipo"`
                : kind === "SAVE_PRODUCT" || kind === "SAVE_PACKAGE"
                  ? "el catálogo con searchProducts"
                  : "el presupuesto";
      if (unknownOutcome) return `${line} (se cortó mientras se ejecutaba: revisá ${target} antes de proponerla de nuevo).`;
      if (status === "CONFIRMED" && result) {
        return `${line}. Quedó en ${result.url}${describeSaved(summary.after)}.${describeSkipped(proposal)}`;
      }
      if ((status === "FAILED" || status === "EXPIRED") && error) return `${line} (${error}).`;
      return `${line}.`;
    })
    .join("\n");

// Lo guardado al confirmar se puede citar: un cálculo guardado desde el
// editor no tiene una salida propose* que lo diga.
export const getConfirmedAmounts = (proposals: Pick<AgentProposalDto, "status" | "summary">[]) =>
  proposals.flatMap(({ status, summary }) =>
    status === "CONFIRMED" && summary.after ? getCalculationAmounts(summary.after) : []
  );

type ToolPart = { type: string; state?: string; output?: unknown };

type ProposalOutput = { ok?: boolean; data?: Record<string, unknown> };

// El historial que se manda al modelo, con el estado y el resumen vivos en la
// salida de cada tool propose*, y los importes citables de ese resumen. No se
// guarda: la base conserva la salida original.
export const withLiveProposals = <M extends { parts: unknown[] }>(
  messages: M[],
  proposals: LiveProposal[]
) => {
  const byId = new Map(proposals.map((proposal) => [proposal.id, proposal]));
  const patch = (part: unknown) => {
    const tool = part as ToolPart;
    if (!tool.type?.startsWith("tool-propose") || tool.state !== "output-available") return part;
    const output = tool.output as ProposalOutput | undefined;
    const proposalId = output?.ok ? output.data?.proposalId : undefined;
    const live = typeof proposalId === "string" ? byId.get(proposalId) : undefined;
    if (!live || !output?.data) return part;
    return {
      ...tool,
      output: {
        ...output,
        data: {
          ...output.data,
          status: live.status,
          result: live.result,
          error: live.error,
          summary: live.summary,
          grounding: { amounts: getSummaryAmounts(live.summary) },
        },
      },
    };
  };
  return messages.map((message) => ({ ...message, parts: message.parts.map(patch) }) as M);
};
