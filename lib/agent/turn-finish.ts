import "server-only";

import { saveAssistantMessage } from "@/lib/agent/conversation-store";
import type { AgentUIMessage } from "@/lib/agent/messages";
import type { AgentSkillId } from "@/lib/agent/skills";
import { summarizeUsage, type UsageEntry } from "@/lib/agent/usage-collector";
import { persistUsageEntries } from "@/lib/agent/usage-store";
import type { AgentMode } from "@/lib/ai/modes";

// Al terminar el stream, incluso si se cortó: el consumo se registra siempre
// (se pagó) y la respuesta se guarda con lo que alcanzó a llegar.
export const finishAgentTurn = async (input: {
  conversationId: string;
  responseMessage: AgentUIMessage;
  mode: AgentMode;
  skill: AgentSkillId;
  entries: UsageEntry[];
  autoContinues: number;
  stopped: boolean;
}) => {
  try {
    await persistUsageEntries({
      conversationId: input.conversationId,
      messageId: input.responseMessage.id,
      mode: input.mode,
      entries: input.entries,
    });
  } catch (error) {
    console.error("Agent usage persistence failed:", error);
  }
  // Un turno cortado no llega al finish que trae la línea de uso: se arma con
  // lo que alcanzó a correr. Si se detuvo, queda marcado: el paso cortado no
  // informa consumo (OpenAI lo manda al terminar la respuesta).
  const metadata = input.responseMessage.metadata;
  const message = {
    ...input.responseMessage,
    metadata: {
      ...metadata,
      ...(!metadata?.usage && input.entries.length ? { usage: summarizeUsage(input.entries) } : {}),
      ...(input.autoContinues ? { autoContinues: input.autoContinues } : {}),
      ...(input.stopped ? { stopped: true } : {}),
    },
  };
  try {
    await saveAssistantMessage({
      conversationId: input.conversationId,
      message,
      skill: input.skill,
    });
  } catch (error) {
    console.error("Agent message persistence failed:", error);
  }
};
