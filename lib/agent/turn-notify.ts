import "server-only";

import { AGENT_NAME } from "@/lib/agent/agent-name";
import { getMessageText, type AgentUIMessage } from "@/lib/agent/messages";
import { getAgentPageUrl } from "@/lib/agent/page-url";
import { db } from "@/lib/db";
import { sendPushToUser } from "@/lib/push/send";

const BODY_MAX = 140;

// La respuesta de un mensaje en un renglón corto: el aviso del teléfono
// muestra dos o tres líneas.
const previewText = (message: AgentUIMessage | null) => {
  const text = message ? getMessageText(message).replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim() : "";
  if (!text) return "Abrí la conversación para ver la respuesta.";
  return text.length > BODY_MAX ? `${text.slice(0, BODY_MAX - 1).trimEnd()}…` : text;
};

// Cuando el navegador se fue antes de que terminara el turno (el teléfono
// cambió de app, se cerró la pestaña): avisa a los aparatos del usuario.
// Tocar el aviso abre la conversación.
export const notifyTurnFinished = async (input: {
  userId: string;
  conversationId: string;
  message: AgentUIMessage | null;
}) => {
  try {
    const conversation = await db.agentConversation.findUnique({
      where: { id: input.conversationId },
      select: { title: true },
    });
    await sendPushToUser(input.userId, {
      title: conversation?.title ? `${AGENT_NAME} · ${conversation.title}` : `${AGENT_NAME} respondió`,
      body: previewText(input.message),
      url: getAgentPageUrl(input.conversationId),
      tag: `agent-${input.conversationId}`,
    });
  } catch (error) {
    console.error("Agent turn notification failed:", error);
  }
};

// La respuesta al navegador, avisando si la cortó antes del final: un
// request.signal que no siempre llega a abortarse no alcanza para saberlo.
export const watchClientDisconnect = (response: Response) => {
  let left = false;
  const body = response.body;
  if (!body) return { response, clientLeft: () => left };
  const reader = body.getReader();
  const watched = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel(reason) {
      left = true;
      return reader.cancel(reason);
    },
  });
  return {
    response: new Response(watched, { status: response.status, statusText: response.statusText, headers: response.headers }),
    clientLeft: () => left,
  };
};
