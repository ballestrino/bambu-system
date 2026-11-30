"use client";

import { useChat, type Chat } from "@ai-sdk/react";
import type { FileUIPart } from "ai";
import { toast } from "sonner";

import { stopTurnAction } from "@/components/agent/actions/agent-writes.action";
import { useBackgroundTurn } from "@/components/agent/hooks/use-background-turn";
import { useTurnPresence } from "@/components/agent/hooks/use-turn-presence";
import type { AgentUIMessage } from "@/components/agent/types";
import type { AgentRequestOptions } from "@/lib/agent/chat-request";
import { DEFAULT_AGENT_SKILL, type AgentSkillId } from "@/lib/agent/skills";
import type { AgentMode } from "@/lib/ai/modes";
import type { AgentBudgetContextInput } from "@/schemas/agent";

const STREAM_THROTTLE_MS = 50;
const STOP_RETRY_MS = 1000;
const STOP_ATTEMPTS = 8;

// Con el pedido recién enviado, el servidor puede no haber tomado el turno
// todavía (lee el historial, la memoria): se reintenta unos segundos.
const requestTurnStop = async (conversationId: string, turnId: string | undefined) => {
  for (let attempt = 1; attempt <= STOP_ATTEMPTS; attempt += 1) {
    if (await stopTurnAction({ conversationId, turnId })) return;
    await new Promise((resolve) => setTimeout(resolve, STOP_RETRY_MS));
  }
};

// La vista de una conversación sobre su instancia Chat (que vive en el host).
// El modo y el contexto se leen al enviar: el formulario cambia en cada tecla.
export const useAgentChat = ({
  chat,
  mode,
  getContext,
}: {
  chat: Chat<AgentUIMessage>;
  mode: AgentMode;
  getContext: () => AgentBudgetContextInput | undefined;
}) => {
  // Un render cada 50 ms como mucho: con varias tarjetas en pantalla, uno por
  // token se nota.
  const { messages, status, error, sendMessage, regenerate, stop, clearError, setMessages } =
    useChat<AgentUIMessage>({ chat, throttle: STREAM_THROTTLE_MS });
  // Un turno que sigue en el servidor sin este navegador cuenta como en curso.
  const { waiting, checkedError } = useBackgroundTurn({ chat, status, setMessages, clearError });
  // Un stream que se cortó con error, mientras se mira la base: sigue como
  // en curso, sin parpadeo del indicador ni del composer.
  const verifying = status === "error" && error !== checkedError;
  const busy = status === "submitted" || status === "streaming" || waiting || verifying;
  // Si te vas mientras responde, el servidor avisa al terminar (push).
  useTurnPresence(chat.id, busy);

  const requestOptions = (skill: AgentSkillId): AgentRequestOptions => ({
    mode,
    skill,
    context: getContext(),
  });

  // Texto, imágenes ya subidas o las dos cosas. Sin texto no va una parte de
  // texto vacía.
  const send = (text: string, skill: AgentSkillId, files: FileUIPart[] = []) => {
    const trimmed = text.trim();
    if ((!trimmed && !files.length) || busy) return false;
    const metadata = { mode, skill, createdAt: new Date().toISOString() };
    void sendMessage(
      trimmed ? { text: trimmed, files, metadata } : { files, metadata },
      { body: requestOptions(skill) }
    );
    return true;
  };

  const lastUserMessage = messages.findLast((message) => message.role === "user");

  // Reintentar repite el último pedido con su habilidad y el modo actual: si
  // falló o se cortó, se puede probar con otro modo.
  const retry = () => {
    if (!lastUserMessage || busy) return;
    void regenerate({ body: requestOptions(lastUserMessage.metadata?.skill ?? DEFAULT_AGENT_SKILL) });
  };

  // Cortar la conexión ya no corta el turno: el Stop se pide al servidor, para
  // el turno de ese mensaje. Si el stream es de este navegador, se corta
  // también acá para no esperar.
  const stopTurn = () => {
    const turnId = messages.findLast((message) => message.role === "user")?.id;
    requestTurnStop(chat.id, turnId).catch((error: unknown) =>
      toast.error(error instanceof Error ? error.message : "No se pudo detener la respuesta")
    );
    if (!waiting) void stop();
  };

  return {
    messages,
    // Esperando al servidor se ve como recién enviado: el indicador de que
    // está pensando.
    status: waiting || verifying ? ("submitted" as const) : status,
    // Un error se muestra recién después de mirar la base: si el turno sigue
    // o ya terminó, no era un error para el usuario.
    error: error && error === checkedError ? error : undefined,
    busy,
    canRetry: Boolean(lastUserMessage) && !busy,
    send,
    retry,
    stop: stopTurn,
    clearError,
  };
};
